import 'dotenv/config';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import {
  buildTaCodeAndName,
  explainNimBreakdown,
  formatNimPrefix,
  suggestProdiAbbr,
} from '@mystiepi/shared';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';

describe('CODE-PHASE-3 - Meaningful Auto-Code Generation & Preview', () => {
  const runId = crypto.randomUUID().slice(0, 8);
  let server: http.Server;
  let baseUrl = '';
  let adminToken = '';
  let prodiId = '';
  let taId = '';
  let mkId = '';
  const createdUserIds: string[] = [];

  before(async () => {
    await prisma.$connect();
    const app = createApp();
    server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address();
    assert.ok(addr && typeof addr === 'object');
    baseUrl = `http://127.0.0.1:${addr.port}/api/v1`;

    const loginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        identifier: 'admin.kemahasiswaan@stiepi.ac.id',
        password: 'password123',
      }),
    });
    assert.equal(loginRes.status, 200);
    const loginJson = (await loginRes.json()) as { data: { access_token: string } };
    adminToken = loginJson.data.access_token;

    const prodi = await prisma.programStudi.create({
      data: {
        kodeProdi: `CG${runId.slice(0, 2).toUpperCase()}`,
        namaProdi: `Keuangan Digital ${runId}`,
        jenjang: 'S1',
      },
    });
    prodiId = prodi.id;

    const now = new Date();
    const ta = await prisma.tahunAkademik.create({
      data: {
        kode: `209${runId.slice(0, 2)}`,
        nama: `Ganjil Test ${runId}`,
        krsStartAt: now,
        krsEndAt: new Date(now.getTime() + 7 * 86_400_000),
        isActive: false,
      },
    });
    taId = ta.id;

    const mk = await prisma.mataKuliah.create({
      data: {
        prodiId,
        kodeMk: `CG${runId.slice(0, 2).toUpperCase()}201`,
        namaMk: `Pengantar Keuangan ${runId}`,
        sks: 3,
        semesterPaket: 2,
      },
    });
    mkId = mk.id;
  });

  after(async () => {
    try {
      if (createdUserIds.length > 0) {
        await prisma.activityLog.deleteMany({ where: { entityId: { in: createdUserIds } } });
        await prisma.mahasiswaProfile.deleteMany({ where: { userId: { in: createdUserIds } } });
        await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
      }
      if (mkId) await prisma.mataKuliah.deleteMany({ where: { id: mkId } });
      if (taId) await prisma.tahunAkademik.deleteMany({ where: { id: taId } });
      if (prodiId) await prisma.programStudi.deleteMany({ where: { id: prodiId } });
    } finally {
      server.closeAllConnections?.();
      await new Promise<void>((resolve) => server.close(() => resolve()));
      await prisma.$disconnect();
    }
  });

  it('builds consistent TA, Prodi abbreviation, and NIM breakdown via shared helpers', () => {
    const ta = buildTaCodeAndName(2026, '1');
    assert.equal(ta.kode, '20261');
    assert.equal(ta.nama, 'Ganjil 2026/2027');
    assert.match(ta.breakdown, /2026/);

    assert.equal(suggestProdiAbbr('S1 Manajemen'), 'MNJ');
    assert.equal(suggestProdiAbbr('S1 Bisnis Digital'), 'BID');
    assert.equal(formatNimPrefix(2026, 'S1', '01'), '261101');

    const nimInfo = explainNimBreakdown('261101001', 'MNJ');
    assert.match(nimInfo, /Angkatan 2026/);
    assert.match(nimInfo, /S1/);
    assert.match(nimInfo, /MNJ/);
  });

  it('serves GET /academic/code-preview for nim, mk, kelas, ta, and prodi', async () => {
    const headers = { Authorization: `Bearer ${adminToken}` };

    const nimRes = await fetch(
      `${baseUrl}/academic/code-preview?type=nim&prodi_id=${prodiId}&angkatan=2026`,
      { headers }
    );
    assert.equal(nimRes.status, 200);
    const nimJson = (await nimRes.json()) as { data: { code: string; breakdown: string } };
    assert.match(nimJson.data.code, /^2611\d{5}$/);
    assert.match(nimJson.data.breakdown, /Angkatan 2026/);

    const mkRes = await fetch(
      `${baseUrl}/academic/code-preview?type=mk&prodi_id=${prodiId}&semester_paket=2`,
      { headers }
    );
    assert.equal(mkRes.status, 200);
    const mkJson = (await mkRes.json()) as { data: { code: string; breakdown: string } };
    assert.match(mkJson.data.code, /202$/);

    const kelasRes = await fetch(
      `${baseUrl}/academic/code-preview?type=kelas&mata_kuliah_id=${mkId}&tahun_akademik_id=${taId}`,
      { headers }
    );
    assert.equal(kelasRes.status, 200);
    const kelasJson = (await kelasRes.json()) as { data: { code: string } };
    assert.equal(kelasJson.data.code, 'A');

    const taRes = await fetch(
      `${baseUrl}/academic/code-preview?type=ta&tahun=2027&semester_ke=2`,
      { headers }
    );
    assert.equal(taRes.status, 200);
    const taJson = (await taRes.json()) as { data: { code: string; suggested_name?: string } };
    assert.equal(taJson.data.code, '20272');
    assert.equal(taJson.data.suggested_name, 'Genap 2027/2028');

    const prodiRes = await fetch(
      `${baseUrl}/academic/code-preview?type=prodi&nama_prodi=${encodeURIComponent('Ekonomi Syariah')}`,
      { headers }
    );
    assert.equal(prodiRes.status, 200);
    const prodiJson = (await prodiRes.json()) as { data: { code: string } };
    assert.ok(prodiJson.data.code.length >= 2);
  });

  it('auto-generates meaningful NIM when POST /users/mahasiswa receives nim=AUTO', async () => {
    const res = await fetch(`${baseUrl}/users/mahasiswa`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: `auto-mhs-${runId}@stiepi.test`,
        password: 'Password123!',
        nama_lengkap: 'Auto NIM Student',
        nim: 'AUTO',
        prodi_id: prodiId,
        angkatan: 2026,
      }),
    });
    const bodyText = await res.text();
    assert.equal(res.status, 201, `Expected 201, got ${res.status}: ${bodyText}`);
    const body = JSON.parse(bodyText) as {
      data: { user: { id: string }; profile: { nim: string } };
    };
    createdUserIds.push(body.data.user.id);
    assert.match(body.data.profile.nim, /^2611\d{5}$/);
  });
});
