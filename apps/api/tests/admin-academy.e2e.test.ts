import 'dotenv/config';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import bcrypt from 'bcryptjs';

const TEST_MIDTRANS_KEY = 'SB-Mid-server-AC-TEST-KEY';
process.env.MIDTRANS_SERVER_KEY = TEST_MIDTRANS_KEY;

const { createApp } = await import('../src/app.js');
const { prisma } = await import('../src/config/prisma.js');

function signMidtrans(orderId: string, statusCode: string, grossAmount: string): string {
  return crypto
    .createHash('sha512')
    .update(`${orderId}${statusCode}${grossAmount}${TEST_MIDTRANS_KEY}`)
    .digest('hex');
}

describe('Admin Academy - Skema, Asesor, Training Billing, Bank Soal, Sertifikat & Komisi E2E', () => {
  const runId = crypto.randomUUID().slice(0, 8);
  let server: http.Server;
  let baseUrl = '';
  let academyToken = '';
  let asesor1Token = '';
  let asesor2Token = '';
  let pesertaToken = '';
  let mhsNim = '';

  let academyUserId = '';
  let asesor1UserId = '';
  let asesor2UserId = '';
  let pesertaUserId = '';
  let skemaId = '';
  let enrollmentId = '';
  let certId = '';
  let soalId = '';
  let txId = '';
  let orderId = '';

  before(async () => {
    await prisma.$connect();
    server = http.createServer(createApp());
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address();
    assert.ok(addr && typeof addr !== 'string');
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const passwordHash = await bcrypt.hash('TestPass123!', 10);
    const adm = await prisma.user.create({
      data: {
        email: `admin.ac.${runId}@stiepi.ac.id`,
        passwordHash,
        namaLengkap: `Admin Academy ${runId}`,
        primaryRole: 'admin_academy',
        isActive: true,
      },
    });
    academyUserId = adm.id;

    const lAdm = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier: adm.email, password: 'TestPass123!' }),
    });
    const admBody = (await lAdm.json()) as { data: { access_token: string } };
    academyToken = admBody.data.access_token;

    // Cari NIM mahasiswa aktif untuk referral Growth Partner
    const mhs = await prisma.mahasiswaProfile.findFirst({
      where: { statusAkademik: 'aktif' },
      select: { nim: true },
    });
    assert.ok(mhs);
    mhsNim = mhs.nim;

    // Buat peserta umum
    const peserta = await prisma.user.create({
      data: {
        email: `peserta.ac.${runId}@example.com`,
        passwordHash,
        namaLengkap: `Peserta Academy ${runId}`,
        primaryRole: 'peserta_umum',
        isActive: true,
      },
    });
    pesertaUserId = peserta.id;

    const lPes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier: peserta.email, password: 'TestPass123!' }),
    });
    pesertaToken = ((await lPes.json()) as { data: { access_token: string } }).data.access_token;
  });

  after(async () => {
    if (certId) await prisma.certificate.deleteMany({ where: { id: certId } });
    if (enrollmentId) {
      await prisma.trainingAttendance.deleteMany({ where: { enrollmentId } });
      await prisma.sertifikasiEnrollment.deleteMany({ where: { id: enrollmentId } });
    }
    if (txId) await prisma.transaction.deleteMany({ where: { id: txId } });
    if (soalId) await prisma.bankSoal.deleteMany({ where: { id: soalId } });
    if (skemaId) {
      await prisma.skemaAssessor.deleteMany({ where: { skemaId } });
      await prisma.skemaSertifikasi.deleteMany({ where: { id: skemaId } });
    }
    const uids = [academyUserId, asesor1UserId, asesor2UserId, pesertaUserId].filter(Boolean);
    if (uids.length > 0) {
      await prisma.activityLog.deleteMany({ where: { userId: { in: uids } } });
      await prisma.refreshToken.deleteMany({ where: { userId: { in: uids } } });
      await prisma.user.deleteMany({ where: { id: { in: uids } } });
    }
    await prisma.$disconnect();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('creates instruktur_asesor accounts and updates skema', async () => {
    const r1 = await fetch(`${baseUrl}/api/v1/users/instruktur-asesor`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${academyToken}` },
      body: JSON.stringify({
        nama_lengkap: `Asesor Satu ${runId}`,
        email: `asesor1.${runId}@stiepi.ac.id`,
        password: 'Password123!',
      }),
    });
    assert.equal(r1.status, 201);
    asesor1UserId = ((await r1.json()) as { data: { id: string } }).data.id;

    const r2 = await fetch(`${baseUrl}/api/v1/users/instruktur-asesor`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${academyToken}` },
      body: JSON.stringify({
        nama_lengkap: `Asesor Dua ${runId}`,
        email: `asesor2.${runId}@stiepi.ac.id`,
        password: 'Password123!',
      }),
    });
    assert.equal(r2.status, 201);
    asesor2UserId = ((await r2.json()) as { data: { id: string } }).data.id;

    const l1 = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier: `asesor1.${runId}@stiepi.ac.id`, password: 'Password123!' }),
    });
    asesor1Token = ((await l1.json()) as { data: { access_token: string } }).data.access_token;

    const l2 = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier: `asesor2.${runId}@stiepi.ac.id`, password: 'Password123!' }),
    });
    asesor2Token = ((await l2.json()) as { data: { access_token: string } }).data.access_token;

    const cSk = await fetch(`${baseUrl}/api/v1/certifications/skemas`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${academyToken}` },
      body: JSON.stringify({
        kode_skema: `AC-${runId.toUpperCase()}`,
        nama_skema: `Pelatihan Pajak Terapan ${runId}`,
        academy_category: 'FINANCE_ACCOUNTING',
        certificate_type: 'COURSE_COMPLETION',
        program_kind: 'PELATIHAN',
        delivery_mode: 'ONLINE',
        target_audience: 'ALL',
        issuer_name: 'STIEPI Academy',
        biaya: 100000,
        durasi_menit: 90,
        is_published: true,
      }),
    });
    assert.equal(cSk.status, 201);
    skemaId = ((await cSk.json()) as { data: { id: string } }).data.id;

    const uSk = await fetch(`${baseUrl}/api/v1/certifications/skemas/${skemaId}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${academyToken}` },
      body: JSON.stringify({
        nama_skema: `Pelatihan Pajak Terapan Rev ${runId}`,
        biaya: 150000,
        passing_grade: 80,
      }),
    });
    assert.equal(uSk.status, 200);

    const aRes = await fetch(`${baseUrl}/api/v1/certifications/skemas/${skemaId}/assessors`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${academyToken}` },
      body: JSON.stringify({ user_id: asesor1UserId, assignment_role: 'INSTRUKTUR' }),
    });
    assert.equal(aRes.status, 201);
  });

  it('auto-creates TrainingAttendance on Midtrans settlement & enforces assessor ownership', async () => {
    const ck = await fetch(`${baseUrl}/api/v1/billing/checkout/certification`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${pesertaToken}` },
      body: JSON.stringify({ skema_id: skemaId, referral_code: mhsNim }),
    });
    assert.equal(ck.status, 201);
    const ckBody = (await ck.json()) as {
      data: {
        transaction: { id: string; orderId: string; amount: string };
        enrollment: { id: string };
      };
    };
    txId = ckBody.data.transaction.id;
    orderId = ckBody.data.transaction.orderId;
    enrollmentId = ckBody.data.enrollment.id;

    const wh = await fetch(`${baseUrl}/api/v1/billing/webhooks/midtrans`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        order_id: orderId,
        status_code: '200',
        gross_amount: '150000.00',
        signature_key: signMidtrans(orderId, '200', '150000.00'),
        transaction_status: 'settlement',
        payment_type: 'qris',
      }),
    });
    assert.equal(wh.status, 200);

    const attRow = await prisma.trainingAttendance.findUnique({ where: { enrollmentId } });
    assert.ok(attRow);
    assert.equal(attRow.status, 'registered');

    // Unassigned asesor2 ditolak (403)
    const denyRes = await fetch(
      `${baseUrl}/api/v1/certifications/enrollments/${enrollmentId}/attendance`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${asesor2Token}` },
        body: JSON.stringify({ status: 'completed', issue_training_certificate: true }),
      }
    );
    assert.equal(denyRes.status, 403);

    // Assigned asesor1 berhasil (200) dan menerbitkan sertifikat
    const okRes = await fetch(
      `${baseUrl}/api/v1/certifications/enrollments/${enrollmentId}/attendance`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${asesor1Token}` },
        body: JSON.stringify({ status: 'completed', issue_training_certificate: true }),
      }
    );
    assert.equal(okRes.status, 200);
    const okBody = (await okRes.json()) as { data: { certificate: { id: string } | null } };
    assert.ok(okBody.data.certificate);
    certId = okBody.data.certificate.id;
  });

  it('manages bank soal, certificates, overview, and Growth Partner commission payout', async () => {
    const cSoal = await fetch(`${baseUrl}/api/v1/exams/bank-soal`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${academyToken}` },
      body: JSON.stringify({
        skema_id: skemaId,
        tipe: 'pg',
        pertanyaan: 'Tarif PPN umum di Indonesia adalah?',
        opsi_json: { A: '10%', B: '11%', C: '12%', D: '15%' },
        kunci_jawaban: 'B',
        bobot_poin: 10,
      }),
    });
    assert.equal(cSoal.status, 201);
    soalId = ((await cSoal.json()) as { data: { id: string } }).data.id;

    const lSoal = await fetch(`${baseUrl}/api/v1/exams/bank-soal?skema_id=${skemaId}`, {
      headers: { authorization: `Bearer ${academyToken}` },
    });
    assert.equal(lSoal.status, 200);
    const lSoalBody = (await lSoal.json()) as { data: Array<{ id: string }> };
    assert.ok(lSoalBody.data.some((s) => s.id === soalId));

    const dSoal = await fetch(`${baseUrl}/api/v1/exams/bank-soal/${soalId}`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${academyToken}` },
    });
    assert.equal(dSoal.status, 200);
    soalId = '';

    const certsRes = await fetch(
      `${baseUrl}/api/v1/certifications/manage/certificates?skema_id=${skemaId}`,
      { headers: { authorization: `Bearer ${academyToken}` } }
    );
    assert.equal(certsRes.status, 200);
    const certsBody = (await certsRes.json()) as { data: Array<{ id: string }> };
    assert.ok(certsBody.data.some((c) => c.id === certId));

    const revRes = await fetch(`${baseUrl}/api/v1/certifications/${certId}/revoke`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${academyToken}` },
      body: JSON.stringify({ reason: 'Uji coba revoke dari manajemen sertifikat' }),
    });
    assert.equal(revRes.status, 200);

    const txRes = await fetch(`${baseUrl}/api/v1/billing/admin/transactions?status=settlement`, {
      headers: { authorization: `Bearer ${academyToken}` },
    });
    assert.equal(txRes.status, 200);
    const txBody = (await txRes.json()) as { data: Array<{ id: string; commissionStatus: string }> };
    const foundTx = txBody.data.find((t) => t.id === txId);
    assert.ok(foundTx);
    assert.equal(foundTx.commissionStatus, 'ELIGIBLE');

    const payRes = await fetch(`${baseUrl}/api/v1/billing/admin/commissions/${txId}/pay`, {
      method: 'PATCH',
      headers: { authorization: `Bearer ${academyToken}` },
    });
    assert.equal(payRes.status, 200);

    const ovRes = await fetch(`${baseUrl}/api/v1/certifications/manage/overview`, {
      headers: { authorization: `Bearer ${academyToken}` },
    });
    assert.equal(ovRes.status, 200);
  });
});
