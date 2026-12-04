import 'dotenv/config';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import { ERROR_CODES } from '@mystiepi/shared';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { runWorkerTick } from '../../worker/src/worker.js';

describe('QA-Fase 4 - Live E2E Exam Engine, Worker Auto-Submit, BNSP Cert & LKAM Snapshot', () => {
  const runId = crypto.randomUUID().slice(0, 8);
  let server: http.Server;
  let baseUrl = '';
  let adminToken = '';
  let academyAdminToken = '';

  const createdUserIds: string[] = [];
  const createdTaIds: string[] = [];
  const createdMkIds: string[] = [];
  const createdKelasIds: string[] = [];
  const createdSkemaIds: string[] = [];
  const createdExamIds: string[] = [];
  const createdSoalIds: string[] = [];

  let dosenToken = '';
  let mhsToken = '';
  let mhsUserId = '';
  let publicToken = '';

  let mkId = '';
  let kelasId = '';
  let enrollmentId = '';
  let uasExamId = '';
  let uasAttemptId = '';
  let soalUas1Id = '';

  let skemaBnspId = '';
  let certExamId = '';

  before(async () => {
    await prisma.$connect();
    server = http.createServer(createApp());
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address();
    assert.ok(addr && typeof addr !== 'string');
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const mnj = await prisma.programStudi.findUnique({ where: { kodeProdi: 'MNJ' } });
    assert.ok(mnj);

    // Login Admin Akademik & Admin Academy
    const lAdm = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        identifier: 'biro.akademik@stiepi.ac.id',
        password: 'AdminStiepi2026!',
      }),
    });
    adminToken = ((await lAdm.json()) as { data: { access_token: string } }).data.access_token;

    const lAcad = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        identifier: 'academy@stiepi.ac.id',
        password: 'AdminStiepi2026!',
      }),
    });
    academyAdminToken = ((await lAcad.json()) as { data: { access_token: string } }).data.access_token;

    // Create Dosen (also Asesor), Mahasiswa, and Public Participant
    const dRes = await fetch(`${baseUrl}/api/v1/users/dosen`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        nama_lengkap: `Dosen Asesor QA4 ${runId}`,
        email: `dosen.qa4.${runId}@qa.mystiepi.test`,
        password: 'Password123!',
        nidn: `NIDN4-${runId}`,
        prodi_id: mnj.id,
        is_asesor: true,
      }),
    });
    const dJson = (await dRes.json()) as { data: { user: { id: string }; profile: { id: string } } };
    createdUserIds.push(dJson.data.user.id);

    const mRes = await fetch(`${baseUrl}/api/v1/users/mahasiswa`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        nama_lengkap: `Mhs QA4 ${runId}`,
        email: `mhs.qa4.${runId}@qa.mystiepi.test`,
        password: 'Password123!',
        nim: `QA4M-${runId}`,
        prodi_id: mnj.id,
        angkatan: 2026,
      }),
    });
    const mJson = (await mRes.json()) as { data: { user: { id: string }; profile: { id: string } } };
    mhsUserId = mJson.data.user.id;
    createdUserIds.push(mhsUserId);

    const pubRes = await fetch(`${baseUrl}/api/v1/auth/register-public`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        nama_lengkap: `Pub QA4 ${runId}`,
        email: `pub.qa4.${runId}@qa.mystiepi.test`,
        password: 'Password123!',
        instansi: 'Bank Nagari',
      }),
    });
    const pubJson = (await pubRes.json()) as {
      data: { user: { id: string }; access_token: string };
    };
    createdUserIds.push(pubJson.data.user.id);
    publicToken = pubJson.data.access_token;

    // Login Dosen & Mahasiswa
    const lD = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier: `NIDN4-${runId}`, password: 'Password123!' }),
    });
    dosenToken = ((await lD.json()) as { data: { access_token: string } }).data.access_token;

    const lM = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier: `QA4M-${runId}`, password: 'Password123!' }),
    });
    mhsToken = ((await lM.json()) as { data: { access_token: string } }).data.access_token;

    // Create TA, MK, Kelas, Enroll Mahasiswa
    const now = Date.now();
    const taRes = await fetch(`${baseUrl}/api/v1/academic/tahun-akademik`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        kode: `6${Math.floor(1000 + Math.random() * 8999)}`,
        nama: `QA4 TA ${runId}`,
        is_active: false,
        krs_start_at: new Date(now - 3600_000).toISOString(),
        krs_end_at: new Date(now + 3600_000).toISOString(),
      }),
    });
    const taId = ((await taRes.json()) as { data: { id: string } }).data.id;
    createdTaIds.push(taId);

    const mkRes = await fetch(`${baseUrl}/api/v1/academic/mata-kuliah`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        prodi_id: mnj.id,
        kode_mk: `Q4-${runId.toUpperCase()}`,
        nama_mk: 'Analisis Kredit Bank QA4',
        sks: 3,
        semester_paket: 5,
      }),
    });
    mkId = ((await mkRes.json()) as { data: { id: string } }).data.id;
    createdMkIds.push(mkId);

    const kRes = await fetch(`${baseUrl}/api/v1/academic/kelas`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        mata_kuliah_id: mkId,
        tahun_akademik_id: taId,
        dosen_id: dJson.data.profile.id,
        nama_kelas: 'A',
        kuota: 30,
        bobot_presensi: 15,
        bobot_tugas: 25,
        bobot_uts: 30,
        bobot_uas: 30,
      }),
    });
    kelasId = ((await kRes.json()) as { data: { id: string } }).data.id;
    createdKelasIds.push(kelasId);

    const enrRes = await fetch(`${baseUrl}/api/v1/academic/krs/enroll`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ kelas_id: kelasId, mahasiswa_id: mJson.data.profile.id }),
    });
    enrollmentId = ((await enrRes.json()) as { data: { id: string } }).data.id;

    // Seed 2 BankSoal for MK + create UAS Exam
    const s1 = await fetch(`${baseUrl}/api/v1/exams/bank-soal`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${dosenToken}` },
      body: JSON.stringify({
        mata_kuliah_id: mkId,
        tipe: 'pg',
        pertanyaan: 'Apa kepanjangan CAR dalam perbankan?',
        opsi_json: { A: 'Capital Adequacy Ratio', B: 'Cash Asset Ratio' },
        kunci_jawaban: 'A',
        bobot_poin: 50,
      }),
    });
    soalUas1Id = ((await s1.json()) as { data: { id: string } }).data.id;
    createdSoalIds.push(soalUas1Id);

    const s2 = await fetch(`${baseUrl}/api/v1/exams/bank-soal`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${dosenToken}` },
      body: JSON.stringify({
        mata_kuliah_id: mkId,
        tipe: 'pg',
        pertanyaan: 'Rasio kredit bermasalah disebut?',
        opsi_json: { A: 'LDR', B: 'NPL' },
        kunci_jawaban: 'B',
        bobot_poin: 50,
      }),
    });
    createdSoalIds.push(((await s2.json()) as { data: { id: string } }).data.id);

    const exRes = await fetch(`${baseUrl}/api/v1/exams`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${dosenToken}` },
      body: JSON.stringify({
        kelas_id: kelasId,
        jenis: 'uas',
        judul: `UAS Kredit ${runId}`,
        window_start: new Date(now - 600_000).toISOString(),
        window_end: new Date(now + 1800_000).toISOString(), // 30 mins remaining
        durasi_menit: 90,
        jumlah_soal: 2,
        is_randomized: false,
        passing_grade: 70,
        max_attempts: 1,
      }),
    });
    assert.equal(exRes.status, 201);
    uasExamId = ((await exRes.json()) as { data: { id: string } }).data.id;
    createdExamIds.push(uasExamId);
  });

  after(async () => {
    if (createdExamIds.length > 0) {
      await prisma.certificate.deleteMany({
        where: { examAttempt: { examId: { in: createdExamIds } } },
      });
      await prisma.examAttempt.deleteMany({ where: { examId: { in: createdExamIds } } });
      await prisma.exam.deleteMany({ where: { id: { in: createdExamIds } } });
    }
    if (createdSoalIds.length > 0) {
      await prisma.bankSoal.deleteMany({ where: { id: { in: createdSoalIds } } });
    }
    if (createdSkemaIds.length > 0) {
      await prisma.sertifikasiEnrollment.deleteMany({ where: { skemaId: { in: createdSkemaIds } } });
      await prisma.skemaSertifikasi.deleteMany({ where: { id: { in: createdSkemaIds } } });
    }
    if (createdKelasIds.length > 0) {
      await prisma.nilaiAkhir.deleteMany({
        where: { enrollment: { kelasId: { in: createdKelasIds } } },
      });
      await prisma.enrollment.deleteMany({ where: { kelasId: { in: createdKelasIds } } });
      await prisma.discussion.deleteMany({ where: { kelasId: { in: createdKelasIds } } });
      await prisma.kelasKuliah.deleteMany({ where: { id: { in: createdKelasIds } } });
    }
    if (createdMkIds.length > 0) {
      await prisma.mataKuliah.deleteMany({ where: { id: { in: createdMkIds } } });
    }
    if (createdTaIds.length > 0) {
      await prisma.tahunAkademik.deleteMany({ where: { id: { in: createdTaIds } } });
    }
    if (createdUserIds.length > 0) {
      await prisma.activityLog.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.refreshToken.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.publicParticipantProfile.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.mahasiswaProfile.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.dosenProfile.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
    if (server) {
      await new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
      );
    }
  });

  it('QA4-01 & QA4-02: Exam start strips kunciJawaban, caps expiresAt, auto-saves & resumes on reconnect', async () => {
    const startRes = await fetch(`${baseUrl}/api/v1/exams/${uasExamId}/start`, {
      method: 'POST',
      headers: { authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(startRes.status, 201);
    const startJson = (await startRes.json()) as {
      data: {
        attempt: { id: string; expiresAt: string };
        questions: Array<Record<string, unknown>>;
      };
    };
    uasAttemptId = startJson.data.attempt.id;

    // Must not expose kunciJawaban
    for (const q of startJson.data.questions) {
      assert.equal('kunciJawaban' in q, false);
      assert.equal('kunci_jawaban' in q, false);
    }

    // Auto-save answer for soal 1
    const saveRes = await fetch(`${baseUrl}/api/v1/exams/attempts/${uasAttemptId}/answer`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${mhsToken}` },
      body: JSON.stringify({ soal_id: soalUas1Id, jawaban: 'A', tab_switch_increment: 1 }),
    });
    assert.equal(saveRes.status, 200);

    // Simulate reconnect: calling /start again resumes same attempt with saved jawabanJson
    const resumeRes = await fetch(`${baseUrl}/api/v1/exams/${uasExamId}/start`, {
      method: 'POST',
      headers: { authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(resumeRes.status, 201);
    const resumeJson = (await resumeRes.json()) as {
      data: { attempt: { id: string; jawabanJson: Record<string, string>; tabSwitchCount: number } };
    };
    assert.equal(resumeJson.data.attempt.id, uasAttemptId);
    assert.equal(resumeJson.data.attempt.jawabanJson[soalUas1Id], 'A');
    assert.equal(resumeJson.data.attempt.tabSwitchCount, 1);
  });

  it('QA4-03: Worker runWorkerTick() auto-submits expired exam attempt & computes score', async () => {
    // Force attempt expiresAt to 5 minutes ago (past 60s grace period)
    await prisma.examAttempt.update({
      where: { id: uasAttemptId },
      data: { expiresAt: new Date(Date.now() - 5 * 60_000) },
    });

    const processed = await runWorkerTick();
    assert.ok(processed >= 1);

    const updated = await prisma.examAttempt.findUnique({ where: { id: uasAttemptId } });
    assert.ok(updated);
    assert.equal(updated.status, 'auto_submitted');
    assert.equal(Number(updated.skorAkhir), 50); // 1 of 2 PG questions (50/100 pts)
  });

  it('QA4-04: BNSP Competency certification requires Asesor review, issues QR cert, and supports public verify/revoke', async () => {
    const skemaRes = await fetch(`${baseUrl}/api/v1/certifications/skemas`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${academyAdminToken}` },
      body: JSON.stringify({
        kode_skema: `BNSP-${runId.toUpperCase()}`,
        nama_skema: 'Teller Perbankan Syariah BNSP',
        academy_category: 'FINANCE_ACCOUNTING',
        certificate_type: 'BNSP_COMPETENCY',
        issuer_name: 'LSP Perbankan Indonesia',
        biaya: 0,
        durasi_menit: 60,
        passing_grade: 75,
        is_published: true,
      }),
    });
    assert.equal(skemaRes.status, 201);
    skemaBnspId = ((await skemaRes.json()) as { data: { id: string } }).data.id;
    createdSkemaIds.push(skemaBnspId);

    const soalRes = await fetch(`${baseUrl}/api/v1/exams/bank-soal`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${academyAdminToken}` },
      body: JSON.stringify({
        skema_id: skemaBnspId,
        tipe: 'pg',
        pertanyaan: 'Prinsip dasar akad Wadiah adalah?',
        opsi_json: { A: 'Titipan', B: 'Jual Beli' },
        kunci_jawaban: 'A',
        bobot_poin: 100,
      }),
    });
    const soalCertId = ((await soalRes.json()) as { data: { id: string } }).data.id;
    createdSoalIds.push(soalCertId);

    const now = Date.now();
    const certExRes = await fetch(`${baseUrl}/api/v1/exams`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${academyAdminToken}` },
      body: JSON.stringify({
        skema_id: skemaBnspId,
        jenis: 'sertifikasi',
        judul: `Ujian BNSP ${runId}`,
        window_start: new Date(now - 600_000).toISOString(),
        window_end: new Date(now + 3600_000).toISOString(),
        durasi_menit: 60,
        jumlah_soal: 1,
        passing_grade: 75,
      }),
    });
    certExamId = ((await certExRes.json()) as { data: { id: string } }).data.id;
    createdExamIds.push(certExamId);

    // Public participant enrolls in free published scheme
    const enrRes = await fetch(`${baseUrl}/api/v1/certifications/enroll`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${publicToken}` },
      body: JSON.stringify({ skema_id: skemaBnspId }),
    });
    assert.equal(enrRes.status, 201);

    // Start, answer, and submit BNSP exam -> must enter pending_assessor_review!
    const stRes = await fetch(`${baseUrl}/api/v1/exams/${certExamId}/start`, {
      method: 'POST',
      headers: { authorization: `Bearer ${publicToken}` },
    });
    const certAttemptId = ((await stRes.json()) as { data: { attempt: { id: string } } }).data.attempt.id;

    await fetch(`${baseUrl}/api/v1/exams/attempts/${certAttemptId}/answer`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${publicToken}` },
      body: JSON.stringify({ soal_id: soalCertId, jawaban: 'A' }),
    });

    const subRes = await fetch(`${baseUrl}/api/v1/exams/attempts/${certAttemptId}/submit`, {
      method: 'POST',
      headers: { authorization: `Bearer ${publicToken}` },
    });
    assert.equal(subRes.status, 200);
    const subJson = (await subRes.json()) as { data: { status: string } };
    assert.equal(subJson.data.status, 'pending_assessor_review');

    // Asesor reviews and marks competent
    const revRes = await fetch(`${baseUrl}/api/v1/exams/attempts/${certAttemptId}/review`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${academyAdminToken}` },
      body: JSON.stringify({
        manual_score_points: 0,
        is_competent: true,
        catatan_asesor: 'Kompeten praktik teller syariah',
      }),
    });
    assert.equal(revRes.status, 200);

    // Mahasiswa (unrelated user) tries to issue public user's certificate -> 403 FORBIDDEN!
    const hijackIssue = await fetch(`${baseUrl}/api/v1/certifications/attempts/${certAttemptId}/issue`, {
      method: 'POST',
      headers: { authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(hijackIssue.status, 403);

    // Owner issues certificate -> 201
    const issueRes = await fetch(`${baseUrl}/api/v1/certifications/attempts/${certAttemptId}/issue`, {
      method: 'POST',
      headers: { authorization: `Bearer ${publicToken}` },
    });
    assert.equal(issueRes.status, 201);
    const certJson = (await issueRes.json()) as {
      data: { id: string; verificationToken: string };
    };

    // Public QR verify -> active
    const v1 = await fetch(`${baseUrl}/api/v1/certifications/verify/${certJson.data.verificationToken}`);
    assert.equal(v1.status, 200);
    assert.equal(((await v1.json()) as { data: { status: string } }).data.status, 'active');

    // Revoke -> public verify returns revoked
    const revCert = await fetch(`${baseUrl}/api/v1/certifications/${certJson.data.id}/revoke`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${academyAdminToken}` },
      body: JSON.stringify({ reason: 'Pelanggaran kode etik asesmen' }),
    });
    assert.equal(revCert.status, 200);

    const v2 = await fetch(`${baseUrl}/api/v1/certifications/verify/${certJson.data.verificationToken}`);
    assert.equal(v2.status, 200);
    assert.equal(((await v2.json()) as { data: { status: string } }).data.status, 'revoked');
  });

  it('QA4-05: Gradebook finalization snapshots MK/SKS so LKAM stays immutable after curriculum edit', async () => {
    const upNilai = await fetch(`${baseUrl}/api/v1/grading/enrollments/${enrollmentId}/nilai`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${dosenToken}` },
      body: JSON.stringify({
        skor_presensi: 100,
        skor_tugas: 80,
        skor_uts: 85,
        skor_uas: 90,
      }),
    });
    assert.equal(upNilai.status, 200);
    const nilaiId = ((await upNilai.json()) as { data: { id: string } }).data.id;

    const finRes = await fetch(`${baseUrl}/api/v1/grading/nilai/${nilaiId}/finalize`, {
      method: 'PATCH',
      headers: { authorization: `Bearer ${dosenToken}` },
    });
    assert.equal(finRes.status, 200);

    // Modify MataKuliah SKS in DB from 3 -> 6
    await prisma.mataKuliah.update({ where: { id: mkId }, data: { sks: 6 } });

    // Mahasiswa LKAM must still show snapshot_sks = 3 and IPK = 4.0!
    const lkamRes = await fetch(`${baseUrl}/api/v1/grading/lkam/me`, {
      headers: { authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(lkamRes.status, 200);
    const lkamJson = (await lkamRes.json()) as {
      data: {
        summary: { ipk: number; total_sks_lulus: number };
        transkrip: Array<{ sks: number; nilai_huruf: string }>;
      };
    };
    assert.equal(lkamJson.data.summary.ipk, 4.0);
    assert.equal(lkamJson.data.summary.total_sks_lulus, 3);
    assert.equal(lkamJson.data.transkrip[0].sks, 3);
    assert.equal(lkamJson.data.transkrip[0].nilai_huruf, 'A');

    // Verify Four Future Assets endpoint works for Mahasiswa
    const assetsRes = await fetch(`${baseUrl}/api/v1/certifications/four-assets/me`, {
      headers: { authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(assetsRes.status, 200);
    const assetsJson = (await assetsRes.json()) as {
      data: {
        asset_1_academic_degree: { ipk: number };
        asset_2_professional_credentials: { required_minimum: number };
      };
    };
    assert.equal(assetsJson.data.asset_1_academic_degree.ipk, 4.0);
    assert.equal(assetsJson.data.asset_2_professional_credentials.required_minimum, 2);
  });
});
