import 'dotenv/config';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';

process.env.MYSTIEPI_SSO_SHARED_SECRET =
  process.env.MYSTIEPI_SSO_SHARED_SECRET ?? 'stiepi-ent-sso-shared-secret-min-32-chars';

const { createApp } = await import('../src/app.js');
const { prisma } = await import('../src/config/prisma.js');
const { env } = await import('../src/config/env.js');

describe('MySTIEPI SSO Bridge', () => {
  const runId = crypto.randomUUID().slice(0, 8);
  let server: http.Server;
  let baseUrl = '';
  let userId = '';
  let accessToken = '';

  before(async () => {
    await prisma.$connect();
    server = http.createServer(createApp());
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address();
    assert.ok(addr && typeof addr !== 'string');
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const bcrypt = (await import('bcryptjs')).default;
    const passwordHash = await bcrypt.hash('Password123!', 10);
    const user = await prisma.user.create({
      data: {
        email: `sso.bridge.${runId}@qa.mystiepi.test`,
        passwordHash,
        namaLengkap: `SSO Bridge ${runId}`,
        primaryRole: 'mahasiswa',
        isActive: true,
      },
    });
    userId = user.id;

    const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        identifier: `sso.bridge.${runId}@qa.mystiepi.test`,
        password: 'Password123!',
      }),
    });
    assert.equal(loginRes.status, 200);
    accessToken = ((await loginRes.json()) as { data: { access_token: string } }).data.access_token;
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    if (userId) {
      await prisma.refreshToken.deleteMany({ where: { userId } });
      await prisma.user.deleteMany({ where: { id: userId } });
    }
    await prisma.$disconnect();
  });

  it('issues a single-use SSO code and rejects replay or invalid HMAC', async () => {
    const issueRes = await fetch(`${baseUrl}/api/v1/sso/issue-code`, {
      method: 'POST',
      headers: { authorization: `Bearer ${accessToken}` },
    });
    assert.equal(issueRes.status, 200);
    const issueJson = (await issueRes.json()) as { data: { code: string } };
    const code = issueJson.data.code;
    assert.ok(code.length >= 32);

    const secret = env.MYSTIEPI_SSO_SHARED_SECRET ?? env.EXTERNAL_SYNC_SECRET!;
    const ts = String(Math.floor(Date.now() / 1000));
    const rawBody = JSON.stringify({ code });
    const badSigRes = await fetch(`${baseUrl}/api/v1/sso/verify`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-service-timestamp': ts,
        'x-service-signature': 'invalid-signature',
      },
      body: rawBody,
    });
    assert.equal(badSigRes.status, 401);

    const sig = crypto.createHmac('sha256', secret).update(`${ts}.${rawBody}`).digest('hex');
    const verifyRes = await fetch(`${baseUrl}/api/v1/sso/verify`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-service-timestamp': ts,
        'x-service-signature': sig,
      },
      body: rawBody,
    });
    assert.equal(verifyRes.status, 200);
    const verifyJson = (await verifyRes.json()) as {
      data: { externalUserId: string; email: string };
    };
    assert.equal(verifyJson.data.externalUserId, userId);

    // Replay of the exact same code must fail (single-use)
    const replayRes = await fetch(`${baseUrl}/api/v1/sso/verify`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-service-timestamp': ts,
        'x-service-signature': sig,
      },
      body: rawBody,
    });
    assert.equal(replayRes.status, 401);
  });
});
