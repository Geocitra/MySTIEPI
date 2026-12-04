import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {
  CreateDosenSchema,
  CreateMahasiswaSchema,
  ERROR_CODES,
} from '@mystiepi/shared';
import { createApp } from '../src/app.js';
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
    assert.deepEqual(STORAGE_POLICIES['pmb'].downloadRoles, ['admin_akademik']);
  });
});
