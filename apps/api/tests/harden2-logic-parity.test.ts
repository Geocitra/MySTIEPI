import 'dotenv/config';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import { ERROR_CODES } from '@mystiepi/shared';

const { createApp } = await import('../src/app.js');
const { prisma } = await import('../src/config/prisma.js');

describe('HARDEN-02 - Alih Kredit Yudisium, Tuton Lock, UT_TUTON Denominator, Private DM & Cert Scope', () => {
  const runId = crypto.randomUUID().slice(0, 8);
  let server: http.Server;
  let baseUrl = '';
  let adminToken = '';
  let dosenToken = '';
  let mhsToken = '';
  let outsiderMhsToken = '';
  let asesorToken = '';

  let prevActiveTaId: string | null = null;
  let taId = '';
  let mkId = '';
  let kelasId = '';
  let enrollmentId = '';
  let mhsUserId = '';
  let mhsProfileId = '';
  let dosenUserId = '';
  let outsiderUserId = '';
  let asesorUserId = '';
  let skema1Id = '';
  let skema2Id = '';
  let tugasSesi3Id = '';
  let certId = '';

  const createdUserIds: string[] = [];

  before(async () => {
    await prisma.$connect();
    const prev = await prisma.tahunAkademik.findFirst({ where: { isActive: true } });
    prevActiveTaId = prev?.id ?? null;

    server = http.createServer(createApp());
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address();
    assert.ok(addr && typeof addr !== 'string');
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const mnj = await prisma.programStudi.findUnique({ where: { kodeProdi: 'MNJ' } });
    assert.ok(mnj);

    const lAdm = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        identifier: 'biro.akademik@stiepi.ac.id',
        password: 'AdminStiepi2026!',
      }),
    });
    adminToken = ((await lAdm.json()) as { data: { access_token: string } }).data.access_token;

    const [dRes, m1Res, m2Res, asRes] = await Promise.all([
      fetch(`${baseUrl}/api/v1/users/dosen`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({
          nama_lengkap: `Dosen H2 ${runId}`,
          email: `dosen.h2.${runId}@qa.mystiepi.test`,
          password: 'Password123!',
          nidn: `H2D-${runId}`,
          prodi_id: mnj.id,
        }),
      }),
      fetch(`${baseUrl}/api/v1/users/mahasiswa`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({
          nama_lengkap: `Mhs H2 ${runId}`,
          email: `mhs.h2.${runId}@qa.mystiepi.test`,
          password: 'Password123!',
          nim: `H2M-${runId}`,
          prodi_id: mnj.id,
          angkatan: 2026,
        }),
      }),
      fetch(`${baseUrl}/api/v1/users/mahasiswa`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({
          nama_lengkap: `Outsider H2 ${runId}`,
          email: `out.h2.${runId}@qa.mystiepi.test`,
          password: 'Password123!',
          nim: `H2O-${runId}`,
          prodi_id: mnj.id,
          angkatan: 2026,
        }),
      }),
      fetch(`${baseUrl}/api/v1/users/dosen`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({
          nama_lengkap: `Asesor H2 ${runId}`,
          email: `asesor.h2.${runId}@qa.mystiepi.test`,
          password: 'Password123!',
          nidn: `H2A-${runId}`,
          prodi_id: mnj.id,
          is_asesor: true,
        }),
      }),
    ]);

    const dJson = (await dRes.json()) as { data: { user: { id: string }; profile: { id: string } } };
    const m1Json = (await m1Res.json()) as { data: { user: { id: string }; profile: { id: string } } };
    const m2Json = (await m2Res.json()) as { data: { user: { id: string } } };
    const asJson = (await asRes.json()) as { data: { user: { id: string } } };
    dosenUserId = dJson.data.user.id;
    mhsUserId = m1Json.data.user.id;
    mhsProfileId = m1Json.data.profile.id;
    outsiderUserId = m2Json.data.user.id;
    asesorUserId = asJson.data.user.id;
    createdUserIds.push(dosenUserId, mhsUserId, outsiderUserId, asesorUserId);

    // Promote mhs2 to instruktur_asesor user role properly on asesorUserId
    await prisma.user.update({
      where: { id: asesorUserId },
      data: { primaryRole: 'instruktur_asesor' },
    });

    const [lD, lM1, lM2, lAs] = await Promise.all([
      fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ identifier: `H2D-${runId}`, password: 'Password123!' }),
      }),
      fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ identifier: `H2M-${runId}`, password: 'Password123!' }),
      }),
      fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ identifier: `H2O-${runId}`, password: 'Password123!' }),
      }),
      fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ identifier: `H2A-${runId}`, password: 'Password123!' }),
      }),
    ]);
    dosenToken = ((await lD.json()) as { data: { access_token: string } }).data.access_token;
    mhsToken = ((await lM1.json()) as { data: { access_token: string } }).data.access_token;
    outsiderMhsToken = ((await lM2.json()) as { data: { access_token: string } }).data.access_token;
    asesorToken = ((await lAs.json()) as { data: { access_token: string } }).data.access_token;

    const now = Date.now();
    const taRes = await fetch(`${baseUrl}/api/v1/academic/tahun-akademik`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        kode: `8${Math.floor(1000 + Math.random() * 8999)}`,
        nama: `H2 TA ${runId}`,
        is_active: true,
        krs_start_at: new Date(now - 3600_000).toISOString(),
        krs_end_at: new Date(now + 3600_000 * 24).toISOString(),
      }),
    });
    taId = ((await taRes.json()) as { data: { id: string } }).data.id;

    const mkRes = await fetch(`${baseUrl}/api/v1/academic/mata-kuliah`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        prodi_id: mnj.id,
        kode_mk: `H2-${runId.toUpperCase()}`,
        nama_mk: 'Logic Parity UT',
        sks: 3,
        semester_paket: 1,
      }),
    });
    mkId = ((await mkRes.json()) as { data: { id: string } }).data.id;

    const kRes = await fetch(`${baseUrl}/api/v1/academic/kelas`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        mata_kuliah_id: mkId,
        tahun_akademik_id: taId,
        dosen_id: dJson.data.profile.id,
        nama_kelas: 'A',
        kuota: 30,
        grading_mode: 'UT_TUTON',
        tuton_contribution_percent: 30,
        min_uas_for_tuton: 30,
        bobot_presensi: 20,
        bobot_diskusi: 30,
        bobot_tugas: 50,
      }),
    });
    kelasId = ((await kRes.json()) as { data: { id: string } }).data.id;

    const enrRes = await fetch(`${baseUrl}/api/v1/academic/krs/enroll`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ kelas_id: kelasId, mahasiswa_id: mhsProfileId }),
    });
    enrollmentId = ((await enrRes.json()) as { data: { id: string } }).data.id;
    await fetch(`${baseUrl}/api/v1/academic/krs/${enrollmentId}/status`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'approved' }),
    });
    await prisma.enrollment.update({
      where: { id: enrollmentId },
      data: { tutonActivatedAt: new Date(), tataTertibAcceptedAt: new Date() },
    });

    // Init Tuton Template (Sesi 0..8) + Sesi 0 & Sesi 1 materials + 3 Sesi Tugas + 1 Non-Sesi Campus Tugas
    const initRes = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasId}/init-tuton-template`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${dosenToken}` },
      body: JSON.stringify({}),
    });
    assert.ok(initRes.status === 200 || initRes.status === 201, `Unexpected init status: ${initRes.status}`);

    const sesis = await prisma.sesiKuliah.findMany({
      where: { kelasId },
      orderBy: { pertemuanKe: 'asc' },
    });
    const sesi0 = sesis.find((s) => s.pertemuanKe === 0)!;
    const sesi1 = sesis.find((s) => s.pertemuanKe === 1)!;
    const sesi3 = sesis.find((s) => s.pertemuanKe === 3)!;
    const sesi5 = sesis.find((s) => s.pertemuanKe === 5)!;
    const sesi7 = sesis.find((s) => s.pertemuanKe === 7)!;

    await prisma.bahanAjar.createMany({
      data: [
        {
          mataKuliahId: mkId,
          sesiId: sesi0.id,
          judul: 'RAT Sesi 0',
          tipe: 'pdf',
          fileUrl: '/library/rat.pdf',
          uploadedById: dosenUserId,
        },
        {
          mataKuliahId: mkId,
          sesiId: sesi1.id,
          judul: 'Inisiasi Sesi 1',
          tipe: 'pdf',
          fileUrl: '/library/inisiasi1.pdf',
          uploadedById: dosenUserId,
        },
      ],
    });

    const t3 = await prisma.tugas.create({
      data: { kelasId, sesiId: sesi3.id, judul: 'Tugas Tuton 1', instruksi: 'Kerjakan', deadlineAt: new Date(now + 86400_000) },
    });
    tugasSesi3Id = t3.id;
    await prisma.tugas.createMany({
      data: [
        { kelasId, sesiId: sesi5.id, judul: 'Tugas Tuton 2', instruksi: 'Kerjakan', deadlineAt: new Date(now + 86400_000) },
        { kelasId, sesiId: sesi7.id, judul: 'Tugas Tuton 3', instruksi: 'Kerjakan', deadlineAt: new Date(now + 86400_000) },
        { kelasId, sesiId: null, judul: 'Tugas Tambahan Kampus', instruksi: 'Opsional', deadlineAt: new Date(now + 86400_000) },
      ],
    });

    // Two counted Four Assets certificates for Alih Kredit Yudisium test
    const [sk1, sk2] = await Promise.all([
      prisma.skemaSertifikasi.create({
        data: {
          kodeSkema: `H2S1-${runId}`,
          namaSkema: 'Cert A',
          academyCategory: 'FINANCE_ACCOUNTING',
          certificateType: 'BNSP_COMPETENCY',
          issuerName: 'LSP',
          durasiMenit: 60,
          passingGrade: 70,
          isPublished: true,
          isCountedForGraduation: true,
        },
      }),
      prisma.skemaSertifikasi.create({
        data: {
          kodeSkema: `H2S2-${runId}`,
          namaSkema: 'Cert B',
          academyCategory: 'LANGUAGE_COMM',
          certificateType: 'COURSE_COMPLETION',
          issuerName: 'STIEPI',
          durasiMenit: 60,
          passingGrade: 70,
          isPublished: true,
          isCountedForGraduation: true,
        },
      }),
    ]);
    skema1Id = sk1.id;
    skema2Id = sk2.id;

    const c1 = await prisma.certificate.create({
      data: {
        userId: mhsUserId,
        skemaId: skema1Id,
        nomorSertifikat: `H2C1-${runId}`,
        certificateType: 'BNSP_COMPETENCY',
        issuerName: 'LSP',
      },
    });
    certId = c1.id;
    await prisma.certificate.create({
      data: {
        userId: mhsUserId,
        skemaId: skema2Id,
        nomorSertifikat: `H2C2-${runId}`,
        certificateType: 'COURSE_COMPLETION',
        issuerName: 'STIEPI',
      },
    });
  });

  after(async () => {
    try {
      if (prevActiveTaId) {
        await prisma.tahunAkademik.update({ where: { id: prevActiveTaId }, data: { isActive: true } });
      }
      await prisma.skemaAssessor.deleteMany({ where: { skemaId: { in: [skema1Id, skema2Id].filter(Boolean) } } });
      await prisma.certificate.deleteMany({ where: { userId: mhsUserId } });
      await prisma.skemaSertifikasi.deleteMany({ where: { id: { in: [skema1Id, skema2Id].filter(Boolean) } } });
      if (kelasId) {
        await prisma.privateChatMessage.deleteMany({
          where: { OR: [{ senderId: { in: createdUserIds } }, { recipientId: { in: createdUserIds } }] },
        });
        await prisma.tugasSubmission.deleteMany({ where: { mahasiswaId: mhsProfileId } });
        await prisma.tugas.deleteMany({ where: { kelasId } });
        await prisma.bahanAjar.deleteMany({ where: { mataKuliahId: mkId } });
        await prisma.forumScore.deleteMany({ where: { kelasId } });
        await prisma.nilaiAkhir.deleteMany({ where: { enrollmentId } });
        await prisma.discussion.deleteMany({ where: { kelasId } });
        await prisma.sesiKuliah.deleteMany({ where: { kelasId } });
        await prisma.enrollment.deleteMany({ where: { kelasId } });
        await prisma.kelasKuliah.deleteMany({ where: { id: kelasId } });
      }
      if (mkId) await prisma.mataKuliah.deleteMany({ where: { id: mkId } });
      if (taId) await prisma.tahunAkademik.deleteMany({ where: { id: taId } });
      if (createdUserIds.length > 0) {
        await prisma.mahasiswaProfile.deleteMany({ where: { userId: { in: createdUserIds } } });
        await prisma.dosenProfile.deleteMany({ where: { userId: { in: createdUserIds } } });
        await prisma.activityLog.deleteMany({ where: { userId: { in: createdUserIds } } });
        await prisma.refreshToken.deleteMany({ where: { userId: { in: createdUserIds } } });
        await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
      }
    } finally {
      server?.close();
      await prisma.$disconnect();
    }
  });

  it('F-05: UT_TUTON counts session-linked Tugas (3) excluding campus tugas and counts Sesi 1-8 materials excluding Sesi 0', async () => {
    await prisma.tugasSubmission.create({
      data: {
        tugasId: tugasSesi3Id,
        mahasiswaId: mhsProfileId,
        fileUrl: '/library/sub1.pdf',
        fileHash: 'b'.repeat(64),
        status: 'graded',
        nilai: 90,
        gradedById: dosenUserId,
        gradedAt: new Date(),
      },
    });

    const sugRes = await fetch(`${baseUrl}/api/v1/grading/enrollments/${enrollmentId}/suggested`, {
      headers: { authorization: `Bearer ${dosenToken}` },
    });
    assert.equal(sugRes.status, 200);
    const sug = ((await sugRes.json()) as {
      data: {
        total_tugas: number;
        skor_tugas: number;
        aktivitas_summary: { materials_total: number };
      };
    }).data;

    assert.equal(sug.total_tugas, 3, 'UT_TUTON must exclude non-session campus tasks');
    assert.equal(sug.skor_tugas, 30, '90 / 3 = 30.00 (not divided by 4)');
    assert.equal(sug.aktivitas_summary.materials_total, 1, 'Sesi 0 material must be excluded');
  });

  it('F-04: locks Tuton opt-out after activity/grade (409) & counts sksAlihKredit toward graduation readiness', async () => {
    const optOutRes = await fetch(`${baseUrl}/api/v1/academic/krs/tuton-consent`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${mhsToken}` },
      body: JSON.stringify({ items: [{ enrollment_id: enrollmentId, ikut_tuton: false }] }),
    });
    assert.equal(optOutRes.status, 409);
    const optOutBody = (await optOutRes.json()) as { error_code?: string };
    assert.equal(optOutBody.error_code, ERROR_CODES.CONFLICT);

    // Finalize 3-SKS course pass + set sksAlihKredit = 141 -> effective SKS = 144 -> eligible!
    await prisma.mahasiswaProfile.update({
      where: { id: mhsProfileId },
      data: { sksAlihKredit: 141 },
    });
    const upsertRes = await fetch(`${baseUrl}/api/v1/grading/enrollments/${enrollmentId}/nilai`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${dosenToken}` },
      body: JSON.stringify({
        skor_presensi: 90,
        skor_diskusi: 90,
        skor_tugas: 90,
        skor_uts: 85,
        skor_uas: 88,
      }),
    });
    assert.equal(upsertRes.status, 200);
    const nilaiId = ((await upsertRes.json()) as { data: { id: string } }).data.id;
    const finRes = await fetch(`${baseUrl}/api/v1/grading/nilai/${nilaiId}/finalize`, {
      method: 'PATCH',
      headers: { authorization: `Bearer ${dosenToken}` },
    });
    assert.equal(finRes.status, 200);

    const readyRes = await fetch(`${baseUrl}/api/v1/grading/graduation-readiness/me`, {
      headers: { authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(readyRes.status, 200);
    const ready = ((await readyRes.json()) as {
      data: { eligible_for_graduation: boolean; criteria: { sks: { met: boolean; current: number } } };
    }).data;
    assert.equal(ready.criteria.sks.current, 144);
    assert.equal(ready.criteria.sks.met, true);
    assert.equal(ready.eligible_for_graduation, true);
  });

  it('F-06 & F-11: enforces academic relation on private chat and SkemaAssessor check on certificate PDF', async () => {
    // 1. Outsider student cannot DM enrolled student or class lecturer
    const blockedDm = await fetch(`${baseUrl}/api/v1/communication/private`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${outsiderMhsToken}` },
      body: JSON.stringify({ recipient_id: mhsUserId, message: 'Halo acak' }),
    });
    assert.equal(blockedDm.status, 403);

    const blockedList = await fetch(`${baseUrl}/api/v1/communication/private/${mhsUserId}`, {
      headers: { authorization: `Bearer ${outsiderMhsToken}` },
    });
    assert.equal(blockedList.status, 403);

    // Enrolled student CAN DM their class lecturer
    const okDm = await fetch(`${baseUrl}/api/v1/communication/private`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${mhsToken}` },
      body: JSON.stringify({ recipient_id: dosenUserId, message: 'Selamat pagi Pak/Bu Dosen' }),
    });
    assert.equal(okDm.status, 201);

    // 2. Unassigned assessor receives 403 on certificate PDF until assigned to SkemaAssessor
    const unassignedPdfRes = await fetch(`${baseUrl}/api/v1/certifications/${certId}/pdf`, {
      headers: { authorization: `Bearer ${asesorToken}` },
    });
    assert.equal(unassignedPdfRes.status, 403);

    await prisma.skemaAssessor.create({
      data: { skemaId: skema1Id, userId: asesorUserId, assignedById: dosenUserId },
    });
    const assignedPdfRes = await fetch(`${baseUrl}/api/v1/certifications/${certId}/pdf`, {
      headers: { authorization: `Bearer ${asesorToken}` },
    });
    assert.equal(assignedPdfRes.status, 200);
    const buf = Buffer.from(await assignedPdfRes.arrayBuffer());
    assert.equal(buf.subarray(0, 4).toString('utf8'), '%PDF');

    // 3. F-10: Study assistant never throws unhandled 500 when provider fails/unconfigured (503 or 200)
    const aiRes = await fetch(`${baseUrl}/api/v1/ai/study-assistant`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${mhsToken}` },
      body: JSON.stringify({ kelas_id: kelasId, prompt: 'Jelaskan konsep dasar manajemen modal' }),
    });
    assert.ok(aiRes.status === 503 || aiRes.status === 200, `Unexpected AI status: ${aiRes.status}`);
  });
});
