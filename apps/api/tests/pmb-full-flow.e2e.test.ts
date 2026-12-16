import 'dotenv/config';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import bcrypt from 'bcryptjs';

const TEST_MIDTRANS_KEY = 'SB-Mid-server-PMB-FULL-KEY';
process.env.MIDTRANS_SERVER_KEY = TEST_MIDTRANS_KEY;

const { createApp } = await import('../src/app.js');
const { prisma } = await import('../src/config/prisma.js');

function signMidtrans(orderId: string, statusCode: string, grossAmount: string): string {
  return crypto
    .createHash('sha512')
    .update(`${orderId}${statusCode}${grossAmount}${TEST_MIDTRANS_KEY}`)
    .digest('hex');
}

describe('PMB Full Flow - Anti-Takeover, Anti-Spam NIK, Revisi Berkas, CBT & Daftar Ulang E2E', () => {
  const runId = crypto.randomUUID().slice(0, 8);
  let server: http.Server;
  let baseUrl = '';
  let adminToken = '';
  let pesertaToken = '';

  let adminUserId = '';
  let pesertaUserId = '';
  let pesertaEmail = '';
  let taId = '';
  let prodiId = '';
  let periodId = '';
  let applicantId = '';
  let soalId = '';
  let examId = '';
  let attemptId = '';
  const txIds: string[] = [];

  before(async () => {
    await prisma.$connect();
    server = http.createServer(createApp());
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address();
    assert.ok(addr && typeof addr !== 'string');
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const [ta, prodi] = await Promise.all([
      prisma.tahunAkademik.findFirst(),
      prisma.programStudi.findFirst({ where: { isActive: true } }),
    ]);
    assert.ok(ta && prodi);
    taId = ta.id;
    prodiId = prodi.id;

    const passwordHash = await bcrypt.hash('TestPass123!', 10);
    pesertaEmail = `pmb.full.${runId}@example.com`;
    const [adm, pu] = await Promise.all([
      prisma.user.create({
        data: {
          email: `adm.pmb.${runId}@stiepi.ac.id`,
          passwordHash,
          namaLengkap: `Admin PMB ${runId}`,
          primaryRole: 'admin_kemahasiswaan',
          isActive: true,
        },
      }),
      prisma.user.create({
        data: {
          email: pesertaEmail,
          passwordHash,
          namaLengkap: `Calon Mhs ${runId}`,
          primaryRole: 'peserta_umum',
          isActive: true,
        },
      }),
    ]);
    adminUserId = adm.id;
    pesertaUserId = pu.id;

    const login = async (email: string) => {
      const r = await fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ identifier: email, password: 'TestPass123!' }),
      });
      assert.equal(r.status, 200);
      return ((await r.json()) as { data: { access_token: string } }).data.access_token;
    };

    [adminToken, pesertaToken] = await Promise.all([login(adm.email), login(pu.email)]);

    const pRes = await fetch(`${baseUrl}/api/v1/pmb/periods`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        tahun_akademik_id: taId,
        nama_gelombang: `Gelombang CBT ${runId}`,
        jalur: 'reguler',
        biaya_pendaftaran: 150000,
        biaya_daftar_ulang: 500000,
        requires_cbt: true,
        open_at: new Date(Date.now() - 86400000).toISOString(),
        close_at: new Date(Date.now() + 86400000).toISOString(),
        is_active: true,
      }),
    });
    assert.equal(pRes.status, 201);
    periodId = ((await pRes.json()) as { data: { id: string } }).data.id;
  });

  after(async () => {
    if (attemptId) await prisma.examAttempt.deleteMany({ where: { id: attemptId } });
    if (examId) await prisma.exam.deleteMany({ where: { id: examId } });
    if (soalId) await prisma.bankSoal.deleteMany({ where: { id: soalId } });
    if (applicantId) await prisma.pmbApplicant.deleteMany({ where: { id: applicantId } });
    if (txIds.length > 0) await prisma.transaction.deleteMany({ where: { id: { in: txIds } } });
    if (periodId) await prisma.pmbPeriod.deleteMany({ where: { id: periodId } });
    if (pesertaUserId) {
      await prisma.mahasiswaProfile.deleteMany({ where: { userId: pesertaUserId } });
    }
    const uids = [adminUserId, pesertaUserId].filter(Boolean);
    if (uids.length > 0) {
      await prisma.activityLog.deleteMany({ where: { userId: { in: uids } } });
      await prisma.refreshToken.deleteMany({ where: { userId: { in: uids } } });
      await prisma.user.deleteMany({ where: { id: { in: uids } } });
    }
    await prisma.$disconnect();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('blocks unauthenticated account takeover & duplicate NIK, and completes full UT + CBT + Daftar Ulang flow', async () => {
    const nik = `13710101${Math.floor(10000000 + Math.random() * 89999999)}`.slice(0, 16);

    // 1. Authenticated user lain mencoba daftar memakai email peserta lain ditolak 409
    const takeoverRes = await fetch(`${baseUrl}/api/v1/pmb/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        period_id: periodId,
        prodi_pilihan_1_id: prodiId,
        nama_lengkap: 'Penyerang',
        email: pesertaEmail,
        no_hp: '081234567890',
        nik,
        asal_sekolah: 'SMAN 1',
      }),
    });
    assert.equal(takeoverRes.status, 409);

    // 2. Authenticated register berhasil
    const regRes = await fetch(`${baseUrl}/api/v1/pmb/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${pesertaToken}` },
      body: JSON.stringify({
        period_id: periodId,
        prodi_pilihan_1_id: prodiId,
        nama_lengkap: `Calon Mhs ${runId}`,
        email: pesertaEmail,
        no_hp: '081234567890',
        nik,
        asal_sekolah: 'SMAN 1 Padang',
        is_rpl: true,
        asal_perguruan_tinggi: 'Politeknik Padang',
        ktp_url: '/api/v1/storage/files/pmb/ktp.pdf',
      }),
    });
    assert.equal(regRes.status, 201);
    const regBody = (await regRes.json()) as {
      data: { applicant: { id: string }; transaction: { id: string; orderId: string } };
    };
    applicantId = regBody.data.applicant.id;
    txIds.push(regBody.data.transaction.id);

    // 3. Duplicate NIK di gelombang sama ditolak 409
    const dupNik = await fetch(`${baseUrl}/api/v1/pmb/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        period_id: periodId,
        prodi_pilihan_1_id: prodiId,
        nama_lengkap: 'Spam NIK',
        email: `spam.${runId}@example.com`,
        no_hp: '081234567891',
        nik,
        asal_sekolah: 'SMAN 2',
      }),
    });
    assert.equal(dupNik.status, 409);

    // 4. Midtrans settlement tagihan 1 -> verified
    const wh1 = await fetch(`${baseUrl}/api/v1/billing/webhooks/midtrans`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        order_id: regBody.data.transaction.orderId,
        status_code: '200',
        gross_amount: '150000.00',
        signature_key: signMidtrans(regBody.data.transaction.orderId, '200', '150000.00'),
        transaction_status: 'settlement',
      }),
    });
    assert.equal(wh1.status, 200);

    // 5. Admin minta revisi berkas -> peserta update berkas -> kembali verified
    const revRes = await fetch(`${baseUrl}/api/v1/pmb/applicants/${applicantId}/review`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'revision_needed', catatan_seleksi: 'Scan ijazah buram' }),
    });
    assert.equal(revRes.status, 200);

    const updDoc = await fetch(`${baseUrl}/api/v1/pmb/applicants/${applicantId}/documents`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${pesertaToken}` },
      body: JSON.stringify({ ijazah_url: '/api/v1/storage/files/pmb/ijazah-jelas.pdf' }),
    });
    assert.equal(updDoc.status, 200);

    // 6. Admin jadwalkan CBT & buat soal CBT PMB
    const selRes = await fetch(`${baseUrl}/api/v1/pmb/applicants/${applicantId}/review`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'selection_test' }),
    });
    assert.equal(selRes.status, 200);

    const cSoal = await fetch(`${baseUrl}/api/v1/exams/bank-soal`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        pmb_period_id: periodId,
        tipe: 'pg',
        pertanyaan: '2 + 2 = ?',
        opsi_json: { A: '3', B: '4', C: '5', D: '6' },
        kunci_jawaban: 'B',
        bobot_poin: 10,
      }),
    });
    assert.equal(cSoal.status, 201);
    soalId = ((await cSoal.json()) as { data: { id: string } }).data.id;

    const cEx = await fetch(`${baseUrl}/api/v1/exams`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        pmb_period_id: periodId,
        jenis: 'pmb_seleksi',
        judul: `TPA PMB ${runId}`,
        window_start: new Date(Date.now() - 60000).toISOString(),
        window_end: new Date(Date.now() + 3600000).toISOString(),
        durasi_menit: 45,
        jumlah_soal: 1,
        passing_grade: 70,
      }),
    });
    assert.equal(cEx.status, 201);
    examId = ((await cEx.json()) as { data: { id: string } }).data.id;

    const st = await fetch(`${baseUrl}/api/v1/exams/${examId}/start`, {
      method: 'POST',
      headers: { authorization: `Bearer ${pesertaToken}` },
    });
    assert.equal(st.status, 201);
    attemptId = ((await st.json()) as { data: { attempt: { id: string } } }).data.attempt.id;

    await fetch(`${baseUrl}/api/v1/exams/attempts/${attemptId}/answer`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${pesertaToken}` },
      body: JSON.stringify({ soal_id: soalId, jawaban: 'B' }),
    });
    const sub = await fetch(`${baseUrl}/api/v1/exams/attempts/${attemptId}/submit`, {
      method: 'POST',
      headers: { authorization: `Bearer ${pesertaToken}` },
    });
    assert.equal(sub.status, 200);

    const afterCbt = await prisma.pmbApplicant.findUnique({ where: { id: applicantId } });
    assert.equal(Number(afterCbt?.cbtScore), 100);

    // 7. Admin luluskan -> konversi sebelum daftar ulang ditolak -> bayar daftar ulang -> konversi sukses
    const passRes = await fetch(`${baseUrl}/api/v1/pmb/applicants/${applicantId}/review`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'passed' }),
    });
    assert.equal(passRes.status, 200);

    const blockedConv = await fetch(`${baseUrl}/api/v1/pmb/applicants/${applicantId}/convert`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ nim: `PMB${runId}`.toUpperCase(), angkatan: 2026, password: 'Password123!' }),
    });
    assert.equal(blockedConv.status, 409);

    const reReg = await fetch(
      `${baseUrl}/api/v1/pmb/applicants/${applicantId}/re-register/checkout`,
      {
        method: 'POST',
        headers: { authorization: `Bearer ${pesertaToken}` },
      }
    );
    assert.equal(reReg.status, 201);
    const reRegBody = (await reReg.json()) as {
      data: { transaction: { id: string; orderId: string } };
    };
    txIds.push(reRegBody.data.transaction.id);

    const wh2 = await fetch(`${baseUrl}/api/v1/billing/webhooks/midtrans`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        order_id: reRegBody.data.transaction.orderId,
        status_code: '200',
        gross_amount: '500000.00',
        signature_key: signMidtrans(reRegBody.data.transaction.orderId, '200', '500000.00'),
        transaction_status: 'settlement',
      }),
    });
    assert.equal(wh2.status, 200);

    const okConv = await fetch(`${baseUrl}/api/v1/pmb/applicants/${applicantId}/convert`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ nim: `PMB${runId}`.toUpperCase(), angkatan: 2026, password: 'Password123!' }),
    });
    assert.equal(okConv.status, 201);
  });
});
