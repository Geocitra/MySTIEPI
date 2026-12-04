import 'dotenv/config';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import { ERROR_CODES } from '@mystiepi/shared';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';

describe('QA-Fase 1 - Live E2E Auth, RBAC, Users, Academic & KRS Concurrency', () => {
  const runId = crypto.randomUUID().slice(0, 8);
  let server: http.Server;
  let baseUrl = '';
  let adminToken = '';

  // Track created IDs for clean teardown
  const createdUserIds: string[] = [];
  const createdTaIds: string[] = [];
  const createdMkIds: string[] = [];
  const createdKelasIds: string[] = [];

  let prodiMnjId = '';
  let dosenProfileId = '';
  let mhs1UserId = '';
  let mhs1Nim = `QA1M1-${runId}`;
  let mhs1Token = '';
  let mhs2Nim = `QA1M2-${runId}`;
  let mhs2Token = '';
  let kelasQuota1Id = '';
  let kelasImportId = '';
  let taKode = `9${Math.floor(1000 + Math.random() * 8999)}`; // 5-digit unique code

  before(async () => {
    await prisma.$connect();
    server = http.createServer(createApp());
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address();
    assert.ok(addr && typeof addr !== 'string');
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const mnj = await prisma.programStudi.findUnique({ where: { kodeProdi: 'MNJ' } });
    assert.ok(mnj, 'Seed Prodi MNJ harus ada di DB');
    prodiMnjId = mnj.id;

    // Login as seeded Admin Biro Akademik
    const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        identifier: 'biro.akademik@stiepi.ac.id',
        password: 'AdminStiepi2026!',
      }),
    });
    assert.equal(loginRes.status, 200);
    const loginJson = (await loginRes.json()) as {
      data: { access_token: string };
    };
    adminToken = loginJson.data.access_token;
  });

  after(async () => {
    if (createdKelasIds.length > 0) {
      await prisma.enrollment.deleteMany({ where: { kelasId: { in: createdKelasIds } } });
      await prisma.discussion.deleteMany({ where: { kelasId: { in: createdKelasIds } } });
      await prisma.kelasKuliah.deleteMany({ where: { id: { in: createdKelasIds } } });
    }
    if (createdMkIds.length > 0) {
      await prisma.mataKuliah.deleteMany({ where: { id: { in: createdMkIds } } });
    }
    if (createdTaIds.length > 0) {
      await prisma.tahunAkademik.deleteMany({ where: { id: { in: createdTaIds } } });
    }
    if (createdUserIds.length > 0) {
      await prisma.activityLog.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.refreshToken.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.mahasiswaProfile.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.dosenProfile.deleteMany({ where: { userId: { in: createdUserIds } } });
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
    if (server) {
      await new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
      );
    }
  });

  it('QA1-01: Admin creates Dosen & 2 Mahasiswa, and Mahasiswa logs in via NIM', async () => {
    const dosenRes = await fetch(`${baseUrl}/api/v1/users/dosen`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        nama_lengkap: `Dosen QA ${runId}`,
        email: `dosen.${runId}@qa.mystiepi.test`,
        password: 'Password123!',
        nidn: `NIDN-${runId}`,
        prodi_id: prodiMnjId,
        is_asesor: true,
        primary_role: 'dosen',
      }),
    });
    assert.equal(dosenRes.status, 201);
    const dosenJson = (await dosenRes.json()) as {
      data: { user: { id: string }; profile: { id: string } };
    };
    createdUserIds.push(dosenJson.data.user.id);
    dosenProfileId = dosenJson.data.profile.id;

    for (const [idx, nim] of [mhs1Nim, mhs2Nim].entries()) {
      const mhsRes = await fetch(`${baseUrl}/api/v1/users/mahasiswa`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          nama_lengkap: `Mahasiswa ${idx + 1} QA ${runId}`,
          email: `mhs${idx + 1}.${runId}@qa.mystiepi.test`,
          password: 'Password123!',
          nim,
          prodi_id: prodiMnjId,
          angkatan: 2026,
        }),
      });
      assert.equal(mhsRes.status, 201);
      const mhsJson = (await mhsRes.json()) as { data: { user: { id: string } } };
      createdUserIds.push(mhsJson.data.user.id);
      if (idx === 0) mhs1UserId = mhsJson.data.user.id;
    }

    // Login using NIM
    const login1 = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier: mhs1Nim, password: 'Password123!' }),
    });
    assert.equal(login1.status, 200);
    const l1Json = (await login1.json()) as { data: { access_token: string } };
    mhs1Token = l1Json.data.access_token;

    const login2 = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier: mhs2Nim, password: 'Password123!' }),
    });
    assert.equal(login2.status, 200);
    const l2Json = (await login2.json()) as { data: { access_token: string } };
    mhs2Token = l2Json.data.access_token;

    // Verify ActivityLog recorded AUTH_LOGIN
    const log = await prisma.activityLog.findFirst({
      where: { userId: mhs1UserId, action: 'AUTH_LOGIN' },
    });
    assert.ok(log, 'AUTH_LOGIN harus tercatat di activity_logs');
  });

  it('QA1-02: Refresh token rotation rejects replay of already-used refresh token', async () => {
    const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier: mhs1Nim, password: 'Password123!' }),
    });
    assert.equal(loginRes.status, 200);
    const setCookie = loginRes.headers.get('set-cookie') ?? '';
    const match = setCookie.match(/mystiepi_refresh_token=([^;]+)/);
    assert.ok(match, 'Refresh cookie harus diset');
    const firstRefreshToken = decodeURIComponent(match[1]);

    // 1st refresh -> succeeds
    const ref1 = await fetch(`${baseUrl}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ refresh_token: firstRefreshToken }),
    });
    assert.equal(ref1.status, 200);

    // 2nd refresh with SAME old token -> must fail 401 TOKEN_EXPIRED
    const ref2 = await fetch(`${baseUrl}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ refresh_token: firstRefreshToken }),
    });
    assert.equal(ref2.status, 401);
    const ref2Json = (await ref2.json()) as { error_code: string };
    assert.equal(ref2Json.error_code, ERROR_CODES.TOKEN_EXPIRED);
  });

  it('QA1-03: RBAC blocks mahasiswa from admin endpoints (403 FORBIDDEN)', async () => {
    const res1 = await fetch(`${baseUrl}/api/v1/academic/prodi`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${mhs1Token}`,
      },
      body: JSON.stringify({ kode_prodi: 'HACK', nama_prodi: 'Hack Prodi', jenjang: 'S1' }),
    });
    assert.equal(res1.status, 403);
    const body1 = (await res1.json()) as { error_code: string };
    assert.equal(body1.error_code, ERROR_CODES.FORBIDDEN);

    const res2 = await fetch(`${baseUrl}/api/v1/users`, {
      headers: { authorization: `Bearer ${mhs1Token}` },
    });
    assert.equal(res2.status, 403);
  });

  it('QA1-04: Admin creates TahunAkademik, 2 MataKuliah, and KelasKuliah (auto-creates Discussion)', async () => {
    const now = Date.now();
    const taRes = await fetch(`${baseUrl}/api/v1/academic/tahun-akademik`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        kode: taKode,
        nama: `QA Semester ${runId}`,
        is_active: true,
        krs_start_at: new Date(now - 3600_000).toISOString(),
        krs_end_at: new Date(now + 3600_000).toISOString(),
      }),
    });
    assert.equal(taRes.status, 201);
    const taJson = (await taRes.json()) as { data: { id: string } };
    createdTaIds.push(taJson.data.id);

    const mk1Res = await fetch(`${baseUrl}/api/v1/academic/mata-kuliah`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        prodi_id: prodiMnjId,
        kode_mk: `QA1-${runId.toUpperCase()}`,
        nama_mk: 'Manajemen Risiko Perbankan QA',
        sks: 3,
        semester_paket: 3,
      }),
    });
    assert.equal(mk1Res.status, 201);
    const mk1Json = (await mk1Res.json()) as { data: { id: string } };
    createdMkIds.push(mk1Json.data.id);

    const mk2Res = await fetch(`${baseUrl}/api/v1/academic/mata-kuliah`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        prodi_id: prodiMnjId,
        kode_mk: `QA2-${runId.toUpperCase()}`,
        nama_mk: 'Akuntansi Syariah QA',
        sks: 3,
        semester_paket: 3,
      }),
    });
    assert.equal(mk2Res.status, 201);
    const mk2Json = (await mk2Res.json()) as { data: { id: string } };
    createdMkIds.push(mk2Json.data.id);

    const k1Res = await fetch(`${baseUrl}/api/v1/academic/kelas`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        mata_kuliah_id: mk1Json.data.id,
        tahun_akademik_id: taJson.data.id,
        dosen_id: dosenProfileId,
        nama_kelas: 'A',
        kuota: 1,
        bobot_presensi: 15,
        bobot_tugas: 25,
        bobot_uts: 30,
        bobot_uas: 30,
      }),
    });
    assert.equal(k1Res.status, 201);
    const k1Json = (await k1Res.json()) as { data: { id: string } };
    createdKelasIds.push(k1Json.data.id);
    kelasQuota1Id = k1Json.data.id;

    // Verify auto-created Discussion room
    const disc = await prisma.discussion.findFirst({
      where: { kelasId: kelasQuota1Id, tipe: 'grup_kelas' },
    });
    assert.ok(disc, 'Discussion grup_kelas harus otomatis terbuat');

    const k2Res = await fetch(`${baseUrl}/api/v1/academic/kelas`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        mata_kuliah_id: mk2Json.data.id,
        tahun_akademik_id: taJson.data.id,
        dosen_id: dosenProfileId,
        nama_kelas: 'A',
        kuota: 10,
      }),
    });
    assert.equal(k2Res.status, 201);
    const k2Json = (await k2Res.json()) as { data: { id: string } };
    createdKelasIds.push(k2Json.data.id);
    kelasImportId = k2Json.data.id;
  });

  it('QA1-05: KRS Concurrency (kuota=1) allows exactly 1 winner and rejects 1 with 409 CLASS_QUOTA_FULL', async () => {
    const [r1, r2] = await Promise.all([
      fetch(`${baseUrl}/api/v1/academic/krs/enroll`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${mhs1Token}`,
        },
        body: JSON.stringify({ kelas_id: kelasQuota1Id }),
      }),
      fetch(`${baseUrl}/api/v1/academic/krs/enroll`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${mhs2Token}`,
        },
        body: JSON.stringify({ kelas_id: kelasQuota1Id }),
      }),
    ]);

    const statuses = [r1.status, r2.status].sort((a, b) => a - b);
    assert.deepEqual(statuses, [201, 409]);

    const loserRes = r1.status === 409 ? r1 : r2;
    const loserJson = (await loserRes.json()) as { error_code: string };
    assert.equal(loserJson.error_code, ERROR_CODES.CLASS_QUOTA_FULL);
  });

  it('QA1-06: SIADAK Import processes valid rows and isolates invalid/full rows cleanly', async () => {
    const res = await fetch(`${baseUrl}/api/v1/academic/krs/siadak-import`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        rows: [
          {
            nim: mhs1Nim,
            kode_mk: `QA2-${runId.toUpperCase()}`,
            kode_tahun_akademik: taKode,
            nama_kelas: 'A',
          },
          {
            nim: 'NIM-FIKTIF-999',
            kode_mk: `QA2-${runId.toUpperCase()}`,
            kode_tahun_akademik: taKode,
            nama_kelas: 'A',
          },
        ],
      }),
    });

    assert.equal(res.status, 200);
    const json = (await res.json()) as {
      data: {
        total: number;
        imported_count: number;
        skipped_count: number;
        errors: Array<{ row_index: number; nim: string; reason: string }>;
      };
    };

    assert.equal(json.data.total, 2);
    assert.equal(json.data.imported_count, 1);
    assert.equal(json.data.errors.length, 1);
    assert.equal(json.data.errors[0].nim, 'NIM-FIKTIF-999');

    // Verify enrollment in DB
    const enrolled = await prisma.enrollment.findFirst({
      where: { kelasId: kelasImportId, status: 'approved' },
    });
    assert.ok(enrolled, 'Enrollment hasil SIADAK import harus berstatus approved di DB');
  });
});
