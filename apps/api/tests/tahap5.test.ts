import 'dotenv/config';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import type { S3Client } from '@aws-sdk/client-s3';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { pruneExpiredRefreshTokens } from '../src/modules/auth/auth.cleanup.js';
import { expireOverdueTransactions } from '../src/modules/billing/billing.ops.service.js';
import {
  LocalStorageProvider,
  S3StorageProvider,
} from '../src/modules/storage/storage.provider.js';
import {
  pruneOrphanStorageFiles,
  readStoredObjectBuffer,
  saveUploadedBuffer,
} from '../src/modules/storage/storage.service.js';
import {
  generateCertificatePdfBuffer,
  generateKtpuPdfBuffer,
  generateLkamPdfBuffer,
} from '../src/shared/utils/pdf.service.js';

describe('Tahap 5 - StorageProvider (local/s3), Official PDFs, Library DB & Worker Maintenance', () => {
  const runId = crypto.randomUUID().slice(0, 8);
  let server: http.Server;
  let baseUrl = '';
  let mhsToken = '';
  let mhs2Token = '';
  let umumToken = '';
  let mhs1Id = '';
  let tempDir = '';

  const createdDocIds: string[] = [];
  const createdTxIds: string[] = [];
  const createdTokenIds: string[] = [];
  let tempCertId = '';

  before(async () => {
    await prisma.$connect();
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), `mystiepi-t5-${runId}-`));

    server = http.createServer(createApp());
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address();
    assert.ok(addr && typeof addr !== 'string');
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const login = async (email: string) => {
      const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: email, password: 'password123' }),
      });
      assert.equal(res.status, 200, `Login ${email} harus berhasil`);
      const body = (await res.json()) as { data: { access_token: string; user: { id: string } } };
      return body.data;
    };

    const mhs1 = await login('mhs1@stiepi.ac.id');
    const mhs2 = await login('mhs2@stiepi.ac.id');
    const umum = await login('umum@example.com');
    mhsToken = mhs1.access_token;
    mhs1Id = mhs1.user.id;
    mhs2Token = mhs2.access_token;
    umumToken = umum.access_token;
  });

  after(async () => {
    if (createdDocIds.length > 0) {
      await prisma.publicDocument.deleteMany({ where: { id: { in: createdDocIds } } });
    }
    if (createdTxIds.length > 0) {
      await prisma.transaction.deleteMany({ where: { id: { in: createdTxIds } } });
    }
    if (createdTokenIds.length > 0) {
      await prisma.refreshToken.deleteMany({ where: { id: { in: createdTokenIds } } });
    }
    if (tempCertId) {
      await prisma.certificate.delete({ where: { id: tempCertId } }).catch(() => {});
    }
    if (tempDir) {
      await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
    }
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    await prisma.$disconnect();
  });

  it('LocalStorageProvider + S3StorageProvider adapter round-trip & orphan file pruning', async () => {
    const localProvider = new LocalStorageProvider(tempDir);
    const pdfPayload = Buffer.from('%PDF-1.4\n%tahap5 test payload\n%%EOF');

    const savedKeep = await saveUploadedBuffer({
      buffer: pdfPayload,
      mimeType: 'application/pdf',
      category: 'public-docs',
      provider: localProvider,
    });
    const savedOrphan = await saveUploadedBuffer({
      buffer: pdfPayload,
      mimeType: 'application/pdf',
      category: 'public-docs',
      provider: localProvider,
    });
    assert.ok(savedOrphan.file_url);

    const loaded = await readStoredObjectBuffer(
      'public-docs',
      path.basename(savedKeep.file_url),
      { provider: localProvider }
    );
    assert.equal(loaded.buffer.toString('utf8'), pdfPayload.toString('utf8'));
    assert.equal(loaded.contentType, 'application/pdf');

    // Reference only savedKeep inside DB
    const adminUser = await prisma.user.findUniqueOrThrow({
      where: { email: 'admin.akademik@stiepi.ac.id' },
      select: { id: true },
    });
    const pubDoc = await prisma.publicDocument.create({
      data: {
        kategori: 'EBOOK_UMUM',
        judul: `Keep Ebook ${runId}`,
        fileUrl: savedKeep.file_url,
        isPublished: true,
        createdById: adminUser.id,
      },
    });
    createdDocIds.push(pubDoc.id);

    const ebookRes = await fetch(`${baseUrl}/api/v1/public-docs/documents?kategori=EBOOK_UMUM`);
    assert.equal(ebookRes.status, 200);
    const ebookBody = (await ebookRes.json()) as { data: Array<{ id: string }> };
    assert.ok(ebookBody.data.some((d) => d.id === pubDoc.id));

    const pruned = await pruneOrphanStorageFiles({
      provider: localProvider,
      gracePeriodMs: -1000, // immediately eligible in test
    });
    assert.equal(pruned, 1, 'Harus menghapus tepat 1 file orphan dan mempertahankan file referensi DB');

    const remaining = await localProvider.listObjects('public-docs');
    assert.equal(remaining.length, 1);
    assert.ok(savedKeep.file_url.endsWith(remaining[0]!.key));

    // Verify S3StorageProvider commands without live AWS network
    const calls: string[] = [];
    const s3Mock = {
      send: async (cmd: { constructor: { name: string }; input: Record<string, unknown> }) => {
        calls.push(cmd.constructor.name);
        if (cmd.constructor.name === 'GetObjectCommand') {
          return {
            ContentType: 'application/pdf',
            Body: {
              transformToByteArray: async () => new Uint8Array(pdfPayload),
            },
          };
        }
        if (cmd.constructor.name === 'ListObjectsV2Command') {
          return { Contents: [{ Key: 'public-docs/sample.pdf', LastModified: new Date(1000) }] };
        }
        return {};
      },
    } as unknown as S3Client;

    const s3Provider = new S3StorageProvider(
      {
        bucket: 'mystiepi-test',
        region: 'auto',
        endpoint: 'http://127.0.0.1:9000',
        accessKeyId: 'test-key',
        secretAccessKey: 'test-secret',
        forcePathStyle: true,
      },
      s3Mock
    );

    await s3Provider.putObject('public-docs/sample.pdf', pdfPayload, 'application/pdf');
    const got = await s3Provider.getObjectBuffer('public-docs/sample.pdf');
    assert.equal(got?.buffer.subarray(0, 4).toString('utf8'), '%PDF');
    const listed = await s3Provider.listObjects('public-docs');
    assert.equal(listed.length, 1);
    await s3Provider.deleteObject('public-docs/sample.pdf');
    assert.deepEqual(calls, [
      'PutObjectCommand',
      'GetObjectCommand',
      'ListObjectsV2Command',
      'DeleteObjectCommand',
    ]);
  });

  it('pdf.service generates valid %PDF buffers for Certificate, KTPU, and LKAM', async () => {
    const certBuf = await generateCertificatePdfBuffer({
      nomorSertifikat: `CERT-${runId}`,
      namaPeserta: 'Aulia Putri Rahma',
      namaSkema: 'Digital Banking Officer',
      kodeSkema: 'LSP-BNK-01',
      issuerName: 'LSP STIEPI Padang',
      certificateType: 'LSP_COMPETENCY',
      status: 'active',
      issuedAt: new Date(),
      verificationUrl: `http://localhost:5173/verify/${crypto.randomUUID()}`,
    });
    assert.equal(certBuf.subarray(0, 4).toString('utf8'), '%PDF');
    assert.ok(certBuf.length > 1000);

    const ktpuBuf = await generateKtpuPdfBuffer({
      nim: '202401001',
      namaLengkap: 'Aulia Putri Rahma',
      prodi: 'S1 Manajemen',
      angkatan: 2024,
      statusAkademik: 'aktif',
      minAttendancePercent: 75,
      exams: [
        {
          kodeMk: 'MNJ101',
          namaMk: 'Pengantar Manajemen',
          namaKelas: 'A',
          judul: 'UAS Semester Ganjil',
          tipe: 'uas',
          windowStart: new Date(),
          windowEnd: new Date(Date.now() + 3600_000),
          durasiMenit: 90,
          eligibleByAttendance: true,
        },
      ],
    });
    assert.equal(ktpuBuf.subarray(0, 4).toString('utf8'), '%PDF');

    const lkamBuf = await generateLkamPdfBuffer({
      nim: '202401001',
      namaLengkap: 'Aulia Putri Rahma',
      prodi: 'S1 Manajemen',
      angkatan: 2024,
      statusAkademik: 'aktif',
      ipk: 3.75,
      totalSksLulus: 24,
      totalSksDiambil: 24,
      totalMutu: 90,
      graduationEligible: false,
      transkrip: [
        {
          kode_mk: 'MNJ101',
          nama_mk: 'Pengantar Manajemen',
          sks: 3,
          tahun_akademik: 'Ganjil 2026/2027',
          skor_total: 88,
          nilai_huruf: 'A',
          bobot_mutu: 4.0,
          is_lulus: true,
        },
      ],
    });
    assert.equal(lkamBuf.subarray(0, 4).toString('utf8'), '%PDF');
  });

  it('Public Library, KTPU PDF, LKAM PDF & Certificate PDF HTTP endpoints enforce RBAC and return %PDF', async () => {
    const libRes = await fetch(`${baseUrl}/api/v1/public-docs/library`);
    assert.equal(libRes.status, 200);
    const libBody = (await libRes.json()) as {
      data: Array<{
        id: string;
        isLibraryMaster: boolean;
        accessLevel: string;
        canRead: boolean;
        fileUrl: string | null;
      }>;
    };
    assert.ok(Array.isArray(libBody.data));
    assert.ok(libBody.data.length > 0, 'Harus memiliki minimal 1 master RBV');
    assert.ok(libBody.data.every((m) => m.isLibraryMaster === true));
    assert.ok(libBody.data.every((m) => m.canRead === false && m.fileUrl === null));

    const firstRbvId = libBody.data[0]!.id;

    // Peserta umum must be blocked from opening student RBV material
    const umumOpenRes = await fetch(`${baseUrl}/api/v1/public-docs/library/${firstRbvId}/open`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${umumToken}` },
    });
    assert.equal(umumOpenRes.status, 403);

    const umumFileRes = await fetch(`${baseUrl}/api/v1/public-docs/library/${firstRbvId}/file`, {
      headers: { Authorization: `Bearer ${umumToken}` },
    });
    assert.equal(umumFileRes.status, 403);

    // Mahasiswa gets unlocked access + MaterialAccess view tracking + PDF stream
    const mhsLibRes = await fetch(`${baseUrl}/api/v1/public-docs/library`, {
      headers: { Authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(mhsLibRes.status, 200);
    const mhsLibBody = (await mhsLibRes.json()) as {
      data: Array<{
        id: string;
        canRead: boolean;
        inMyProdi?: boolean;
        inMyKrs?: boolean;
        fileUrl: string | null;
      }>;
    };
    const readableItems = mhsLibBody.data.filter((m) => m.canRead);
    assert.ok(readableItems.length > 0, 'Mahasiswa harus dapat membaca minimal 1 RBV prodi/KRS miliknya');
    assert.ok(
      mhsLibBody.data.every((m) => (m.canRead ? Boolean(m.fileUrl) && Boolean(m.inMyProdi || m.inMyKrs) : m.fileUrl === null))
    );

    const readableRbvId = readableItems[0]!.id;
    const mhsOpenRes = await fetch(`${baseUrl}/api/v1/public-docs/library/${readableRbvId}/open`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(mhsOpenRes.status, 200);
    const openJson = (await mhsOpenRes.json()) as { data: { accessCount: number } };
    assert.ok(openJson.data.accessCount >= 1);

    const mhsFileRes = await fetch(`${baseUrl}/api/v1/public-docs/library/${readableRbvId}/file`, {
      headers: { Authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(mhsFileRes.status, 200);
    assert.ok(mhsFileRes.headers.get('content-type')?.includes('application/pdf'));
    const rbvBytes = Buffer.from(await mhsFileRes.arrayBuffer());
    assert.equal(rbvBytes.subarray(0, 4).toString('utf8'), '%PDF');

    const ktpuRes = await fetch(`${baseUrl}/api/v1/academic/student/ktpu/pdf`, {
      headers: { Authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(ktpuRes.status, 200);
    assert.ok(ktpuRes.headers.get('content-type')?.includes('application/pdf'));
    const ktpuBytes = Buffer.from(await ktpuRes.arrayBuffer());
    assert.equal(ktpuBytes.subarray(0, 4).toString('utf8'), '%PDF');

    const lkamRes = await fetch(`${baseUrl}/api/v1/grading/lkam/me/pdf`, {
      headers: { Authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(lkamRes.status, 200);
    assert.ok(lkamRes.headers.get('content-type')?.includes('application/pdf'));
    const lkamBytes = Buffer.from(await lkamRes.arrayBuffer());
    assert.equal(lkamBytes.subarray(0, 4).toString('utf8'), '%PDF');

    // Create a temporary certificate for mhs1 and verify owner download works while mhs2 gets 403
    const skema = await prisma.skemaSertifikasi.findFirst({ select: { id: true, issuerName: true, certificateType: true } });
    assert.ok(skema);
    const cert = await prisma.certificate.create({
      data: {
        userId: mhs1Id,
        skemaId: skema.id,
        nomorSertifikat: `T5-CERT-${runId}`,
        certificateType: skema.certificateType,
        issuerName: skema.issuerName,
        status: 'active',
      },
    });
    tempCertId = cert.id;

    const ownerCertRes = await fetch(`${baseUrl}/api/v1/certifications/${cert.id}/pdf`, {
      headers: { Authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(ownerCertRes.status, 200);
    const ownerCertBytes = Buffer.from(await ownerCertRes.arrayBuffer());
    assert.equal(ownerCertBytes.subarray(0, 4).toString('utf8'), '%PDF');

    const otherCertRes = await fetch(`${baseUrl}/api/v1/certifications/${cert.id}/pdf`, {
      headers: { Authorization: `Bearer ${mhs2Token}` },
    });
    assert.equal(otherCertRes.status, 403);
  });

  it('expireOverdueTransactions & pruneExpiredRefreshTokens clean stale DB records', async () => {
    const pastDate = new Date(Date.now() - 3600_000);
    const futureDate = new Date(Date.now() + 86400_000);

    const overdueTx = await prisma.transaction.create({
      data: {
        orderId: `EXP-T5-${runId}`,
        userId: mhs1Id,
        itemType: 'TUITION',
        itemId: crypto.randomUUID(),
        amount: 500000,
        status: 'pending',
        dueDate: pastDate,
      },
    });
    const activeTx = await prisma.transaction.create({
      data: {
        orderId: `ACT-T5-${runId}`,
        userId: mhs1Id,
        itemType: 'TUITION',
        itemId: crypto.randomUUID(),
        amount: 500000,
        status: 'pending',
        dueDate: futureDate,
      },
    });
    createdTxIds.push(overdueTx.id, activeTx.id);

    const expiredToken = await prisma.refreshToken.create({
      data: {
        userId: mhs1Id,
        tokenHash: `t5-hash-exp-${runId}`,
        expiresAt: pastDate,
      },
    });
    const activeToken = await prisma.refreshToken.create({
      data: {
        userId: mhs1Id,
        tokenHash: `t5-hash-act-${runId}`,
        expiresAt: futureDate,
      },
    });
    createdTokenIds.push(expiredToken.id, activeToken.id);

    const expiredCount = await expireOverdueTransactions();
    assert.ok(expiredCount >= 1);

    const [reloadedOverdue, reloadedActive] = await Promise.all([
      prisma.transaction.findUniqueOrThrow({ where: { id: overdueTx.id } }),
      prisma.transaction.findUniqueOrThrow({ where: { id: activeTx.id } }),
    ]);
    assert.equal(reloadedOverdue.status, 'expire');
    assert.equal(reloadedActive.status, 'pending');

    const prunedTokens = await pruneExpiredRefreshTokens();
    assert.ok(prunedTokens >= 1);

    const [goneToken, keptToken] = await Promise.all([
      prisma.refreshToken.findUnique({ where: { id: expiredToken.id } }),
      prisma.refreshToken.findUnique({ where: { id: activeToken.id } }),
    ]);
    assert.equal(goneToken, null);
    assert.ok(keptToken);
  });

  it('Worker runWorkerTickDetailed executes all 5 maintenance jobs and writes heartbeat', async () => {
    const prevNodeEnv = process.env.NODE_ENV;
    const heartbeatPath = path.join(tempDir, 'worker-heartbeat');
    process.env.NODE_ENV = 'test';
    process.env.WORKER_HEARTBEAT_FILE = heartbeatPath;
    try {
      const { runWorkerTickDetailed } = await import('../../worker/src/worker.js');
      const result = await runWorkerTickDetailed();
      assert.ok('autoSubmitExpiredAttempts' in result.jobs);
      assert.ok('autoMarkAlphaForExpiredSessions' in result.jobs);
      assert.ok('expireOverdueTransactions' in result.jobs);
      assert.ok('pruneExpiredRefreshTokens' in result.jobs);
      assert.ok('pruneOrphanStorageFiles' in result.jobs);
      const hb = await fs.readFile(heartbeatPath, 'utf8');
      assert.ok(!Number.isNaN(Date.parse(hb)));
    } finally {
      process.env.NODE_ENV = prevNodeEnv;
      delete process.env.WORKER_HEARTBEAT_FILE;
    }
  });
});
