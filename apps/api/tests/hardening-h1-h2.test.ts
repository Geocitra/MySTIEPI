import 'dotenv/config';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import bcrypt from 'bcryptjs';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';

describe('Joint Hardening H1 & H2 — RBAC, Concurrency & Billing Parity', () => {
  const runId = crypto.randomUUID().slice(0, 8);
  let server: http.Server;
  let baseUrl = '';

  const createdUserIds: string[] = [];
  let createdExamId = '';
  let createdAttemptId = '';
  let createdPmbTxId = '';

  let superAdminToken = '';
  let kemahasiswaanToken = '';
  let asesorToken = '';
  let superAdminId = '';
  let studentRefreshToken = '';

  before(async () => {
    await prisma.$connect();
    server = http.createServer(createApp());
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address();
    assert.ok(addr && typeof addr !== 'string');
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const passwordHash = await bcrypt.hash('PassHardening123!', 10);

    const [sa, kemah, asesor, mhs] = await Promise.all([
      prisma.user.create({
        data: {
          email: `h1.sa.${runId}@qa.mystiepi.test`,
          passwordHash,
          namaLengkap: `Super Admin ${runId}`,
          primaryRole: 'super_admin',
          isActive: true,
        },
      }),
      prisma.user.create({
        data: {
          email: `h1.kmh.${runId}@qa.mystiepi.test`,
          passwordHash,
          namaLengkap: `Kemahasiswaan ${runId}`,
          primaryRole: 'admin_kemahasiswaan',
          isActive: true,
        },
      }),
      prisma.user.create({
        data: {
          email: `h1.asr.${runId}@qa.mystiepi.test`,
          passwordHash,
          namaLengkap: `Asesor ${runId}`,
          primaryRole: 'instruktur_asesor',
          isActive: true,
        },
      }),
      prisma.user.create({
        data: {
          email: `h1.mhs.${runId}@qa.mystiepi.test`,
          passwordHash,
          namaLengkap: `Mahasiswa ${runId}`,
          primaryRole: 'mahasiswa',
          isActive: true,
        },
      }),
    ]);

    superAdminId = sa.id;
    createdUserIds.push(sa.id, kemah.id, asesor.id, mhs.id);

    const loginUser = async (email: string) => {
      const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ identifier: email, password: 'PassHardening123!' }),
      });
      const json = (await res.json()) as {
        success: boolean;
        data: { access_token: string };
      };
      assert.equal(res.status, 200);
      const setCookie = res.headers.get('set-cookie') ?? '';
      const match = /mystiepi_refresh_token=([^;]+)/.exec(setCookie);
      return {
        access_token: json.data.access_token,
        refresh_token: match ? decodeURIComponent(match[1]) : '',
      };
    };

    const [saAuth, kmhAuth, asrAuth, mhsAuth] = await Promise.all([
      loginUser(sa.email),
      loginUser(kemah.email),
      loginUser(asesor.email),
      loginUser(mhs.email),
    ]);

    superAdminToken = saAuth.access_token;
    kemahasiswaanToken = kmhAuth.access_token;
    asesorToken = asrAuth.access_token;
    studentRefreshToken = mhsAuth.refresh_token;

    const now = Date.now();
    const exam = await prisma.exam.create({
      data: {
        judul: `Academic Non-LSP Exam ${runId}`,
        jenis: 'uas',
        windowStart: new Date(now - 3600_000),
        windowEnd: new Date(now + 3600_000),
        durasiMenit: 60,
        jumlahSoal: 10,
        passingGrade: 70,
        createdById: sa.id,
      },
    });
    createdExamId = exam.id;

    const attempt = await prisma.examAttempt.create({
      data: {
        examId: exam.id,
        userId: mhs.id,
        attemptNo: 1,
        expiresAt: new Date(now + 3600_000),
        status: 'submitted',
        submittedAt: new Date(),
        soalOrderJson: [],
      },
    });
    createdAttemptId = attempt.id;

    const pmbTx = await prisma.transaction.create({
      data: {
        orderId: `PMB-TX-H2-${runId}`,
        userId: null,
        itemType: 'PMB_REGISTRATION',
        itemId: crypto.randomUUID(),
        billingTitle: `Pendaftaran PMB Test ${runId}`,
        amount: 250000,
        status: 'pending',
      },
    });
    createdPmbTxId = pmbTx.id;
  });

  after(async () => {
    if (createdPmbTxId) {
      await prisma.transaction.deleteMany({ where: { id: createdPmbTxId } });
    }
    if (createdAttemptId) {
      await prisma.examAttempt.deleteMany({ where: { id: createdAttemptId } });
    }
    if (createdExamId) {
      await prisma.exam.deleteMany({ where: { id: createdExamId } });
    }
    if (createdUserIds.length > 0) {
      await prisma.refreshToken.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await prisma.$disconnect();
  });

  it('1) instruktur_asesor is forbidden (403) from non-LSP exam attempts and review', async () => {
    const listRes = await fetch(`${baseUrl}/api/v1/exams/${createdExamId}/attempts`, {
      headers: { authorization: `Bearer ${asesorToken}` },
    });
    assert.equal(listRes.status, 403);

    const detailRes = await fetch(
      `${baseUrl}/api/v1/exams/attempts/${createdAttemptId}/review-detail`,
      {
        headers: { authorization: `Bearer ${asesorToken}` },
      }
    );
    assert.equal(detailRes.status, 403);

    const reviewRes = await fetch(
      `${baseUrl}/api/v1/exams/attempts/${createdAttemptId}/review`,
      {
        method: 'PATCH',
        headers: {
          authorization: `Bearer ${asesorToken}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          manual_score_points: 80,
          catatan_asesor: 'Unauthorized probe',
          is_competent: true,
        }),
      }
    );
    assert.equal(reviewRes.status, 403);
  });

  it('2) admin_kemahasiswaan is forbidden (403) from deactivating super_admin', async () => {
    const res = await fetch(`${baseUrl}/api/v1/users/${superAdminId}/status`, {
      method: 'PATCH',
      headers: {
        authorization: `Bearer ${kemahasiswaanToken}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ is_active: false }),
    });
    assert.equal(res.status, 403);
  });

  it('3) super_admin is not locked out of LSP manage, certificates, overview, or public-docs', async () => {
    const endpoints = [
      '/api/v1/certifications/skemas/manage',
      '/api/v1/certifications/manage/certificates',
      '/api/v1/certifications/manage/overview',
      '/api/v1/public-docs/library',
    ];

    for (const path of endpoints) {
      const res = await fetch(`${baseUrl}${path}`, {
        headers: { authorization: `Bearer ${superAdminToken}` },
      });
      assert.notEqual(res.status, 403, `Expected super_admin access on ${path}, got 403`);
      assert.equal(res.status, 200, `Expected 200 on ${path}, got ${res.status}`);
    }
  });

  it('4) concurrent refresh token rotation allows only 1 winner and rejects replay', async () => {
    const reqInit = {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ refresh_token: studentRefreshToken }),
    };

    const [r1, r2] = await Promise.all([
      fetch(`${baseUrl}/api/v1/auth/refresh`, reqInit),
      fetch(`${baseUrl}/api/v1/auth/refresh`, reqInit),
    ]);

    const statuses = [r1.status, r2.status].sort((a, b) => a - b);
    assert.deepEqual(statuses, [200, 401]);
  });

  it('5) PMB_REGISTRATION transactions do not leak into admin tuition list', async () => {
    const res = await fetch(`${baseUrl}/api/v1/billing/admin/tuition`, {
      headers: { authorization: `Bearer ${superAdminToken}` },
    });
    assert.equal(res.status, 200);
    const json = (await res.json()) as {
      success: boolean;
      data: Array<{ id: string; orderId: string }>;
    };
    assert.equal(
      json.data.some((tx) => tx.id === createdPmbTxId || tx.orderId.startsWith('PMB-')),
      false
    );
  });
});
