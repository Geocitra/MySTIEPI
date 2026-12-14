import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { ERROR_CODES } from '@mystiepi/shared';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { calculateUtTutonBreakdown } from '../src/modules/grading/grading.shared.js';

const RUN_ID = Date.now().toString(36);

describe('Phase 3 - Pure UT_TUTON Formula Unit Tests', () => {
  it('computes 20/30/50 Tuton score and enforces UAS >= 30 contribution gate', () => {
    const passingUas = calculateUtTutonBreakdown({
      presensi: 100,
      diskusi: 80,
      tugas: 90,
      uas: 30,
      tutonContributionPercent: 30,
      minUasForTuton: 30,
    });
    assert.equal(passingUas.skorTuton, 89);
    assert.equal(passingUas.uasThresholdMet, true);
    assert.equal(passingUas.effectiveTutonWeight, 30);
    assert.equal(passingUas.skorTotal, 47.7);

    const belowThresholdUas = calculateUtTutonBreakdown({
      presensi: 100,
      diskusi: 80,
      tugas: 90,
      uas: 29,
      tutonContributionPercent: 30,
      minUasForTuton: 30,
    });
    assert.equal(belowThresholdUas.skorTuton, 89);
    assert.equal(belowThresholdUas.uasThresholdMet, false);
    assert.equal(belowThresholdUas.effectiveTutonWeight, 0);
    assert.equal(belowThresholdUas.skorTotal, 29);
  });
});

describe('Phase 3 - Security Hardening (SEC-01/SEC-02), Tuton Gates, ForumScore & Tutor Feedback', () => {
  let server: http.Server;
  let baseUrl = '';
  let adminToken = '';
  let dosenToken = '';
  let mhsAToken = '';
  let mhsBToken = '';

  let prodiId = '';
  let taId = '';
  let mkId = '';
  let kelasId = '';
  let enrAId = '';
  let sesi0Id = '';
  let sesi1Id = '';
  let forumSesi1Id = '';
  let bahanAjarId = '';
  let tugasId = '';
  let uploadedTugasUrl = '';

  let prevActiveTaId: string | null = null;
  let prevPolicyId: string | null = null;
  let prevPolicyRequireTuton = false;
  let prevPolicyEnforceGate = false;

  const createdUserIds: string[] = [];
  const createdFilePaths: string[] = [];

  before(async () => {
    const app = createApp();
    server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address();
    assert.ok(addr && typeof addr !== 'string');
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const [prevTa, prevPolicy, prodi, adminRes] = await Promise.all([
      prisma.tahunAkademik.findFirst({ where: { isActive: true }, select: { id: true } }),
      prisma.academicPolicy.findFirst({ where: { isDefault: true } }),
      prisma.programStudi.findFirst({ where: { isActive: true }, select: { id: true } }),
      fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          identifier: 'admin.akademik@stiepi.ac.id',
          password: 'password123',
        }),
      }),
    ]);

    prevActiveTaId = prevTa?.id ?? null;
    if (prevPolicy) {
      prevPolicyId = prevPolicy.id;
      prevPolicyRequireTuton = prevPolicy.requireTutonActivation;
      prevPolicyEnforceGate = prevPolicy.enforceSessionAttendanceGate;
    }
    assert.ok(prodi);
    prodiId = prodi.id;
    assert.equal(adminRes.status, 200);
    adminToken = ((await adminRes.json()) as { data: { access_token: string } }).data.access_token;

    // Create Dosen + Mahasiswa A + Mahasiswa B
    const dosenEmail = `p3.dosen.${RUN_ID}@qa.test`;
    const mhsAEmail = `p3.mhsa.${RUN_ID}@qa.test`;
    const mhsBEmail = `p3.mhsb.${RUN_ID}@qa.test`;

    const dCreate = await fetch(`${baseUrl}/api/v1/users/dosen`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        email: dosenEmail,
        nama_lengkap: `Dosen P3 ${RUN_ID}`,
        password: 'Password123!',
        nidn: `93${Date.now().toString().slice(-7)}`,
        prodi_id: prodiId,
      }),
    });
    assert.equal(dCreate.status, 201);
    const dBody = (await dCreate.json()) as {
      data: { user: { id: string }; profile: { id: string } };
    };
    createdUserIds.push(dBody.data.user.id);

    const [aCreate, bCreate] = await Promise.all([
      fetch(`${baseUrl}/api/v1/users/mahasiswa`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({
          email: mhsAEmail,
          nama_lengkap: `Mhs A ${RUN_ID}`,
          password: 'Password123!',
          nim: `31${Date.now().toString().slice(-7)}`,
          prodi_id: prodiId,
          angkatan: 2026,
          dosen_pa_id: dBody.data.profile.id,
        }),
      }),
      fetch(`${baseUrl}/api/v1/users/mahasiswa`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({
          email: mhsBEmail,
          nama_lengkap: `Mhs B ${RUN_ID}`,
          password: 'Password123!',
          nim: `32${Date.now().toString().slice(-7)}`,
          prodi_id: prodiId,
          angkatan: 2026,
          dosen_pa_id: dBody.data.profile.id,
        }),
      }),
    ]);
    assert.equal(aCreate.status, 201);
    assert.equal(bCreate.status, 201);
    const aUser = (await aCreate.json()) as {
      data: { user: { id: string }; profile: { id: string } };
    };
    const bUser = (await bCreate.json()) as {
      data: { user: { id: string }; profile: { id: string } };
    };
    createdUserIds.push(aUser.data.user.id, bUser.data.user.id);

    const [dLog, aLog, bLog] = await Promise.all([
      fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ identifier: dosenEmail, password: 'Password123!' }),
      }),
      fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ identifier: mhsAEmail, password: 'Password123!' }),
      }),
      fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ identifier: mhsBEmail, password: 'Password123!' }),
      }),
    ]);
    dosenToken = ((await dLog.json()) as { data: { access_token: string } }).data.access_token;
    mhsAToken = ((await aLog.json()) as { data: { access_token: string } }).data.access_token;
    mhsBToken = ((await bLog.json()) as { data: { access_token: string } }).data.access_token;

    // Create TA + MK + UT_TUTON Kelas + Enrollment approved (belum Tuton/TataTertib)
    const taRes = await fetch(`${baseUrl}/api/v1/academic/tahun-akademik`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        kode: String(Math.floor(40000 + Math.random() * 19000)),
        nama: `Masa P3 ${RUN_ID}`,
        is_active: true,
        krs_start_at: new Date(Date.now() - 86400_000).toISOString(),
        krs_end_at: new Date(Date.now() + 86400_000 * 7).toISOString(),
      }),
    });
    assert.equal(taRes.status, 201);
    taId = ((await taRes.json()) as { data: { id: string } }).data.id;

    const mkRes = await fetch(`${baseUrl}/api/v1/academic/mata-kuliah`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        prodi_id: prodiId,
        kode_mk: `P3-${RUN_ID.slice(-4)}`,
        nama_mk: 'Akuntansi Tuton UT',
        sks: 3,
        semester_paket: 1,
      }),
    });
    assert.equal(mkRes.status, 201);
    mkId = ((await mkRes.json()) as { data: { id: string } }).data.id;

    const kRes = await fetch(`${baseUrl}/api/v1/academic/kelas`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        mata_kuliah_id: mkId,
        tahun_akademik_id: taId,
        dosen_id: dBody.data.profile.id,
        nama_kelas: `UT-${RUN_ID.slice(-4)}`,
        kuota: 30,
        grading_mode: 'UT_TUTON',
        bobot_presensi: 20,
        bobot_diskusi: 30,
        bobot_tugas: 50,
        bobot_uts: 0,
        bobot_uas: 70,
        tuton_contribution_percent: 30,
        min_uas_for_tuton: 30,
      }),
    });
    assert.equal(kRes.status, 201);
    kelasId = ((await kRes.json()) as { data: { id: string } }).data.id;

    // Admin enroll mhsA (auto-approved, belum Tuton/TataTertib)
    const enrollRes = await fetch(`${baseUrl}/api/v1/academic/krs/enroll`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ kelas_id: kelasId, mahasiswa_id: aUser.data.profile.id }),
    });
    assert.equal(enrollRes.status, 201);
    enrAId = ((await enrollRes.json()) as { data: { id: string } }).data.id;

    // Initialize Tuton template (Sesi 0..8 + 5 forum_sesi)
    const initRes = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasId}/init-tuton-template`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${dosenToken}` },
      body: JSON.stringify({ include_pendahuluan: true, delivery_mode: 'ONLINE_ASYNC' }),
    });
    assert.equal(initRes.status, 201);

    const sesiRows = await prisma.sesiKuliah.findMany({
      where: { kelasId },
      include: { discussions: true },
      orderBy: { pertemuanKe: 'asc' },
    });
    sesi0Id = sesiRows.find((s) => s.pertemuanKe === 0)!.id;
    const sesi1 = sesiRows.find((s) => s.pertemuanKe === 1)!;
    sesi1Id = sesi1.id;
    forumSesi1Id = sesi1.discussions[0]!.id;

    // Upload a protected PDF material to Sesi 1
    const pdfBytes = Buffer.from('%PDF-1.7\n1 0 obj\n<<>>\nendobj\n');
    const upBahanFd = new FormData();
    upBahanFd.append('file', new Blob([pdfBytes], { type: 'application/pdf' }), 'inisiasi1.pdf');
    const upBahanRes = await fetch(`${baseUrl}/api/v1/storage/upload/bahan-ajar`, {
      method: 'POST',
      headers: { authorization: `Bearer ${dosenToken}` },
      body: upBahanFd,
    });
    assert.equal(upBahanRes.status, 201);
    const upBahanUrl = ((await upBahanRes.json()) as { data: { file_url: string } }).data.file_url;
    createdFilePaths.push(
      path.resolve(process.cwd(), 'storage', 'bahan-ajar', path.basename(upBahanUrl))
    );

    const bahanRes = await fetch(`${baseUrl}/api/v1/learning/bahan-ajar`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${dosenToken}` },
      body: JSON.stringify({
        mata_kuliah_id: mkId,
        sesi_id: sesi1Id,
        judul: 'Inisiasi Sesi 1',
        tipe: 'pdf',
        file_url: upBahanUrl,
        is_library_master: false,
      }),
    });
    assert.equal(bahanRes.status, 201);
    bahanAjarId = ((await bahanRes.json()) as { data: { id: string } }).data.id;

    // Create Tugas on Sesi 3 & upload submission from mhsA for SEC-02 test
    const sesi3Id = sesiRows.find((s) => s.pertemuanKe === 3)!.id;
    const tRes = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasId}/tugas`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${dosenToken}` },
      body: JSON.stringify({
        sesi_id: sesi3Id,
        judul: 'Tugas Tutorial 1',
        instruksi: 'Kerjakan soal akuntansi UT',
        deadline_at: new Date(Date.now() + 86400_000 * 5).toISOString(),
      }),
    });
    assert.equal(tRes.status, 201);
    tugasId = ((await tRes.json()) as { data: { id: string } }).data.id;

    const upTugasFd = new FormData();
    upTugasFd.append('file', new Blob([pdfBytes], { type: 'application/pdf' }), 'jawaban-a.pdf');
    const upTugasRes = await fetch(`${baseUrl}/api/v1/storage/upload/tugas`, {
      method: 'POST',
      headers: { authorization: `Bearer ${mhsAToken}` },
      body: upTugasFd,
    });
    assert.equal(upTugasRes.status, 201);
    const upTugasData = (
      await upTugasRes.json()
    ) as { data: { file_url: string; sha256: string } };
    uploadedTugasUrl = upTugasData.data.file_url;
    createdFilePaths.push(
      path.resolve(process.cwd(), 'storage', 'tugas', path.basename(uploadedTugasUrl))
    );

    const subRes = await fetch(`${baseUrl}/api/v1/learning/tugas/${tugasId}/submit`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${mhsAToken}` },
      body: JSON.stringify({
        file_url: uploadedTugasUrl,
        file_hash: upTugasData.data.sha256,
      }),
    });
    assert.equal(subRes.status, 201);

    // Enable strict Tuton activation + session attendance gate for Phase 3 testing
    if (prevPolicyId) {
      await prisma.academicPolicy.update({
        where: { id: prevPolicyId },
        data: { requireTutonActivation: true, enforceSessionAttendanceGate: true },
      });
    }
  });

  after(async () => {
    try {
      if (prevPolicyId) {
        await prisma.academicPolicy.update({
          where: { id: prevPolicyId },
          data: {
            requireTutonActivation: prevPolicyRequireTuton,
            enforceSessionAttendanceGate: prevPolicyEnforceGate,
          },
        });
      }
      if (prevActiveTaId) {
        await prisma.tahunAkademik.update({
          where: { id: prevActiveTaId },
          data: { isActive: true },
        });
      }
      if (kelasId) {
        await prisma.forumScore.deleteMany({ where: { kelasId } });
        await prisma.tutorFeedback.deleteMany({ where: { kelasId } });
        await prisma.tutorFeedbackSubmission.deleteMany({ where: { kelasId } });
        await prisma.chatMessage.deleteMany({ where: { discussion: { kelasId } } });
        await prisma.materialAccess.deleteMany({ where: { bahanAjar: { mataKuliahId: mkId } } });
        await prisma.tugasSubmission.deleteMany({ where: { tugas: { kelasId } } });
        await prisma.tugas.deleteMany({ where: { kelasId } });
        await prisma.bahanAjar.deleteMany({ where: { mataKuliahId: mkId } });
        await prisma.presensi.deleteMany({ where: { sesi: { kelasId } } });
        await prisma.discussion.deleteMany({ where: { kelasId } });
        await prisma.sesiKuliah.deleteMany({ where: { kelasId } });
        await prisma.nilaiAkhir.deleteMany({ where: { enrollment: { kelasId } } });
        await prisma.enrollment.deleteMany({ where: { kelasId } });
        await prisma.kelasKuliah.deleteMany({ where: { id: kelasId } });
      }
      if (mkId) await prisma.mataKuliah.deleteMany({ where: { id: mkId } });
      if (taId) await prisma.tahunAkademik.deleteMany({ where: { id: taId } });
      if (createdUserIds.length > 0) {
        await prisma.activityLog.deleteMany({ where: { userId: { in: createdUserIds } } });
        await prisma.mahasiswaProfile.deleteMany({ where: { userId: { in: createdUserIds } } });
        await prisma.dosenProfile.deleteMany({ where: { userId: { in: createdUserIds } } });
        await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
      }
      for (const f of createdFilePaths) {
        await fs.rm(f, { force: true });
      }
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it('SEC-02: blocks student B from downloading student A tugas submission while allowing owner & lecturer', async () => {
    const filename = path.basename(uploadedTugasUrl);
    const forbiddenRes = await fetch(`${baseUrl}/api/v1/storage/files/tugas/${filename}`, {
      headers: { authorization: `Bearer ${mhsBToken}` },
    });
    assert.equal(forbiddenRes.status, 403);

    const ownerRes = await fetch(`${baseUrl}/api/v1/storage/files/tugas/${filename}`, {
      headers: { authorization: `Bearer ${mhsAToken}` },
    });
    assert.equal(ownerRes.status, 200);

    const lecturerRes = await fetch(`${baseUrl}/api/v1/storage/files/tugas/${filename}`, {
      headers: { authorization: `Bearer ${dosenToken}` },
    });
    assert.equal(lecturerRes.status, 200);
  });

  it('SEC-01 & Session Gatekeeping: blocks discussion/material until Tuton -> Tata Tertib -> Session Presensi, and enforces lockAt', async () => {
    // 1. Forum blocked before Tuton activation (SEC-01)
    const noTutonMsg = await fetch(
      `${baseUrl}/api/v1/communication/discussions/${forumSesi1Id}/messages`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${mhsAToken}` },
        body: JSON.stringify({ message: 'Bypass tanpa aktivasi' }),
      }
    );
    assert.equal(noTutonMsg.status, 403);

    // Activate Tuton first
    const actRes = await fetch(`${baseUrl}/api/v1/academic/krs/${enrAId}/activate-tuton`, {
      method: 'PATCH',
      headers: { authorization: `Bearer ${mhsAToken}` },
    });
    assert.equal(actRes.status, 200);

    // 2. Material & Forum still blocked before Tata Tertib accepted
    const noTtMat = await fetch(
      `${baseUrl}/api/v1/learning/bahan-ajar/${bahanAjarId}/track-access`,
      { method: 'POST', headers: { authorization: `Bearer ${mhsAToken}` } }
    );
    assert.equal(noTtMat.status, 403);
    assert.equal(
      ((await noTtMat.json()) as { error_code: string }).error_code,
      ERROR_CODES.PREREQUISITE_NOT_MET
    );

    // Accept Tata Tertib
    const ttRes = await fetch(`${baseUrl}/api/v1/academic/krs/${enrAId}/accept-tata-tertib`, {
      method: 'POST',
      headers: { authorization: `Bearer ${mhsAToken}` },
    });
    assert.equal(ttRes.status, 200);

    // 3. Material & Forum blocked before Sesi 1 Presensi
    const noPresMsg = await fetch(
      `${baseUrl}/api/v1/communication/discussions/${forumSesi1Id}/messages`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${mhsAToken}` },
        body: JSON.stringify({ message: 'Bypass sebelum absen sesi 1' }),
      }
    );
    assert.equal(noPresMsg.status, 403);

    // Verify Sesi list exposes locked gate_status prior to attendance
    const sesiResBefore = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasId}/sesi`, {
      headers: { authorization: `Bearer ${mhsAToken}` },
    });
    assert.equal(sesiResBefore.status, 200);
    const sesiListBefore = (
      await sesiResBefore.json()
    ) as { data: Array<{ id: string; student_progress: { gate_status: { materials_unlocked: boolean; reason: string | null } } }> };
    const s1Gate = sesiListBefore.data.find((s) => s.id === sesi1Id)!.student_progress.gate_status;
    assert.equal(s1Gate.materials_unlocked, false);
    assert.equal(s1Gate.reason, 'ATTENDANCE_REQUIRED');

    // Record Sesi 1 Presensi
    const presRes = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasId}/presensi`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${mhsAToken}` },
      body: JSON.stringify({ sesi_id: sesi1Id, status: 'hadir' }),
    });
    assert.equal(presRes.status, 200);

    // Now Material track & Forum post succeed!
    const okMat = await fetch(`${baseUrl}/api/v1/learning/bahan-ajar/${bahanAjarId}/track-access`, {
      method: 'POST',
      headers: { authorization: `Bearer ${mhsAToken}` },
    });
    assert.equal(okMat.status, 200);

    const okMsg = await fetch(
      `${baseUrl}/api/v1/communication/discussions/${forumSesi1Id}/messages`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${mhsAToken}` },
        body: JSON.stringify({ message: 'Pendapat akuntansi saya pada Sesi 1' }),
      }
    );
    assert.equal(okMsg.status, 201);

    // 4. Lecturer locks forum deadline -> next post fails with 409 DEADLINE_PASSED
    const lockRes = await fetch(`${baseUrl}/api/v1/communication/discussions/${forumSesi1Id}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${dosenToken}` },
      body: JSON.stringify({ lock_at: new Date(Date.now() - 60_000).toISOString() }),
    });
    assert.equal(lockRes.status, 200);

    const lockedMsg = await fetch(
      `${baseUrl}/api/v1/communication/discussions/${forumSesi1Id}/messages`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${mhsAToken}` },
        body: JSON.stringify({ message: 'Terlambat kirim setelah deadline' }),
      }
    );
    assert.equal(lockedMsg.status, 409);
    assert.equal(
      ((await lockedMsg.json()) as { error_code: string }).error_code,
      ERROR_CODES.DEADLINE_PASSED
    );
  });

  it('ForumScore + UT_TUTON grading summary and anonymous Tutor Feedback (Sesi 7)', async () => {
    // 1. Lecturer grades forum discussion
    const gradeForumRes = await fetch(
      `${baseUrl}/api/v1/grading/kelas/${kelasId}/discussions/${forumSesi1Id}/scores`,
      {
        method: 'PUT',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${dosenToken}` },
        body: JSON.stringify({
          scores: [{ enrollment_id: enrAId, nilai: 90, feedback_dosen: 'Analisis tajam' }],
        }),
      }
    );
    assert.equal(gradeForumRes.status, 200);

    // 2. Lecturer saves NilaiAkhir in UT_TUTON mode with UAS = 29 (below threshold -> 0% Tuton!)
    const lowUasRes = await fetch(`${baseUrl}/api/v1/grading/enrollments/${enrAId}/nilai`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${dosenToken}` },
      body: JSON.stringify({
        skor_presensi: 100,
        skor_diskusi: 90,
        skor_tugas: 80,
        skor_uts: 0,
        skor_uas: 29,
      }),
    });
    assert.equal(lowUasRes.status, 200);
    const lowBody = (
      await lowUasRes.json()
    ) as { data: { skorTuton: string; skorTotal: string; isLulus: boolean } };
    assert.equal(Number(lowBody.data.skorTuton), 87);
    assert.equal(Number(lowBody.data.skorTotal), 29);
    assert.equal(lowBody.data.isLulus, false);

    // Update UAS = 50 (>= 30 -> 30% Tuton contributes!)
    const passUasRes = await fetch(`${baseUrl}/api/v1/grading/enrollments/${enrAId}/nilai`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${dosenToken}` },
      body: JSON.stringify({
        skor_presensi: 100,
        skor_diskusi: 90,
        skor_tugas: 80,
        skor_uts: 0,
        skor_uas: 50,
      }),
    });
    assert.equal(passUasRes.status, 200);
    const passBody = (
      await passUasRes.json()
    ) as { data: { skorTuton: string; skorTotal: string } };
    // 87 * 0.3 + 50 * 0.7 = 26.1 + 35 = 61.1
    assert.equal(Number(passBody.data.skorTotal), 61.1);

    const summaryRes = await fetch(`${baseUrl}/api/v1/grading/kelas/${kelasId}/me`, {
      headers: { authorization: `Bearer ${mhsAToken}` },
    });
    assert.equal(summaryRes.status, 200);
    const summaryData = (
      await summaryRes.json()
    ) as {
      data: {
        grading_mode: string;
        discussions: { avg_score: number; graded_count: number };
      };
    };
    assert.equal(summaryData.data.grading_mode, 'UT_TUTON');
    assert.equal(summaryData.data.discussions.graded_count, 1);

    // 3. Anonymous Tutor Feedback (Sesi 7)
    const fbRes = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasId}/tutor-feedback`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${mhsAToken}` },
      body: JSON.stringify({
        rating_penguasaan: 5,
        rating_respon: 4,
        rating_keaktifan: 5,
        komentar: 'Tutor sangat responsif menjawab diskusi',
      }),
    });
    assert.equal(fbRes.status, 201);

    // Duplicate feedback rejected 409
    const dupFb = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasId}/tutor-feedback`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${mhsAToken}` },
      body: JSON.stringify({
        rating_penguasaan: 4,
        rating_respon: 4,
        rating_keaktifan: 4,
      }),
    });
    assert.equal(dupFb.status, 409);

    const dosenFbRes = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasId}/tutor-feedback`, {
      headers: { authorization: `Bearer ${dosenToken}` },
    });
    assert.equal(dosenFbRes.status, 200);
    const dosenFb = (
      await dosenFbRes.json()
    ) as { data: { total_respondents: number; avg_penguasaan: number; comments: string[] } };
    assert.equal(dosenFb.data.total_respondents, 1);
    assert.equal(dosenFb.data.avg_penguasaan, 5);
    assert.deepEqual(dosenFb.data.comments, ['Tutor sangat responsif menjawab diskusi']);
    assert.ok(sesi0Id.length > 0);
  });
});
