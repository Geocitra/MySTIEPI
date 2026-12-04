import 'dotenv/config';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import { CreateSkemaSertifikasiSchema, ERROR_CODES } from '@mystiepi/shared';

const TEST_SYNC_SECRET = 'test-external-sync-secret-key-2026';
process.env.EXTERNAL_SYNC_SECRET = TEST_SYNC_SECRET;

const { createApp } = await import('../src/app.js');
const { prisma } = await import('../src/config/prisma.js');

describe('QA-Training-LSP - Lembaga Pelatihan (Online/Offline) vs LSP & External Sync', () => {
  const runId = crypto.randomUUID().slice(0, 8);
  let server: http.Server;
  let baseUrl = '';
  let adminToken = '';
  let mhsToken = '';
  let umumToken = '';
  let mhsUserId = '';
  let mhsNim = `TRN-${runId}`;
  let trainingSkemaId = '';
  let lspSkemaId = '';

  const createdUserIds: string[] = [];
  const createdSkemaIds: string[] = [];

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

    // Create Mahasiswa
    const mRes = await fetch(`${baseUrl}/api/v1/users/mahasiswa`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        nama_lengkap: `Mhs Training ${runId}`,
        email: `mhs.trn.${runId}@qa.mystiepi.test`,
        password: 'Password123!',
        nim: mhsNim,
        prodi_id: mnj.id,
        angkatan: 2026,
      }),
    });
    assert.equal(mRes.status, 201);
    mhsUserId = ((await mRes.json()) as { data: { user: { id: string } } }).data.user.id;
    createdUserIds.push(mhsUserId);

    const lMhs = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier: mhsNim, password: 'Password123!' }),
    });
    mhsToken = ((await lMhs.json()) as { data: { access_token: string } }).data.access_token;

    // Register Peserta Umum
    const uRes = await fetch(`${baseUrl}/api/v1/auth/register-public`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        nama_lengkap: `Umum ${runId}`,
        email: `umum.trn.${runId}@qa.mystiepi.test`,
        password: 'Password123!',
      }),
    });
    assert.equal(uRes.status, 201);
    const uJson = (await uRes.json()) as {
      data: { access_token: string; user: { id: string } };
    };
    umumToken = uJson.data.access_token;
    createdUserIds.push(uJson.data.user.id);

    // Create Pelatihan Offline (Free for Mahasiswa) + LSP Skema (with prerequisite)
    const trnRes = await fetch(`${baseUrl}/api/v1/certifications/skemas`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        kode_skema: `TRN-${runId}`.toUpperCase(),
        nama_skema: `Pelatihan Offline ${runId}`,
        academy_category: 'FINANCE_ACCOUNTING',
        certificate_type: 'COURSE_COMPLETION',
        program_kind: 'PELATIHAN',
        delivery_mode: 'OFFLINE',
        target_audience: 'MAHASISWA_ONLY',
        lokasi_offline: 'Lab Perbankan Lantai 2 STIEPI',
        external_portal_url: 'https://portal-umum.example.test',
        issuer_name: 'STIEPI Academy (LPK)',
        biaya: 0,
        durasi_menit: 120,
        is_published: true,
      }),
    });
    assert.equal(trnRes.status, 201);
    trainingSkemaId = ((await trnRes.json()) as { data: { id: string } }).data.id;
    createdSkemaIds.push(trainingSkemaId);

    const lspRes = await fetch(`${baseUrl}/api/v1/certifications/skemas`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        kode_skema: `LSP-${runId}`.toUpperCase(),
        nama_skema: `Sertifikasi LSP ${runId}`,
        academy_category: 'FINANCE_ACCOUNTING',
        certificate_type: 'BNSP_COMPETENCY',
        program_kind: 'SERTIFIKASI_LSP',
        delivery_mode: 'ONLINE',
        target_audience: 'MAHASISWA_ONLY',
        prerequisite_skema_id: trainingSkemaId,
        issuer_name: 'LSP Perbankan BNSP',
        biaya: 0,
        durasi_menit: 90,
        is_published: true,
      }),
    });
    assert.equal(lspRes.status, 201);
    lspSkemaId = ((await lspRes.json()) as { data: { id: string } }).data.id;
    createdSkemaIds.push(lspSkemaId);
  });

  after(async () => {
    if (createdUserIds.length) {
      await prisma.certificate.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.trainingAttendance.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.sertifikasiEnrollment.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.activityLog.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.refreshToken.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.publicParticipantProfile.deleteMany({
        where: { userId: { in: createdUserIds } },
      });
      await prisma.mahasiswaProfile.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
    if (createdSkemaIds.length) {
      await prisma.skemaSertifikasi.deleteMany({ where: { id: { in: createdSkemaIds } } });
    }
    await prisma.$disconnect();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('1) Rejects OFFLINE training schema without lokasi_offline', () => {
    const parsed = CreateSkemaSertifikasiSchema.safeParse({
      kode_skema: 'TEST-OFF',
      nama_skema: 'Pelatihan Offline Tanpa Lokasi',
      academy_category: 'FINANCE_ACCOUNTING',
      certificate_type: 'COURSE_COMPLETION',
      program_kind: 'PELATIHAN',
      delivery_mode: 'OFFLINE',
      issuer_name: 'STIEPI Academy',
      durasi_menit: 60,
    });
    assert.equal(parsed.success, false);
  });

  it('2) Blocks peserta_umum from MAHASISWA_ONLY training with 403 & portal hint', async () => {
    const res = await fetch(`${baseUrl}/api/v1/certifications/enroll`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${umumToken}` },
      body: JSON.stringify({ skema_id: trainingSkemaId }),
    });
    assert.equal(res.status, 403);
    const json = (await res.json()) as { error_code: string; message: string };
    assert.equal(json.error_code, ERROR_CODES.FORBIDDEN);
    assert.ok(json.message.includes('https://portal-umum.example.test'));
  });

  it('3) Enforces training-before-certification: blocks LSP before training, allows after completion', async () => {
    // Attempt LSP before completing prerequisite training -> 409 PREREQUISITE_NOT_MET
    const blockedRes = await fetch(`${baseUrl}/api/v1/certifications/enroll`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${mhsToken}` },
      body: JSON.stringify({ skema_id: lspSkemaId }),
    });
    assert.equal(blockedRes.status, 409);
    assert.equal(
      ((await blockedRes.json()) as { error_code: string }).error_code,
      ERROR_CODES.PREREQUISITE_NOT_MET
    );

    // Enroll in Pelatihan Offline
    const enrRes = await fetch(`${baseUrl}/api/v1/certifications/enroll`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${mhsToken}` },
      body: JSON.stringify({ skema_id: trainingSkemaId }),
    });
    assert.equal(enrRes.status, 201);
    const enrollmentId = ((await enrRes.json()) as { data: { id: string } }).data.id;

    // Record attendance completed + issue COURSE_COMPLETION certificate
    const attRes = await fetch(
      `${baseUrl}/api/v1/certifications/enrollments/${enrollmentId}/attendance`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({
          status: 'completed',
          notes: 'Hadir penuh praktik lab offline',
          issue_training_certificate: true,
        }),
      }
    );
    assert.equal(attRes.status, 200);
    const attJson = (await attRes.json()) as {
      data: { certificate: { certificateType: string } | null };
    };
    assert.equal(attJson.data.certificate?.certificateType, 'COURSE_COMPLETION');

    // Now Mahasiswa CAN enroll in Sertifikasi LSP!
    const lspOk = await fetch(`${baseUrl}/api/v1/certifications/enroll`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${mhsToken}` },
      body: JSON.stringify({ skema_id: lspSkemaId }),
    });
    assert.equal(lspOk.status, 201);
  });

  it('4) External sync verifies HMAC signature and syncs certificate idempotently', async () => {
    const nomorSertifikat = `EXT-BNSP-${runId}`;
    const kodeSkema = `LSP-${runId}`.toUpperCase();
    const payload = {
      identifier: mhsNim,
      kode_skema: kodeSkema,
      nomor_sertifikat: nomorSertifikat,
      issuer_name: 'LSP Mitra Nasional (Portal Umum)',
    };

    const badRes = await fetch(`${baseUrl}/api/v1/certifications/external-sync`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-external-signature': 'invalid-signature',
      },
      body: JSON.stringify(payload),
    });
    assert.equal(badRes.status, 401);

    const validSig = crypto
      .createHmac('sha256', TEST_SYNC_SECRET)
      .update(`${mhsNim}:${kodeSkema}:${nomorSertifikat}`)
      .digest('hex');

    const okRes = await fetch(`${baseUrl}/api/v1/certifications/external-sync`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-external-signature': validSig,
      },
      body: JSON.stringify(payload),
    });
    assert.equal(okRes.status, 201);

    // Repeat call is idempotent (200)
    const dupRes = await fetch(`${baseUrl}/api/v1/certifications/external-sync`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-external-signature': validSig,
      },
      body: JSON.stringify(payload),
    });
    assert.equal(dupRes.status, 200);
    assert.equal(((await dupRes.json()) as { data: { idempotent: boolean } }).data.idempotent, true);
  });

  it('5) Lists skema enrollments with RBAC and /health verifies connected DB', async () => {
    const mhsForbidden = await fetch(
      `${baseUrl}/api/v1/certifications/skemas/${trainingSkemaId}/enrollments`,
      { headers: { authorization: `Bearer ${mhsToken}` } }
    );
    assert.equal(mhsForbidden.status, 403);

    const adminList = await fetch(
      `${baseUrl}/api/v1/certifications/skemas/${trainingSkemaId}/enrollments`,
      { headers: { authorization: `Bearer ${adminToken}` } }
    );
    assert.equal(adminList.status, 200);
    const listJson = (await adminList.json()) as {
      data: Array<{ user: { id: string }; trainingAttendance?: { status: string } | null }>;
    };
    assert.ok(listJson.data.some((row) => row.user.id === mhsUserId));

    const healthRes = await fetch(`${baseUrl}/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = (await healthRes.json()) as { data: { database: string } };
    assert.equal(healthJson.data.database, 'connected');
  });
});
