import 'dotenv/config';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import { ERROR_CODES } from '@mystiepi/shared';

const TEST_MIDTRANS_KEY = 'SB-Mid-server-QA5-TEST-KEY';
process.env.MIDTRANS_SERVER_KEY = TEST_MIDTRANS_KEY;

const { createApp } = await import('../src/app.js');
const { prisma } = await import('../src/config/prisma.js');

function signMidtrans(orderId: string, statusCode: string, grossAmount: string): string {
  return crypto
    .createHash('sha512')
    .update(`${orderId}${statusCode}${grossAmount}${TEST_MIDTRANS_KEY}`)
    .digest('hex');
}

describe('QA-Fase 5 - Live E2E Midtrans Webhook, Idempotency & Growth Partner 5%', () => {
  const runId = crypto.randomUUID().slice(0, 8);
  let server: http.Server;
  let baseUrl = '';
  let adminToken = '';
  let academyToken = '';

  const createdUserIds: string[] = [];
  const createdSkemaIds: string[] = [];
  const createdOrderIds: string[] = [];

  let referrerNim = `REF5-${runId}`;
  let referrerToken = '';
  let publicToken = '';
  let skemaPaidId = '';
  let activeOrderId = '';

  before(async () => {
    await prisma.$connect();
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

    const lAcad = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        identifier: 'academy@stiepi.ac.id',
        password: 'AdminStiepi2026!',
      }),
    });
    academyToken = ((await lAcad.json()) as { data: { access_token: string } }).data.access_token;

    // Create Referrer Mahasiswa
    const mRes = await fetch(`${baseUrl}/api/v1/users/mahasiswa`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        nama_lengkap: `Referrer QA5 ${runId}`,
        email: `ref.qa5.${runId}@qa.mystiepi.test`,
        password: 'Password123!',
        nim: referrerNim,
        prodi_id: mnj.id,
        angkatan: 2026,
      }),
    });
    const mJson = (await mRes.json()) as { data: { user: { id: string } } };
    createdUserIds.push(mJson.data.user.id);

    const lRef = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier: referrerNim, password: 'Password123!' }),
    });
    referrerToken = ((await lRef.json()) as { data: { access_token: string } }).data.access_token;

    // Register Public Buyer
    const pubRes = await fetch(`${baseUrl}/api/v1/auth/register-public`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        nama_lengkap: `Buyer QA5 ${runId}`,
        email: `buyer.qa5.${runId}@qa.mystiepi.test`,
        password: 'Password123!',
        instansi: 'Bank Nagari Padang',
      }),
    });
    const pubJson = (await pubRes.json()) as {
      data: { user: { id: string }; access_token: string };
    };
    createdUserIds.push(pubJson.data.user.id);
    publicToken = pubJson.data.access_token;

    // Create Paid Certification Scheme (Rp 500.000)
    const skemaRes = await fetch(`${baseUrl}/api/v1/certifications/skemas`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${academyToken}` },
      body: JSON.stringify({
        kode_skema: `PAID-${runId.toUpperCase()}`,
        nama_skema: 'Pelatihan & Sertifikasi Credit Analyst',
        academy_category: 'FINANCE_ACCOUNTING',
        certificate_type: 'COURSE_COMPLETION',
        issuer_name: 'STIEPI Professional Academy',
        biaya: 500000,
        durasi_menit: 60,
        passing_grade: 75,
        is_published: true,
      }),
    });
    assert.equal(skemaRes.status, 201);
    skemaPaidId = ((await skemaRes.json()) as { data: { id: string } }).data.id;
    createdSkemaIds.push(skemaPaidId);
  });

  after(async () => {
    if (createdSkemaIds.length > 0) {
      await prisma.sertifikasiEnrollment.deleteMany({ where: { skemaId: { in: createdSkemaIds } } });
      await prisma.skemaSertifikasi.deleteMany({ where: { id: { in: createdSkemaIds } } });
    }
    if (createdOrderIds.length > 0) {
      await prisma.transaction.deleteMany({ where: { orderId: { in: createdOrderIds } } });
    }
    if (createdUserIds.length > 0) {
      await prisma.activityLog.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.refreshToken.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.publicParticipantProfile.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.mahasiswaProfile.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
    if (server) {
      await new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
      );
    }
  });

  it('QA5-01: Blocks direct free enroll on paid scheme, creates checkout with 5% referral, and activates on valid Midtrans settlement', async () => {
    // Direct enroll on paid scheme must fail 400
    const directRes = await fetch(`${baseUrl}/api/v1/certifications/enroll`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${publicToken}` },
      body: JSON.stringify({ skema_id: skemaPaidId }),
    });
    assert.equal(directRes.status, 400);

    // Checkout via billing endpoint with referrer NIM
    const chkRes = await fetch(`${baseUrl}/api/v1/billing/checkout/certification`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${publicToken}` },
      body: JSON.stringify({ skema_id: skemaPaidId, referral_code: referrerNim }),
    });
    assert.equal(chkRes.status, 201);
    const chkJson = (await chkRes.json()) as {
      data: {
        transaction: { orderId: string; commissionAmount: string; commissionStatus: string };
        enrollment: { status: string };
      };
    };
    activeOrderId = chkJson.data.transaction.orderId;
    createdOrderIds.push(activeOrderId);
    assert.equal(chkJson.data.enrollment.status, 'pending_payment');
    assert.equal(Number(chkJson.data.transaction.commissionAmount), 25000);
    assert.equal(chkJson.data.transaction.commissionStatus, 'PENDING_SETTLEMENT');

    // Spoofed Midtrans webhook signature -> 401
    const badHook = await fetch(`${baseUrl}/api/v1/billing/webhooks/midtrans`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        order_id: activeOrderId,
        status_code: '200',
        gross_amount: '500000.00',
        signature_key: 'invalid-signature-key-123456',
        transaction_status: 'settlement',
      }),
    });
    assert.equal(badHook.status, 401);
    assert.equal(((await badHook.json()) as { error_code: string }).error_code, ERROR_CODES.UNAUTHORIZED);

    // Valid Midtrans settlement webhook -> 200, activates enrollment & makes commission ELIGIBLE
    const validSig = signMidtrans(activeOrderId, '200', '500000.00');
    const okHook = await fetch(`${baseUrl}/api/v1/billing/webhooks/midtrans`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        order_id: activeOrderId,
        status_code: '200',
        gross_amount: '500000.00',
        signature_key: validSig,
        transaction_status: 'settlement',
        payment_type: 'qris',
      }),
    });
    assert.equal(okHook.status, 200);
    const okJson = (await okHook.json()) as {
      data: { idempotent: boolean; transaction: { status: string; commissionStatus: string } };
    };
    assert.equal(okJson.data.idempotent, false);
    assert.equal(okJson.data.transaction.status, 'settlement');
    assert.equal(okJson.data.transaction.commissionStatus, 'ELIGIBLE');

    // Verify enrollment became active in DB
    const enr = await prisma.sertifikasiEnrollment.findFirst({
      where: { skemaId: skemaPaidId },
    });
    assert.equal(enr?.status, 'active');

    // Referrer sees ELIGIBLE 25,000 commission
    const commRes = await fetch(`${baseUrl}/api/v1/billing/growth-partner/commissions/me`, {
      headers: { authorization: `Bearer ${referrerToken}` },
    });
    assert.equal(commRes.status, 200);
    const commJson = (await commRes.json()) as {
      data: Array<{ orderId: string; commissionAmount: string; commissionStatus: string }>;
    };
    assert.equal(commJson.data[0].orderId, activeOrderId);
    assert.equal(Number(commJson.data[0].commissionAmount), 25000);
    assert.equal(commJson.data[0].commissionStatus, 'ELIGIBLE');
  });

  it('QA5-02: Duplicate Midtrans settlement webhook is idempotent (idempotent: true)', async () => {
    const validSig = signMidtrans(activeOrderId, '200', '500000.00');
    const dupHook = await fetch(`${baseUrl}/api/v1/billing/webhooks/midtrans`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        order_id: activeOrderId,
        status_code: '200',
        gross_amount: '500000.00',
        signature_key: validSig,
        transaction_status: 'settlement',
        payment_type: 'qris',
      }),
    });
    assert.equal(dupHook.status, 200);
    const dupJson = (await dupHook.json()) as { data: { idempotent: boolean } };
    assert.equal(dupJson.data.idempotent, true);
  });

  it('QA5-03: Refund webhook cancels Growth Partner commission (CANCELLED_REFUND)', async () => {
    const refundSig = signMidtrans(activeOrderId, '200', '500000.00');
    const refHook = await fetch(`${baseUrl}/api/v1/billing/webhooks/midtrans`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        order_id: activeOrderId,
        status_code: '200',
        gross_amount: '500000.00',
        signature_key: refundSig,
        transaction_status: 'refund',
      }),
    });
    assert.equal(refHook.status, 200);
    const refJson = (await refHook.json()) as {
      data: { transaction: { status: string; commissionStatus: string } };
    };
    assert.equal(refJson.data.transaction.status, 'refund');
    assert.equal(refJson.data.transaction.commissionStatus, 'CANCELLED_REFUND');
  });
});
