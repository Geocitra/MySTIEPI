import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {
  BulkImportPresensiSchema,
  ROLE_GROUPS,
  ChangePasswordSchema,
  CreateDosenSchema,
  CreateMahasiswaSchema,
  ERROR_CODES,
} from '@mystiepi/shared';
import express from 'express';
import { createApp } from '../src/app.js';
import { requireRole } from '../src/shared/middlewares/auth.middleware.js';
import { createRateLimiter } from '../src/shared/middlewares/rateLimit.middleware.js';
import {
  saveUploadedBuffer,
  STORAGE_POLICIES,
  validateFileMagicBytes,
} from '../src/modules/storage/storage.service.js';

describe('Stabilization - Users Management Contracts', () => {
  it('validates CreateMahasiswaSchema and CreateDosenSchema', () => {
    const mhs = CreateMahasiswaSchema.safeParse({
      nama_lengkap: 'Rina Putri',
      email: 'Rina@stiepi.ac.id',
      password: 'Password123',
      nim: '202601001',
      prodi_id: '550e8400-e29b-41d4-a716-446655440000',
      angkatan: 2026,
    });
    assert.equal(mhs.success, true);

    const dosen = CreateDosenSchema.safeParse({
      nama_lengkap: 'Dr. Hendra',
      email: 'hendra@stiepi.ac.id',
      password: 'Password123',
      nidn: '1015058001',
      prodi_id: '550e8400-e29b-41d4-a716-446655440000',
      is_asesor: true,
      primary_role: 'dosen',
    });
    assert.equal(dosen.success, true);
  });
});

describe('Stabilization - Storage Magic Bytes & SHA-256', () => {
  it('detects spoofed file magic bytes and saves valid PDF with SHA-256 hash', async () => {
    const fakePdf = Buffer.from('MZ-fake-exe-content');
    assert.equal(validateFileMagicBytes(fakePdf, 'application/pdf'), false);

    const validPdf = Buffer.from('%PDF-1.7\n1 0 obj\n<<>>\nendobj');
    assert.equal(validateFileMagicBytes(validPdf, 'application/pdf'), true);

    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'mystiepi-test-'));
    try {
      const saved = await saveUploadedBuffer({
        buffer: validPdf,
        mimeType: 'application/pdf',
        category: 'tugas',
        baseDir: tmpDir,
      });
      assert.ok(saved.file_url.startsWith('/api/v1/storage/files/tugas/'));
      assert.equal(saved.file_hash.length, 64);
      assert.equal(saved.size_bytes, validPdf.length);
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});

describe('Stabilization - New Routes Auth Protection', () => {
  it('blocks unauthenticated access to users, storage, and new GET list endpoints', async () => {
    const app = createApp();
    const server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));

    try {
      const addr = server.address();
      assert.ok(addr && typeof addr !== 'string');
      const base = `http://127.0.0.1:${addr.port}`;

      const paths = [
        { url: `${base}/api/v1/users`, method: 'GET' },
        { url: `${base}/api/v1/academic/krs/me`, method: 'GET' },
        { url: `${base}/api/v1/dispensations/me`, method: 'GET' },
        { url: `${base}/api/v1/certifications/me`, method: 'GET' },
        { url: `${base}/api/v1/storage/files/tugas/sample.pdf`, method: 'GET' },
        { url: `${base}/api/v1/storage/upload/tugas`, method: 'POST' },
      ];

      for (const p of paths) {
        const res = await fetch(p.url, { method: p.method });
        assert.equal(res.status, 401);
        const body = (await res.json()) as { error_code: string };
        assert.equal(body.error_code, ERROR_CODES.UNAUTHORIZED);
      }
    } finally {
      await new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
      );
    }
  });
});

describe('Stabilization - Storage Category RBAC Policies', () => {
  it('enforces public-docs (admin upload, public download) and pmb (public upload, admin-only download)', () => {
    assert.equal(STORAGE_POLICIES['public-docs'].publicUpload, false);
    assert.equal(STORAGE_POLICIES['public-docs'].publicDownload, true);
    assert.equal(STORAGE_POLICIES['public-docs'].uploadRoles.includes('mahasiswa'), false);

    assert.equal(STORAGE_POLICIES['pmb'].publicUpload, true);
    assert.equal(STORAGE_POLICIES['pmb'].publicDownload, false);
    assert.deepEqual(STORAGE_POLICIES['pmb'].downloadRoles, [...ROLE_GROUPS.STUDENT_AFFAIRS_ADMIN]);
  });

  it('accepts browser multipart/form-data file uploads and validates BulkImportPresensiSchema', async () => {
    const parsedBulk = BulkImportPresensiSchema.safeParse({
      rows: [
        { nim: '202601001', status: 'hadir', late_minutes: 0 },
        { nim: '202601002', status: 'terlambat', late_minutes: 12 },
      ],
    });
    assert.equal(parsedBulk.success, true);

    const app = createApp();
    const server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    let createdFilePath: string | null = null;

    try {
      const addr = server.address();
      assert.ok(addr && typeof addr !== 'string');
      const base = `http://127.0.0.1:${addr.port}`;

      const pdfBytes = Buffer.from('%PDF-1.7\n1 0 obj\n<<>>\nendobj\n');
      const fd = new FormData();
      fd.append('file', new Blob([pdfBytes], { type: 'application/pdf' }), 'bukti-izin.pdf');

      const res = await fetch(`${base}/api/v1/storage/upload/pmb`, {
        method: 'POST',
        body: fd,
      });
      assert.equal(res.status, 201);
      const body = (await res.json()) as {
        success: boolean;
        data: { file_url: string; file_hash: string; sha256: string; size_bytes: number };
      };
      assert.equal(body.success, true);
      assert.ok(body.data.file_url.startsWith('/api/v1/storage/files/pmb/'));
      assert.equal(body.data.file_hash.length, 64);
      assert.equal(body.data.sha256, body.data.file_hash);
      assert.equal(body.data.size_bytes, pdfBytes.length);

      const savedName = path.basename(body.data.file_url);
      createdFilePath = path.resolve(process.cwd(), 'storage', 'pmb', savedName);
    } finally {
      if (createdFilePath) {
        await fs.rm(createdFilePath, { force: true });
      }
      await new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
      );
    }
  });
});

describe('Fase A - Security Hardening & Contract Guards', () => {
  it('validates ChangePasswordSchema minimum length requirements', () => {
    assert.equal(
      ChangePasswordSchema.safeParse({ current_password: '123', new_password: 'newpassword1' })
        .success,
      false
    );
    assert.equal(
      ChangePasswordSchema.safeParse({
        current_password: 'oldpassword1',
        new_password: 'short',
      }).success,
      false
    );
    assert.equal(
      ChangePasswordSchema.safeParse({
        current_password: 'oldpassword1',
        new_password: 'NewPassword2026!',
      }).success,
      true
    );
  });

  it('enforces requireRole strictly so admin_academy cannot access admin_akademik-only actions', () => {
    const middleware = requireRole(['admin_akademik']);
    let capturedErr: unknown = null;
    middleware(
      { user: { id: 'u1', role: 'admin_academy' } } as express.Request,
      {} as express.Response,
      (err?: unknown) => {
        capturedErr = err ?? null;
      }
    );
    assert.ok(capturedErr instanceof Error);
    assert.equal((capturedErr as { statusCode?: number }).statusCode, 403);
    assert.equal((capturedErr as { errorCode?: string }).errorCode, ERROR_CODES.FORBIDDEN);
  });

  it('returns 429 RATE_LIMITED with standard headers when request limit is exceeded', async () => {
    const app = express();
    app.use(
      createRateLimiter({
        keyPrefix: 'test-rl',
        windowMs: 60_000,
        maxRequests: 2,
        enableInTest: true,
      })
    );
    app.get('/ping', (_req, res) => res.json({ ok: true }));

    const server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    try {
      const addr = server.address();
      assert.ok(addr && typeof addr !== 'string');
      const url = `http://127.0.0.1:${addr.port}/ping`;

      const r1 = await fetch(url);
      const r2 = await fetch(url);
      const r3 = await fetch(url);

      assert.equal(r1.status, 200);
      assert.equal(r2.status, 200);
      assert.equal(r3.status, 429);
      assert.equal(r3.headers.get('ratelimit-limit'), '2');
      assert.equal(r3.headers.get('ratelimit-remaining'), '0');
      const body = (await r3.json()) as { success: boolean; error_code: string };
      assert.equal(body.success, false);
      assert.equal(body.error_code, ERROR_CODES.RATE_LIMITED);
    } finally {
      await new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
      );
    }
  });
});
