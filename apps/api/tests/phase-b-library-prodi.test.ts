import 'dotenv/config';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';

function minimalPdf(label: string): Buffer {
  return Buffer.from(`%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\n% ${label}\n%%EOF\n`, 'utf8');
}

async function uploadPdf(
  baseUrl: string,
  token: string,
  category: 'bahan-ajar' | 'public-docs',
  filename: string
): Promise<string> {
  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(minimalPdf(filename))], { type: 'application/pdf' }), filename);
  const res = await fetch(`${baseUrl}/api/v1/storage/upload/${category}`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}` },
    body: form,
  });
  assert.equal(res.status, 201, `Upload ke ${category} gagal (${res.status})`);
  const body = (await res.json()) as { data: { file_url: string } };
  return body.data.file_url;
}

describe('PHASE-B - Perpustakaan Digital UT RBV Prodi Access Control & pubdoc-* Reader', () => {
  const runId = crypto.randomUUID().slice(0, 8);
  let server: http.Server;
  let baseUrl = '';

  let adminToken = '';
  let dosenToken = '';
  let mhsAToken = '';
  let umumToken = '';

  let prodiAId = '';
  let prodiBId = '';
  let mkAId = '';
  let mkBLockedId = '';
  let mkBEnrolledId = '';
  let kelasAId = '';
  let kelasBLockedId = '';
  let kelasBEnrolledId = '';
  let mhsAId = '';

  let bahanAId = '';
  let bahanAUrl = '';
  let bahanBLockedId = '';
  let bahanBLockedUrl = '';

  let pubdocBmpAId = '';
  let pubdocBmpAUrl = '';
  let pubdocBmpBLockedId = '';
  let pubdocBmpBLockedUrl = '';
  let pubdocBmpBEnrolledId = '';
  let pubdocBmpBEnrolledUrl = '';
  let pubdocUmumId = '';
  let pubdocUmumUrl = '';

  const createdUserIds: string[] = [];
  const createdDocIds: string[] = [];
  const createdBahanIds: string[] = [];
  const createdKelasIds: string[] = [];
  const createdMkIds: string[] = [];
  const createdProdiIds: string[] = [];
  const createdFiles: string[] = [];
  let createdTaId: string | null = null;

  before(async () => {
    await prisma.$connect();
    server = http.createServer(createApp());
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address();
    assert.ok(addr && typeof addr !== 'string');
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const login = async (identifier: string, password: string) => {
      const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });
      assert.equal(res.status, 200, `Login ${identifier} gagal`);
      return ((await res.json()) as { data: { access_token: string } }).data.access_token;
    };

    const [admTok, dsnTok, umumRes, foundActiveTa] = await Promise.all([
      login('admin.akademik@stiepi.ac.id', 'password123'),
      login('dosen1@stiepi.ac.id', 'password123'),
      fetch(`${baseUrl}/api/v1/auth/register-public`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          nama_lengkap: `Umum PB ${runId}`,
          email: `umum.pb.${runId}@qa.mystiepi.test`,
          no_hp: '081234560099',
          password: 'Password123!',
        }),
      }),
      prisma.tahunAkademik.findFirst({ where: { isActive: true }, select: { id: true } }),
    ]);

    adminToken = admTok;
    dosenToken = dsnTok;
    assert.equal(umumRes.status, 201);
    const umumJson = (await umumRes.json()) as { data: { access_token: string; user: { id: string } } };
    umumToken = umumJson.data.access_token;
    createdUserIds.push(umumJson.data.user.id);

    const activeTa =
      foundActiveTa ??
      (await (async () => {
        const created = await prisma.tahunAkademik.create({
          data: {
            kode: `PB${runId.slice(0, 6).toUpperCase()}`,
            nama: `Semester Test PB ${runId}`,
            isActive: true,
            krsStartAt: new Date(Date.now() - 86400000),
            krsEndAt: new Date(Date.now() + 86400000 * 30),
          },
          select: { id: true },
        });
        createdTaId = created.id;
        return created;
      })());

    const dosenUser = await prisma.user.findUnique({
      where: { email: 'dosen1@stiepi.ac.id' },
      select: { id: true, dosenProfile: { select: { id: true } } },
    });
    assert.ok(dosenUser?.dosenProfile?.id, 'dosen1 harus punya profil');

    // Buat 2 Prodi terisolasi (Prodi A & Prodi B)
    const createProdi = async (kode: string, nama: string) => {
      const res = await fetch(`${baseUrl}/api/v1/academic/prodi`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ kode_prodi: kode, nama_prodi: nama, jenjang: 'S1' }),
      });
      assert.equal(res.status, 201);
      const id = ((await res.json()) as { data: { id: string } }).data.id;
      createdProdiIds.push(id);
      return id;
    };

    prodiAId = await createProdi(`PA${runId.slice(0, 4).toUpperCase()}`, `Prodi A ${runId}`);
    prodiBId = await createProdi(`PB${runId.slice(0, 4).toUpperCase()}`, `Prodi B ${runId}`);

    // Buat 3 Mata Kuliah: mkA (Prodi A), mkB_locked (Prodi B), mkB_enrolled (Prodi B)
    const createMk = async (prodiId: string, kode: string, nama: string, sem: number) => {
      const res = await fetch(`${baseUrl}/api/v1/academic/mata-kuliah`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ prodi_id: prodiId, kode_mk: kode, nama_mk: nama, sks: 3, semester_paket: sem }),
      });
      assert.equal(res.status, 201);
      const id = ((await res.json()) as { data: { id: string } }).data.id;
      createdMkIds.push(id);
      return id;
    };

    mkAId = await createMk(prodiAId, `MKA${runId.slice(0, 4).toUpperCase()}`, `Ekonomi A ${runId}`, 1);
    mkBLockedId = await createMk(prodiBId, `MKB${runId.slice(0, 4).toUpperCase()}`, `Akuntansi Terkunci ${runId}`, 2);
    mkBEnrolledId = await createMk(prodiBId, `MKC${runId.slice(0, 4).toUpperCase()}`, `Akuntansi KRS ${runId}`, 3);

    // Buat Mahasiswa di Prodi A
    const mhsEmail = `mhs.pb.${runId}@qa.mystiepi.test`;
    const mhsRes = await fetch(`${baseUrl}/api/v1/users/mahasiswa`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        email: mhsEmail,
        nama_lengkap: `Mahasiswa PB ${runId}`,
        password: 'Password123!',
        nim: `88${Date.now().toString().slice(-7)}`,
        prodi_id: prodiAId,
        angkatan: 2026,
      }),
    });
    assert.equal(mhsRes.status, 201);
    const mhsData = (await mhsRes.json()) as { data: { user: { id: string }; profile: { id: string } } };
    createdUserIds.push(mhsData.data.user.id);
    mhsAId = mhsData.data.profile.id;
    mhsAToken = await login(mhsEmail, 'Password123!');

    // Buat Kelas untuk masing-masing MK
    const createKelas = async (mkId: string, kode: string) => {
      const k = await prisma.kelasKuliah.create({
        data: {
          mataKuliahId: mkId,
          tahunAkademikId: activeTa.id,
          dosenId: dosenUser.dosenProfile!.id,
          namaKelas: `Kelas ${kode}`,
          kuota: 40,
          isActive: true,
        },
        select: { id: true },
      });
      createdKelasIds.push(k.id);
      return k.id;
    };

    kelasAId = await createKelas(mkAId, `KLA-${runId.slice(0, 4)}`);
    kelasBLockedId = await createKelas(mkBLockedId, `KLB-${runId.slice(0, 4)}`);
    kelasBEnrolledId = await createKelas(mkBEnrolledId, `KLC-${runId.slice(0, 4)}`);

    // Daftarkan mhsA pada kelasBEnrolled (KRS approved + ikutTuton: true)
    await prisma.enrollment.create({
      data: {
        mahasiswaId: mhsAId,
        kelasId: kelasBEnrolledId,
        status: 'approved',
        ikutTuton: true,
      },
    });

    // Upload file & buat 2 BahanAjar master + 4 PublicDocument
    bahanAUrl = await uploadPdf(baseUrl, dosenToken, 'bahan-ajar', `pb-bahan-a-${runId}.pdf`);
    bahanBLockedUrl = await uploadPdf(baseUrl, dosenToken, 'bahan-ajar', `pb-bahan-b-${runId}.pdf`);
    pubdocBmpAUrl = await uploadPdf(baseUrl, adminToken, 'public-docs', `pb-bmp-a-${runId}.pdf`);
    pubdocBmpBLockedUrl = await uploadPdf(baseUrl, adminToken, 'public-docs', `pb-bmp-b-locked-${runId}.pdf`);
    pubdocBmpBEnrolledUrl = await uploadPdf(baseUrl, adminToken, 'public-docs', `pb-bmp-b-enr-${runId}.pdf`);
    pubdocUmumUrl = await uploadPdf(baseUrl, adminToken, 'public-docs', `pb-umum-${runId}.pdf`);

    for (const url of [
      bahanAUrl,
      bahanBLockedUrl,
      pubdocBmpAUrl,
      pubdocBmpBLockedUrl,
      pubdocBmpBEnrolledUrl,
      pubdocUmumUrl,
    ]) {
      createdFiles.push(path.resolve(process.cwd(), 'uploads', url.replace(/^\/api\/v1\/storage\/files\//, '')));
    }

    const createBahanMaster = async (mkId: string, judul: string, url: string) => {
      const b = await prisma.bahanAjar.create({
        data: {
          mataKuliahId: mkId,
          uploadedById: dosenUser.id,
          judul,
          tipe: 'pdf',
          fileUrl: url,
          isLibraryMaster: true,
        },
        select: { id: true },
      });
      createdBahanIds.push(b.id);
      return b.id;
    };

    bahanAId = await createBahanMaster(mkAId, `BMP Internal Prodi A ${runId}`, bahanAUrl);
    bahanBLockedId = await createBahanMaster(mkBLockedId, `BMP Internal Prodi B Locked ${runId}`, bahanBLockedUrl);

    const createPubDoc = async (payload: Record<string, unknown>) => {
      const res = await fetch(`${baseUrl}/api/v1/public-docs/documents`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
        body: JSON.stringify(payload),
      });
      assert.equal(res.status, 201);
      const id = ((await res.json()) as { data: { id: string } }).data.id;
      createdDocIds.push(id);
      return `pubdoc-${id}`;
    };

    pubdocBmpAId = await createPubDoc({
      kategori: 'EBOOK_UMUM',
      judul: `BMP Resmi Prodi A ${runId}`,
      file_url: pubdocBmpAUrl,
      kode_bahan_ajar: `BMPA${runId.slice(0, 4).toUpperCase()}`,
      edisi: 'Edisi 2',
      jumlah_modul: 6,
      mata_kuliah_ids: [mkAId],
      is_published: true,
    });

    pubdocBmpBLockedId = await createPubDoc({
      kategori: 'EBOOK_UMUM',
      judul: `BMP Resmi Prodi B Locked ${runId}`,
      file_url: pubdocBmpBLockedUrl,
      kode_bahan_ajar: `BMPB${runId.slice(0, 4).toUpperCase()}`,
      edisi: 'Edisi 3',
      jumlah_modul: 9,
      mata_kuliah_ids: [mkBLockedId],
      is_published: true,
    });

    pubdocBmpBEnrolledId = await createPubDoc({
      kategori: 'EBOOK_UMUM',
      judul: `BMP Resmi Prodi B Enrolled ${runId}`,
      file_url: pubdocBmpBEnrolledUrl,
      kode_bahan_ajar: `BMPC${runId.slice(0, 4).toUpperCase()}`,
      edisi: 'Edisi 1',
      jumlah_modul: 8,
      mata_kuliah_ids: [mkBEnrolledId],
      is_published: true,
    });

    pubdocUmumId = await createPubDoc({
      kategori: 'EBOOK_UMUM',
      judul: `E-Book Umum PB ${runId}`,
      file_url: pubdocUmumUrl,
      is_published: true,
    });
  });

  after(async () => {
    for (const id of createdBahanIds) {
      await prisma.bahanAjar.deleteMany({ where: { id } }).catch(() => null);
    }
    for (const id of createdDocIds) {
      await prisma.publicDocument.deleteMany({ where: { id } }).catch(() => null);
    }
    for (const id of createdKelasIds) {
      await prisma.enrollment.deleteMany({ where: { kelasId: id } }).catch(() => null);
      await prisma.kelasKuliah.deleteMany({ where: { id } }).catch(() => null);
    }
    for (const id of createdMkIds) {
      await prisma.mataKuliah.deleteMany({ where: { id } }).catch(() => null);
    }
    for (const id of createdUserIds) {
      await prisma.activityLog.deleteMany({ where: { userId: id } }).catch(() => null);
      await prisma.user.deleteMany({ where: { id } }).catch(() => null);
    }
    for (const id of createdProdiIds) {
      await prisma.programStudi.deleteMany({ where: { id } }).catch(() => null);
    }
    if (createdTaId) {
      await prisma.tahunAkademik.deleteMany({ where: { id: createdTaId } }).catch(() => null);
    }
    for (const filePath of createdFiles) {
      await fs.unlink(filePath).catch(() => null);
    }
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('menghitung inMyProdi, isEnrolled, canRead, dan filter scope=account (prodi vs krs) dengan benar untuk mahasiswa', async () => {
    const resAll = await fetch(`${baseUrl}/api/v1/public-docs/library`, {
      headers: { authorization: `Bearer ${mhsAToken}` },
    });
    assert.equal(resAll.status, 200);
    const bodyAll = (await resAll.json()) as {
      data: Array<{
        id: string;
        canRead: boolean;
        inMyProdi?: boolean;
        inMyKrs: boolean;
        viewCount: number;
      }>;
    };

    const map = new Map(bodyAll.data.map((item) => [item.id, item]));
    assert.equal(map.get(bahanAId)?.inMyProdi, true);
    assert.equal(map.get(bahanAId)?.canRead, true);

    assert.equal(map.get(pubdocBmpAId)?.inMyProdi, true);
    assert.equal(map.get(pubdocBmpAId)?.canRead, true);

    assert.equal(map.get(bahanBLockedId)?.inMyProdi, false);
    assert.equal(map.get(bahanBLockedId)?.canRead, false);

    assert.equal(map.get(pubdocBmpBLockedId)?.inMyProdi, false);
    assert.equal(map.get(pubdocBmpBLockedId)?.canRead, false);

    assert.equal(map.get(pubdocBmpBEnrolledId)?.inMyProdi, false);
    assert.equal(map.get(pubdocBmpBEnrolledId)?.inMyKrs, true);
    assert.equal(map.get(pubdocBmpBEnrolledId)?.canRead, true);

    const resProdi = await fetch(`${baseUrl}/api/v1/public-docs/library?scope=account&account_mode=prodi`, {
      headers: { authorization: `Bearer ${mhsAToken}` },
    });
    assert.equal(resProdi.status, 200);
    const prodiIdsSet = new Set(
      ((await resProdi.json()) as { data: Array<{ id: string }> }).data.map((i) => i.id)
    );
    assert.equal(prodiIdsSet.has(bahanAId), true);
    assert.equal(prodiIdsSet.has(pubdocBmpAId), true);
    assert.equal(prodiIdsSet.has(pubdocBmpBLockedId), false);

    const resKrs = await fetch(`${baseUrl}/api/v1/public-docs/library?scope=account&account_mode=krs`, {
      headers: { authorization: `Bearer ${mhsAToken}` },
    });
    assert.equal(resKrs.status, 200);
    const krsIdsSet = new Set(
      ((await resKrs.json()) as { data: Array<{ id: string }> }).data.map((i) => i.id)
    );
    assert.equal(krsIdsSet.has(pubdocBmpBEnrolledId), true);
    assert.equal(krsIdsSet.has(pubdocBmpBLockedId), false);
  });

  it('memblokir mahasiswa lintas-prodi tanpa KRS pada /open, /file, dan direct storage download (403)', async () => {
    const blockedIds = [bahanBLockedId, pubdocBmpBLockedId];
    for (const id of blockedIds) {
      const openRes = await fetch(`${baseUrl}/api/v1/public-docs/library/${id}/open`, {
        method: 'POST',
        headers: { authorization: `Bearer ${mhsAToken}` },
      });
      assert.equal(openRes.status, 403, `POST /open untuk ${id} harus 403 bagi mhs lintas prodi`);

      const fileRes = await fetch(`${baseUrl}/api/v1/public-docs/library/${id}/file`, {
        headers: { authorization: `Bearer ${mhsAToken}` },
      });
      assert.equal(fileRes.status, 403, `GET /file untuk ${id} harus 403 bagi mhs lintas prodi`);
    }

    const storageBahanBlocked = await fetch(`${baseUrl}${bahanBLockedUrl}`, {
      headers: { authorization: `Bearer ${mhsAToken}` },
    });
    assert.equal(storageBahanBlocked.status, 403);

    const storageBmpBlocked = await fetch(`${baseUrl}${pubdocBmpBLockedUrl}`, {
      headers: { authorization: `Bearer ${mhsAToken}` },
    });
    assert.equal(storageBmpBlocked.status, 403);
  });

  it('mengizinkan mahasiswa prodi sendiri & KRS lintas-prodi membaca pubdoc-* dan menambah viewCount', async () => {
    const beforeList = await fetch(`${baseUrl}/api/v1/public-docs/library`, {
      headers: { authorization: `Bearer ${mhsAToken}` },
    });
    const beforeItem = ((await beforeList.json()) as { data: Array<{ id: string; viewCount: number }> }).data.find(
      (i) => i.id === pubdocBmpAId
    );
    assert.equal(beforeItem?.viewCount, 0);

    for (const id of [bahanAId, pubdocBmpAId, pubdocBmpBEnrolledId]) {
      const openRes = await fetch(`${baseUrl}/api/v1/public-docs/library/${id}/open`, {
        method: 'POST',
        headers: { authorization: `Bearer ${mhsAToken}` },
      });
      assert.equal(openRes.status, 200, `POST /open untuk ${id} harus 200`);
    }

    const fileRes = await fetch(`${baseUrl}/api/v1/public-docs/library/${pubdocBmpAId}/file`, {
      headers: { authorization: `Bearer ${mhsAToken}` },
    });
    assert.equal(fileRes.status, 200);
    assert.equal(fileRes.headers.get('content-type'), 'application/pdf');

    const afterList = await fetch(`${baseUrl}/api/v1/public-docs/library`, {
      headers: { authorization: `Bearer ${mhsAToken}` },
    });
    const afterItem = ((await afterList.json()) as { data: Array<{ id: string; viewCount: number }> }).data.find(
      (i) => i.id === pubdocBmpAId
    );
    assert.ok((afterItem?.viewCount ?? 0) >= 1, 'viewCount pubdoc-* harus bertambah setelah /open');
  });

  it('menolak peserta_umum & tamu pada pubdoc-* BMP tetapi mengizinkan EBOOK_UMUM', async () => {
    const umumBmpOpen = await fetch(`${baseUrl}/api/v1/public-docs/library/${pubdocBmpAId}/open`, {
      method: 'POST',
      headers: { authorization: `Bearer ${umumToken}` },
    });
    assert.equal(umumBmpOpen.status, 403);

    const umumBmpStorage = await fetch(`${baseUrl}${pubdocBmpAUrl}`, {
      headers: { authorization: `Bearer ${umumToken}` },
    });
    assert.equal(umumBmpStorage.status, 403);

    const guestBmpOpen = await fetch(`${baseUrl}/api/v1/public-docs/library/${pubdocBmpAId}/open`, {
      method: 'POST',
    });
    assert.equal(guestBmpOpen.status, 401);

    const guestUmumList = await fetch(`${baseUrl}/api/v1/public-docs/documents?kategori=EBOOK_UMUM`);
    assert.equal(guestUmumList.status, 200);
    const guestUmumListJson = (await guestUmumList.json()) as { data: Array<{ id: string }> };
    assert.ok(guestUmumListJson.data.some((d) => `pubdoc-${d.id}` === pubdocUmumId));

    const guestUmumFile = await fetch(`${baseUrl}${pubdocUmumUrl}`);
    assert.equal(guestUmumFile.status, 200);
  });

  it('WAVE2-B: menyimpan, mengambil, dan menegakkan ownership pada LibraryAnnotation', async () => {
    const unauthList = await fetch(`${baseUrl}/api/v1/public-docs/library/${pubdocBmpAId}/annotations`);
    assert.equal(unauthList.status, 401);

    const createBookmark = await fetch(
      `${baseUrl}/api/v1/public-docs/library/${pubdocBmpAId}/annotations`,
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${mhsAToken}`,
        },
        body: JSON.stringify({ page_number: 3, kind: 'BOOKMARK', note_text: 'Bookmark Hal 3' }),
      }
    );
    assert.equal(createBookmark.status, 201);

    const createNote = await fetch(
      `${baseUrl}/api/v1/public-docs/library/${pubdocBmpAId}/annotations`,
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${mhsAToken}`,
        },
        body: JSON.stringify({ page_number: 5, kind: 'NOTE', note_text: 'Ringkasan modul 1' }),
      }
    );
    assert.equal(createNote.status, 201);
    const noteJson = (await createNote.json()) as { data: { id: string } };

    const listOwn = await fetch(`${baseUrl}/api/v1/public-docs/library/${pubdocBmpAId}/annotations`, {
      headers: { authorization: `Bearer ${mhsAToken}` },
    });
    assert.equal(listOwn.status, 200);
    const listOwnJson = (await listOwn.json()) as { data: Array<{ id: string; kind: string }> };
    assert.ok(listOwnJson.data.some((a) => a.id === noteJson.data.id && a.kind === 'NOTE'));

    const deleteOther = await fetch(
      `${baseUrl}/api/v1/public-docs/library/annotations/${noteJson.data.id}`,
      {
        method: 'DELETE',
        headers: { authorization: `Bearer ${umumToken}` },
      }
    );
    assert.equal(deleteOther.status, 403);

    const deleteOwn = await fetch(
      `${baseUrl}/api/v1/public-docs/library/annotations/${noteJson.data.id}`,
      {
        method: 'DELETE',
        headers: { authorization: `Bearer ${mhsAToken}` },
      }
    );
    assert.equal(deleteOwn.status, 200);
  });
});
