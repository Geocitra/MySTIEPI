import { describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import {
  CreateCertificationCheckoutSchema,
  ERROR_CODES,
  MidtransWebhookSchema,
  ReviewMahasiswaDocumentSchema,
} from '@mystiepi/shared';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import {
  calculateGrowthPartnerCommission,
  mapMidtransStatus,
  requestMidtransSnapToken,
  verifyMidtransSignature,
} from '../src/modules/billing/billing.service.js';

describe('Fase 5 - Billing & Growth Partner Contracts', () => {
  it('validates CreateCertificationCheckoutSchema and MidtransWebhookSchema', () => {
    const ok = CreateCertificationCheckoutSchema.safeParse({
      skema_id: '550e8400-e29b-41d4-a716-446655440000',
      referral_code: '202601001',
    });
    assert.equal(ok.success, true);

    const badWebhook = MidtransWebhookSchema.safeParse({ order_id: 'x' });
    assert.equal(badWebhook.success, false);
  });
});

describe('Fase 5 - Midtrans Signature, Status & 5% Commission Logic', () => {
  it('verifies valid SHA-512 Midtrans signature and rejects tampered payload', () => {
    const serverKey = 'SB-Mid-server-TESTKEY123';
    const orderId = 'STIEPI-1001';
    const statusCode = '200';
    const grossAmount = '500000.00';

    const sig = crypto
      .createHash('sha512')
      .update(`${orderId}${statusCode}${grossAmount}${serverKey}`)
      .digest('hex');

    assert.equal(
      verifyMidtransSignature({
        orderId,
        statusCode,
        grossAmount,
        serverKey,
        signatureKey: sig,
      }),
      true
    );

    // Tampered grossAmount must fail
    assert.equal(
      verifyMidtransSignature({
        orderId,
        statusCode,
        grossAmount: '1000.00',
        serverKey,
        signatureKey: sig,
      }),
      false
    );
  });

  it('maps Midtrans transaction_status and fraud_status accurately', () => {
    assert.equal(mapMidtransStatus('capture', 'accept'), 'settlement');
    assert.equal(mapMidtransStatus('capture', 'challenge'), 'pending');
    assert.equal(mapMidtransStatus('settlement'), 'settlement');
    assert.equal(mapMidtransStatus('expire'), 'expire');
    assert.equal(mapMidtransStatus('refund'), 'refund');
  });

  it('calculates 5% Growth Partner commission only for valid referrer and positive amount', () => {
    assert.equal(calculateGrowthPartnerCommission(1_000_000, true, 5), 50_000);
    assert.equal(calculateGrowthPartnerCommission(1_000_000, false, 5), 0);
    assert.equal(calculateGrowthPartnerCommission(0, true, 5), 0);
  });
});

describe('Fase 5 - Billing Routes Protection', () => {
  it('protects checkout/commissions with 401 and validates webhook body', async () => {
    const app = createApp();
    const server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));

    try {
      const addr = server.address();
      assert.ok(addr && typeof addr !== 'string');
      const base = `http://127.0.0.1:${addr.port}`;

      const checkoutRes = await fetch(`${base}/api/v1/billing/checkout/certification`, {
        method: 'POST',
      });
      assert.equal(checkoutRes.status, 401);

      const commRes = await fetch(`${base}/api/v1/billing/growth-partner/commissions/me`);
      assert.equal(commRes.status, 401);

      const docsManageRes = await fetch(`${base}/api/v1/student/profile/documents/manage`);
      assert.equal(docsManageRes.status, 401);

      const docReviewRes = await fetch(
        `${base}/api/v1/student/profile/documents/550e8400-e29b-41d4-a716-446655440000/review`,
        { method: 'PATCH' }
      );
      assert.equal(docReviewRes.status, 401);

      const periodsManageRes = await fetch(`${base}/api/v1/pmb/periods/manage`);
      assert.equal(periodsManageRes.status, 401);

      const badWebhookRes = await fetch(`${base}/api/v1/billing/webhooks/midtrans`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ order_id: 'x' }),
      });
      assert.equal(badWebhookRes.status, 400);
      const body = (await badWebhookRes.json()) as { error_code: string };
      assert.equal(body.error_code, ERROR_CODES.VALIDATION_ERROR);
    } finally {
      await new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
      );
    }
  });
});

describe('Tahap 4 - Document Review Schema & Midtrans Snap Integration', () => {
  it('validates ReviewMahasiswaDocumentSchema requiring catatan when revision_needed', () => {
    assert.equal(ReviewMahasiswaDocumentSchema.safeParse({ status: 'revision_needed' }).success, false);
    assert.equal(
      ReviewMahasiswaDocumentSchema.safeParse({
        status: 'revision_needed',
        catatan: 'Scan Ijazah buram, mohon unggah ulang',
      }).success,
      true
    );
    assert.equal(ReviewMahasiswaDocumentSchema.safeParse({ status: 'verified' }).success, true);
  });

  it('requests Midtrans Snap token when server key is present', async () => {
    const prevKey = env.MIDTRANS_SERVER_KEY;
    (env as { MIDTRANS_SERVER_KEY?: string }).MIDTRANS_SERVER_KEY = 'SB-Mid-server-T4-TEST';
    const fetchMock = mock.method(globalThis, 'fetch', async () => {
      return new Response(
        JSON.stringify({
          token: 'snap-tok-t4',
          redirect_url: 'https://app.sandbox.midtrans.com/snap/v2/vtweb/snap-tok-t4',
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } }
      );
    });

    try {
      const snap = await requestMidtransSnapToken({
        orderId: 'PMB-TX-T4-1',
        grossAmount: 250000,
        itemName: 'Pendaftaran PMB Gelombang 1',
        customerName: 'Calon Mhs',
        customerEmail: 'calon@example.com',
      });
      assert.deepEqual(snap, {
        snap_token: 'snap-tok-t4',
        redirect_url: 'https://app.sandbox.midtrans.com/snap/v2/vtweb/snap-tok-t4',
      });
      assert.equal(fetchMock.mock.callCount(), 1);
    } finally {
      fetchMock.mock.restore();
      (env as { MIDTRANS_SERVER_KEY?: string }).MIDTRANS_SERVER_KEY = prevKey;
    }
  });
});
