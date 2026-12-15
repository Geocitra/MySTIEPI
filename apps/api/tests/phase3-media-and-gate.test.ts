import 'dotenv/config';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { signTokenPair } from '../src/modules/auth/auth.helpers.js';

function minimalMp4Buffer(): Buffer {
  // Minimal ISO Base Media File Format header: size(4) + 'ftyp' + 'isom' + padding
  return Buffer.from([
    0x00, 0x00, 0x00, 0x18,
    0x66, 0x74, 0x79, 0x70, // 'ftyp'
    0x69, 0x73, 0x6f, 0x6d, // 'isom'
    0x00, 0x00, 0x02, 0x00,
    0x69, 0x73, 0x6f, 0x6d,
    0x6d, 0x70, 0x34, 0x31,
  ]);
}

describe('PHASE-3 - Video Upload (MP4 + HTTP 206 Range), Video Embed & BahanAjar Edit/Delete', () => {
  const runId = crypto.randomUUID().slice(0, 8);
  let server: http.Server;
  let baseUrl = '';

  let dosenAToken = '';
  let dosenBToken = '';
  let dosenAUserId = '';
  let dosenBUserId = '';
  let prodiId = '';
  let taId = '';
  let mkId = '';
  let dosenAId = '';
  let dosenBId = '';
  let kelasId = '';
  let sesiId = '';
  const uploadedFiles: string[] = [];

  before(async () => {
    const app = createApp();
    server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    assert.ok(addr && typeof addr === 'object');
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const [uA, uB] = await Promise.all([
      prisma.user.create({
        data: {
          email: `p3-dosenA-${runId}@stiepi.test`,
          passwordHash: 'hash',
          namaLengkap: 'Dosen A P3',
          primaryRole: 'dosen',
        },
      }),
      prisma.user.create({
        data: {
          email: `p3-dosenB-${runId}@stiepi.test`,
          passwordHash: 'hash',
          namaLengkap: 'Dosen B P3',
          primaryRole: 'dosen',
        },
      }),
    ]);
    dosenAUserId = uA.id;
    dosenBUserId = uB.id;
    dosenAToken = signTokenPair(dosenAUserId, 'dosen').pair.accessToken;
    dosenBToken = signTokenPair(dosenBUserId, 'dosen').pair.accessToken;

    const prodi = await prisma.programStudi.create({
      data: {
        kodeProdi: `P3${runId.slice(0, 4).toUpperCase()}`,
        namaProdi: `Prodi P3 ${runId}`,
        jenjang: 'S1',
        fakultas: 'Ekonomi',
      },
    });
    prodiId = prodi.id;

    const ta = await prisma.tahunAkademik.create({
      data: {
        kode: `P3${runId.slice(0, 6)}`,
        nama: `Semester P3 ${runId}`,
        krsStartAt: new Date(Date.now() - 86400_000),
        krsEndAt: new Date(Date.now() + 86400_000 * 30),
        isActive: false,
      },
    });
    taId = ta.id;

    const [dA, dB, mk] = await Promise.all([
      prisma.dosenProfile.create({
        data: { user: { connect: { id: dosenAUserId } }, prodi: { connect: { id: prodiId } }, nidn: `NIDNP3A-${runId}` },
      }),
      prisma.dosenProfile.create({
        data: { user: { connect: { id: dosenBUserId } }, prodi: { connect: { id: prodiId } }, nidn: `NIDNP3B-${runId}` },
      }),
      prisma.mataKuliah.create({
        data: { kodeMk: `MKP3-${runId}`, namaMk: 'MK Phase 3', sks: 3, semesterPaket: 1, prodi: { connect: { id: prodiId } } },
      }),
    ]);
    dosenAId = dA.id;
    dosenBId = dB.id;
    mkId = mk.id;

    const kelas = await prisma.kelasKuliah.create({
      data: {
        mataKuliahId: mkId,
        tahunAkademikId: taId,
        dosenId: dosenAId,
        namaKelas: 'A',
        kuota: 40,
        bobotPresensi: 10,
        bobotTugas: 20,
        bobotUts: 30,
        bobotUas: 40,
      },
    });
    kelasId = kelas.id;

    const sesi = await prisma.sesiKuliah.create({
      data: { kelasId, pertemuanKe: 1, judul: 'Sesi 1 Video', deliveryMode: 'ONLINE_ASYNC' },
    });
    sesiId = sesi.id;
  });

  after(async () => {
    if (server) await new Promise<void>((resolve) => server.close(() => resolve()));
    for (const fileUrl of uploadedFiles) {
      const name = fileUrl.split('/').pop();
      if (name) {
        await fs.rm(path.resolve(process.cwd(), 'storage', 'bahan-ajar', name), { force: true });
      }
    }
    if (kelasId) {
      await prisma.bahanAjar.deleteMany({ where: { mataKuliahId: mkId } });
      await prisma.sesiKuliah.deleteMany({ where: { kelasId } });
      await prisma.kelasKuliah.deleteMany({ where: { id: kelasId } });
    }
    if (taId) await prisma.tahunAkademik.deleteMany({ where: { id: taId } });
    const dIds = [dosenAId, dosenBId].filter(Boolean);
    if (dIds.length > 0) await prisma.dosenProfile.deleteMany({ where: { id: { in: dIds } } });
    if (prodiId) {
      await prisma.mataKuliah.deleteMany({ where: { prodiId } });
      await prisma.programStudi.deleteMany({ where: { id: prodiId } });
    }
    await prisma.activityLog.deleteMany({ where: { user: { email: { contains: runId } } } });
    await prisma.user.deleteMany({ where: { email: { contains: runId } } });
  });

  it('uploads MP4 with magic bytes validation, rejects spoofed MP4, and serves HTTP 206 Partial Content', async () => {
    // 1. Spoofed MP4 rejected
    const spoofForm = new FormData();
    spoofForm.append(
      'file',
      new Blob([new Uint8Array(Buffer.from('NOT_AN_MP4_FILE'))], { type: 'video/mp4' }),
      'fake.mp4'
    );
    const spoofRes = await fetch(`${baseUrl}/api/v1/storage/upload/bahan-ajar`, {
      method: 'POST',
      headers: { authorization: `Bearer ${dosenAToken}` },
      body: spoofForm,
    });
    assert.equal(spoofRes.status, 400);

    // 2. Valid MP4 uploaded
    const mp4Buf = minimalMp4Buffer();
    const okForm = new FormData();
    okForm.append('file', new Blob([new Uint8Array(mp4Buf)], { type: 'video/mp4' }), 'kuliah.mp4');
    const okRes = await fetch(`${baseUrl}/api/v1/storage/upload/bahan-ajar`, {
      method: 'POST',
      headers: { authorization: `Bearer ${dosenAToken}` },
      body: okForm,
    });
    assert.equal(okRes.status, 201);
    const okBody = (await okRes.json()) as { data: { file_url: string } };
    uploadedFiles.push(okBody.data.file_url);
    assert.ok(okBody.data.file_url.endsWith('.mp4'));

    // 3. HTTP 206 Range streaming
    const rangeRes = await fetch(`${baseUrl}${okBody.data.file_url}`, {
      headers: {
        authorization: `Bearer ${dosenAToken}`,
        range: 'bytes=0-7',
      },
    });
    assert.equal(rangeRes.status, 206);
    assert.equal(rangeRes.headers.get('accept-ranges'), 'bytes');
    assert.equal(rangeRes.headers.get('content-range'), `bytes 0-7/${mp4Buf.length}`);
    const chunk = Buffer.from(await rangeRes.arrayBuffer());
    assert.equal(chunk.length, 8);
  });

  it('supports creating YouTube embed video, updating BahanAjar, enforcing 403 ownership, and deleting BahanAjar', async () => {
    const createRes = await fetch(`${baseUrl}/api/v1/learning/bahan-ajar`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${dosenAToken}` },
      body: JSON.stringify({
        mata_kuliah_id: mkId,
        sesi_id: sesiId,
        judul: 'Video Pengantar Ekonomi',
        tipe: 'video',
        file_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        is_library_master: false,
      }),
    });
    assert.equal(createRes.status, 201);
    const bahanId = ((await createRes.json()) as { data: { id: string } }).data.id;

    // Other lecturer cannot edit or delete
    const forbidPatch = await fetch(`${baseUrl}/api/v1/learning/bahan-ajar/${bahanId}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${dosenBToken}` },
      body: JSON.stringify({ judul: 'Dibajak' }),
    });
    assert.equal(forbidPatch.status, 403);

    // Owner updates title
    const okPatch = await fetch(`${baseUrl}/api/v1/learning/bahan-ajar/${bahanId}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${dosenAToken}` },
      body: JSON.stringify({ judul: 'Video Pengantar Ekonomi (Revisi)' }),
    });
    assert.equal(okPatch.status, 200);
    const patchBody = (await okPatch.json()) as { data: { judul: string } };
    assert.equal(patchBody.data.judul, 'Video Pengantar Ekonomi (Revisi)');

    // Owner deletes
    const okDel = await fetch(`${baseUrl}/api/v1/learning/bahan-ajar/${bahanId}`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${dosenAToken}` },
    });
    assert.equal(okDel.status, 200);
  });
});
