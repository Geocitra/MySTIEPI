import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import {
  CreateCertificationCheckoutSchema,
  ERROR_CODES,
  MidtransWebhookSchema,
} from '@mystiepi/shared';
import { createApp } from '../src/app.js';
import {
  calculateGrowthPartnerCommission,
  mapMidtransStatus,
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
