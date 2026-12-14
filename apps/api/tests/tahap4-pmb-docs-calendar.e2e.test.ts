import 'dotenv/config';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';

describe('Tahap 4 - Live E2E PMB CBT, Verifikasi Berkas Mahasiswa & Kalender Akademik', () => {
  const runId = crypto.randomUUID().slice(0, 8);
  let server: http.Server;
  let baseUrl = '';
  let adminToken = '';
  let applicantToken = '';

  let prodiMnjId = '';
  let previousActiveTaId: string | null = null;

  const createdUserIds: string[] = [];
  const createdTaIds: string[] = [];
  const createdPeriodIds: string[] = [];
  const createdEventIds: string[] = [];

  let taId = '';
  let periodId = '';
  let applicantUserId = '';
  let applicantId = '';
  let pmbTxId = '';
  let convertedMhsProfileId = '';

  const applicantEmail = `pmb.t4.${runId}@qa.mystiepi.test`;
  const applicantNik = `137101${String(Math.floor(1000000000 + Math.random() * 8000000000))}`;
  const convertedNim = `T4M-${runId}`;

  before(async () => {
    try {
      await prisma.$connect();
      server = http.createServer(createApp());
      await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
      const addr = server.address();
      assert.ok(addr && typeof addr !== 'string');
      baseUrl = `http://127.0.0.1:${addr.port}`;

      const [mnj, prevTa] = await Promise.all([
        prisma.programStudi.findUnique({ where: { kodeProdi: 'MNJ' } }),
        prisma.tahunAkademik.findFirst({ where: { isActive: true }, select: { id: true } }),
      ]);
      assert.ok(mnj, 'Seed Prodi MNJ harus ada di DB');
      prodiMnjId = mnj.id;
      previousActiveTaId = prevTa?.id ?? null;

      const admLogin = await fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          identifier: 'biro.akademik@stiepi.ac.id',
          password: 'AdminStiepi2026!',
        }),
      });
      assert.equal(admLogin.status, 200);
      adminToken = ((await admLogin.json()) as { data: { access_token: string } }).data
        .access_token;

      const randKode = String(Math.floor(60000 + Math.random() * 9000));
      const taRes = await fetch(`${baseUrl}/api/v1/academic/tahun-akademik`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          kode: randKode,
          nama: `Masa T4 ${runId}`,
          is_active: true,
          krs_start_at: new Date(Date.now() - 86400_000).toISOString(),
          krs_end_at: new Date(Date.now() + 86400_000 * 7).toISOString(),
        }),
      });
      assert.equal(taRes.status, 201);
      taId = ((await taRes.json()) as { data: { id: string } }).data.id;
      createdTaIds.push(taId);

      // Register peserta_umum account for PMB CBT applicant
      const regUser = await fetch(`${baseUrl}/api/v1/auth/register-public`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          nama_lengkap: `Calon Mahasiswa T4 ${runId}`,
          email: applicantEmail,
          no_hp: '081234567899',
          password: 'Password123!',
          instansi: 'SMA Negeri 1 Padang',
        }),
      });
      assert.equal(regUser.status, 201);
      const regBody = (await regUser.json()) as {
        data: { access_token: string; user: { id: string } };
      };
      applicantToken = regBody.data.access_token;
      applicantUserId = regBody.data.user.id;
      createdUserIds.push(applicantUserId);
    } catch (err) {
      console.error('[tahap4-pmb-docs-calendar.e2e before error]', err);
      throw err;
    }
  });

  after(async () => {
    try {
      if (previousActiveTaId) {
        await prisma.tahunAkademik.updateMany({
          where: { id: previousActiveTaId },
          data: { isActive: true },
        });
      }
      if (createdEventIds.length > 0) {
        await prisma.academicCalendarEvent.deleteMany({
          where: { id: { in: createdEventIds } },
        });
      }
      if (createdPeriodIds.length > 0) {
        await prisma.pmbApplicant.deleteMany({
          where: { periodId: { in: createdPeriodIds } },
        });
        await prisma.examAttempt.deleteMany({
          where: { exam: { pmbPeriodId: { in: createdPeriodIds } } },
        });
        await prisma.exam.deleteMany({
          where: { pmbPeriodId: { in: createdPeriodIds } },
        });
        await prisma.bankSoal.deleteMany({
          where: { pmbPeriodId: { in: createdPeriodIds } },
        });
        await prisma.pmbPeriod.deleteMany({
          where: { id: { in: createdPeriodIds } },
        });
      }
      if (createdUserIds.length > 0) {
        await prisma.transaction.deleteMany({ where: { userId: { in: createdUserIds } } });
        await prisma.activityLog.deleteMany({ where: { userId: { in: createdUserIds } } });
        await prisma.refreshToken.deleteMany({ where: { userId: { in: createdUserIds } } });
        await prisma.mahasiswaDocument.deleteMany({
          where: { mahasiswa: { userId: { in: createdUserIds } } },
        });
        await prisma.mahasiswaProfile.deleteMany({ where: { userId: { in: createdUserIds } } });
        await prisma.publicParticipantProfile.deleteMany({
          where: { userId: { in: createdUserIds } },
        });
        await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
      }
      if (createdTaIds.length > 0) {
        await prisma.academicCalendarEvent.deleteMany({
          where: { tahunAkademikId: { in: createdTaIds } },
        });
        await prisma.tahunAkademik.deleteMany({ where: { id: { in: createdTaIds } } });
      }
    } finally {
      if (server) {
        server.closeAllConnections?.();
        await new Promise<void>((resolve, reject) =>
          server.close((err) => (err ? reject(err) : resolve()))
        );
      }
      await prisma.$disconnect();
    }
  });

  it('T4-01: Executes full PMB CBT flow (Period -> BankSoal & Exam -> Register & Sandbox Settle -> CBT Score Sync -> Pass -> Convert)', async () => {
    const periodRes = await fetch(`${baseUrl}/api/v1/pmb/periods`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        tahun_akademik_id: taId,
        nama_gelombang: `Gelombang CBT T4 ${runId}`,
        jalur: 'reguler',
        biaya_pendaftaran: 250000,
        biaya_daftar_ulang: 0,
        requires_cbt: true,
        open_at: new Date(Date.now() - 3600_000).toISOString(),
        close_at: new Date(Date.now() + 86400_000 * 14).toISOString(),
        is_active: true,
      }),
    });
    assert.equal(periodRes.status, 201);
    periodId = ((await periodRes.json()) as { data: { id: string } }).data.id;
    createdPeriodIds.push(periodId);

    // Admin list all PMB periods endpoint includes created period
    const managePeriods = await fetch(`${baseUrl}/api/v1/pmb/periods/manage`, {
      headers: { authorization: `Bearer ${adminToken}` },
    });
    assert.equal(managePeriods.status, 200);
    const periodsList = ((await managePeriods.json()) as { data: Array<{ id: string }> }).data;
    assert.equal(periodsList.some((p) => p.id === periodId), true);

    // Admin creates BankSoal & Exam (pmb_seleksi) for this period
    const soalRes = await fetch(`${baseUrl}/api/v1/exams/bank-soal`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        pmb_period_id: periodId,
        tipe: 'pg',
        pertanyaan: `Berapa 25% dari Rp 200.000 (${runId})?`,
        opsi_json: { A: 'Rp 50.000', B: 'Rp 40.000', C: 'Rp 25.000', D: 'Rp 100.000' },
        kunci_jawaban: 'A',
        bobot_poin: 100,
      }),
    });
    assert.equal(soalRes.status, 201);
    const soalId = ((await soalRes.json()) as { data: { id: string } }).data.id;

    const examRes = await fetch(`${baseUrl}/api/v1/exams`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        pmb_period_id: periodId,
        jenis: 'pmb_seleksi',
        judul: `Tes TPA PMB T4 ${runId}`,
        window_start: new Date(Date.now() - 3600_000).toISOString(),
        window_end: new Date(Date.now() + 86400_000).toISOString(),
        durasi_menit: 45,
        jumlah_soal: 1,
        passing_grade: 60,
      }),
    });
    assert.equal(examRes.status, 201);
    const cbtExamId = ((await examRes.json()) as { data: { id: string } }).data.id;

    // Applicant registers PMB -> pending_payment transaction created
    const regPmb = await fetch(`${baseUrl}/api/v1/pmb/register`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${applicantToken}`,
      },
      body: JSON.stringify({
        period_id: periodId,
        prodi_pilihan_1_id: prodiMnjId,
        nama_lengkap: `Calon Mahasiswa T4 ${runId}`,
        email: applicantEmail,
        no_hp: '081234567899',
        nik: applicantNik,
        asal_sekolah: 'SMAN 1 Padang',
        ktp_url: '/uploads/pmb/ktp-test.pdf',
      }),
    });
    assert.equal(regPmb.status, 201);
    const regPmbBody = (
      (await regPmb.json()) as {
        data: {
          applicant: { id: string; status: string };
          transaction: { id: string; orderId: string; status: string };
        };
      }
    ).data;
    applicantId = regPmbBody.applicant.id;
    pmbTxId = regPmbBody.transaction.id;
    assert.equal(regPmbBody.applicant.status, 'pending_payment');

    // Pay via sandbox settle -> auto verifies applicant
    const settleRes = await fetch(`${baseUrl}/api/v1/billing/transactions/${pmbTxId}/sandbox-settle`, {
      method: 'POST',
      headers: { authorization: `Bearer ${applicantToken}` },
    });
    assert.equal(settleRes.status, 200);

    // Admin schedules selection_test
    const schedRes = await fetch(`${baseUrl}/api/v1/pmb/applicants/${applicantId}/review`, {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status: 'selection_test', catatan_seleksi: 'Silakan ikuti CBT' }),
    });
    assert.equal(schedRes.status, 200);

    // Applicant sees open CBT exam in /pmb/applicants/me
    const myApps = await fetch(`${baseUrl}/api/v1/pmb/applicants/me`, {
      headers: { authorization: `Bearer ${applicantToken}` },
    });
    assert.equal(myApps.status, 200);
    const myAppsData = (
      (await myApps.json()) as {
        data: Array<{ id: string; status: string; period: { exams: Array<{ id: string }> } }>;
      }
    ).data;
    assert.equal(myAppsData[0]?.status, 'selection_test');
    assert.equal(myAppsData[0]?.period.exams[0]?.id, cbtExamId);

    // Applicant runs CBT exam end-to-end
    const startCbt = await fetch(`${baseUrl}/api/v1/exams/${cbtExamId}/start`, {
      method: 'POST',
      headers: { authorization: `Bearer ${applicantToken}` },
    });
    assert.equal(startCbt.status, 201);
    const attemptId = ((await startCbt.json()) as { data: { attempt: { id: string } } }).data
      .attempt.id;

    const ansCbt = await fetch(`${baseUrl}/api/v1/exams/attempts/${attemptId}/answer`, {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${applicantToken}`,
      },
      body: JSON.stringify({ soal_id: soalId, jawaban: 'A' }),
    });
    assert.equal(ansCbt.status, 200);

    const submitCbt = await fetch(`${baseUrl}/api/v1/exams/attempts/${attemptId}/submit`, {
      method: 'POST',
      headers: { authorization: `Bearer ${applicantToken}` },
    });
    assert.equal(submitCbt.status, 200);

    // Check cbtScore automatically synced onto PmbApplicant!
    const afterCbtApps = await fetch(`${baseUrl}/api/v1/pmb/applicants/me`, {
      headers: { authorization: `Bearer ${applicantToken}` },
    });
    const afterCbtData = (
      (await afterCbtApps.json()) as { data: Array<{ cbtScore: string | number | null }> }
    ).data;
    assert.equal(Number(afterCbtData[0]?.cbtScore), 100);

    // Admin passes & converts applicant to Mahasiswa
    const passRes = await fetch(`${baseUrl}/api/v1/pmb/applicants/${applicantId}/review`, {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status: 'passed', catatan_seleksi: 'Lulus CBT nilai 100' }),
    });
    assert.equal(passRes.status, 200);

    const convertRes = await fetch(`${baseUrl}/api/v1/pmb/applicants/${applicantId}/convert`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        nim: convertedNim,
        angkatan: 2026,
        prodi_id: prodiMnjId,
        password: 'Password123!',
      }),
    });
    assert.equal(convertRes.status, 201);
    convertedMhsProfileId = (
      (await convertRes.json()) as { data: { profile: { id: string } } }
    ).data.profile.id;
    assert.ok(convertedMhsProfileId);
  });

  it('T4-02: Supports Student document upload, Admin verification (revision_needed & verified), and status reset on re-upload', async () => {
    // Re-login as converted Mahasiswa to refresh JWT role ('mahasiswa')
    const mhsLogin = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier: convertedNim, password: 'Password123!' }),
    });
    assert.equal(mhsLogin.status, 200);
    const mhsToken = ((await mhsLogin.json()) as { data: { access_token: string } }).data
      .access_token;

    // Non-admin blocked from admin documents queue
    const forbiddenDocs = await fetch(`${baseUrl}/api/v1/student/profile/documents/manage`, {
      headers: { authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(forbiddenDocs.status, 403);

    // Mahasiswa uploads SURAT_KEABSAHAN
    const upDoc = await fetch(`${baseUrl}/api/v1/student/profile/documents`, {
      method: 'PUT',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${mhsToken}`,
      },
      body: JSON.stringify({
        jenis_dokumen: 'SURAT_KEABSAHAN',
        file_url: '/uploads/pmb/surat-keabsahan-1.pdf',
      }),
    });
    assert.equal(upDoc.status, 200);
    const docId = ((await upDoc.json()) as { data: { id: string; status: string } }).data.id;

    // Admin lists documents -> sees pending document
    const listDocs = await fetch(`${baseUrl}/api/v1/student/profile/documents/manage?status=pending`, {
      headers: { authorization: `Bearer ${adminToken}` },
    });
    assert.equal(listDocs.status, 200);
    const docsData = ((await listDocs.json()) as { data: Array<{ id: string }> }).data;
    assert.equal(docsData.some((d) => d.id === docId), true);

    // Revision without note -> 400
    const badRevision = await fetch(`${baseUrl}/api/v1/student/profile/documents/${docId}/review`, {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status: 'revision_needed' }),
    });
    assert.equal(badRevision.status, 400);

    // Valid revision_needed
    const okRevision = await fetch(`${baseUrl}/api/v1/student/profile/documents/${docId}/review`, {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        status: 'revision_needed',
        catatan: 'Materai kurang jelas, mohon unggah ulang',
      }),
    });
    assert.equal(okRevision.status, 200);
    const revBody = ((await okRevision.json()) as { data: { status: string; catatan: string } })
      .data;
    assert.equal(revBody.status, 'revision_needed');
    assert.equal(revBody.catatan, 'Materai kurang jelas, mohon unggah ulang');

    // Student re-uploads -> resets status back to pending & clears note
    const reUpload = await fetch(`${baseUrl}/api/v1/student/profile/documents`, {
      method: 'PUT',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${mhsToken}`,
      },
      body: JSON.stringify({
        jenis_dokumen: 'SURAT_KEABSAHAN',
        file_url: '/uploads/pmb/surat-keabsahan-2.pdf',
      }),
    });
    assert.equal(reUpload.status, 200);
    assert.equal(((await reUpload.json()) as { data: { status: string } }).data.status, 'pending');

    // Admin verifies document
    const okVerify = await fetch(`${baseUrl}/api/v1/student/profile/documents/${docId}/review`, {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status: 'verified', catatan: 'Dokumen lengkap dan sah' }),
    });
    assert.equal(okVerify.status, 200);
    const verBody = (
      (await okVerify.json()) as { data: { status: string; verifiedAt: string | null } }
    ).data;
    assert.equal(verBody.status, 'verified');
    assert.ok(verBody.verifiedAt);
  });

  it('T4-03: Admin creates, lists, and deletes Academic Calendar Events end-to-end', async () => {
    const createEv = await fetch(`${baseUrl}/api/v1/academic/calendar-events`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        tahun_akademik_id: taId,
        judul: `UAS Semester T4 ${runId}`,
        kategori: 'UJIAN',
        tanggal_mulai: '2026-12-20',
        tanggal_selesai: '2026-12-28',
        deskripsi: 'Pelaksanaan UAS CBT MySTIEPI',
        is_published: true,
      }),
    });
    assert.equal(createEv.status, 201);
    const eventId = ((await createEv.json()) as { data: { id: string } }).data.id;
    createdEventIds.push(eventId);

    const listEv = await fetch(
      `${baseUrl}/api/v1/academic/calendar-events?tahun_akademik_id=${taId}`,
      { headers: { authorization: `Bearer ${adminToken}` } }
    );
    assert.equal(listEv.status, 200);
    const eventsData = (
      (await listEv.json()) as { data: { events: Array<{ id: string; judul: string }> } }
    ).data.events;
    assert.equal(eventsData.some((e) => e.id === eventId), true);

    const delEv = await fetch(`${baseUrl}/api/v1/academic/calendar-events/${eventId}`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${adminToken}` },
    });
    assert.equal(delEv.status, 200);

    const listAfter = await fetch(
      `${baseUrl}/api/v1/academic/calendar-events?tahun_akademik_id=${taId}`,
      { headers: { authorization: `Bearer ${adminToken}` } }
    );
    const eventsAfter = (
      (await listAfter.json()) as { data: { events: Array<{ id: string }> } }
    ).data.events;
    assert.equal(eventsAfter.some((e) => e.id === eventId), false);
  });
});
