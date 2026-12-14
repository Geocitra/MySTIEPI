import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';

const RUN_ID = Date.now().toString(36);

describe('Phase 4 - Full 8-Semester LKAM (LL/BL, I/N/PI, **, 7-Row Summary, PDF) & Perpustakaan My Books', () => {
  let server: http.Server;
  let baseUrl = '';
  let adminToken = '';
  let dosenToken = '';
  let mhsToken = '';
  let otherMhsToken = '';

  let prodiId = '';
  let taId = '';
  let mkSem1Id = '';
  let mkSem2Id = '';
  let mkSem5Id = '';
  let kelas1Id = '';
  let kelas2Id = '';
  let docBmpId = '';

  let prevActiveTaId: string | null = null;
  const createdUserIds: string[] = [];

  before(async () => {
    const app = createApp();
    server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address();
    assert.ok(addr && typeof addr !== 'string');
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const [prevTa, adminRes] = await Promise.all([
      prisma.tahunAkademik.findFirst({ where: { isActive: true }, select: { id: true } }),
      fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          identifier: 'admin.akademik@stiepi.ac.id',
          password: 'password123',
        }),
      }),
    ]);
    prevActiveTaId = prevTa?.id ?? null;
    assert.equal(adminRes.status, 200);
    adminToken = ((await adminRes.json()) as { data: { access_token: string } }).data.access_token;

    // Isolated Prodi so curriculum counts 1..8 are deterministic in test
    const prodiRes = await fetch(`${baseUrl}/api/v1/academic/prodi`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        kode_prodi: `P4${RUN_ID.slice(-4).toUpperCase()}`,
        nama_prodi: `Prodi LKAM P4 ${RUN_ID}`,
        jenjang: 'S1',
      }),
    });
    assert.equal(prodiRes.status, 201);
    prodiId = ((await prodiRes.json()) as { data: { id: string } }).data.id;

    const dosenEmail = `p4.dsn.${RUN_ID}@qa.test`;
    const mhsEmail = `p4.mhs.${RUN_ID}@qa.test`;
    const otherEmail = `p4.oth.${RUN_ID}@qa.test`;

    const dCreate = await fetch(`${baseUrl}/api/v1/users/dosen`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        email: dosenEmail,
        nama_lengkap: `Dosen P4 ${RUN_ID}`,
        password: 'Password123!',
        nidn: `94${Date.now().toString().slice(-7)}`,
        prodi_id: prodiId,
      }),
    });
    assert.equal(dCreate.status, 201);
    const dData = (await dCreate.json()) as {
      data: { user: { id: string }; profile: { id: string } };
    };
    createdUserIds.push(dData.data.user.id);

    const [mCreate, oCreate] = await Promise.all([
      fetch(`${baseUrl}/api/v1/users/mahasiswa`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({
          email: mhsEmail,
          nama_lengkap: `Mhs P4 ${RUN_ID}`,
          password: 'Password123!',
          nim: `41${Date.now().toString().slice(-7)}`,
          prodi_id: prodiId,
          angkatan: 2026,
          dosen_pa_id: dData.data.profile.id,
        }),
      }),
      fetch(`${baseUrl}/api/v1/users/mahasiswa`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({
          email: otherEmail,
          nama_lengkap: `Other P4 ${RUN_ID}`,
          password: 'Password123!',
          nim: `42${Date.now().toString().slice(-7)}`,
          prodi_id: prodiId,
          angkatan: 2026,
          dosen_pa_id: dData.data.profile.id,
        }),
      }),
    ]);
    assert.equal(mCreate.status, 201);
    assert.equal(oCreate.status, 201);
    const mData = (await mCreate.json()) as {
      data: { user: { id: string }; profile: { id: string } };
    };
    const oData = (await oCreate.json()) as {
      data: { user: { id: string }; profile: { id: string } };
    };
    createdUserIds.push(mData.data.user.id, oData.data.user.id);

    const [dLog, mLog, oLog] = await Promise.all([
      fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ identifier: dosenEmail, password: 'Password123!' }),
      }),
      fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ identifier: mhsEmail, password: 'Password123!' }),
      }),
      fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ identifier: otherEmail, password: 'Password123!' }),
      }),
    ]);
    dosenToken = ((await dLog.json()) as { data: { access_token: string } }).data.access_token;
    mhsToken = ((await mLog.json()) as { data: { access_token: string } }).data.access_token;
    otherMhsToken = ((await oLog.json()) as { data: { access_token: string } }).data.access_token;

    // Create TA + 3 MK across Semester 1, 2, 5 with INTI / NON_INTI / PILIHAN & kode_setara_lama
    const taRes = await fetch(`${baseUrl}/api/v1/academic/tahun-akademik`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        kode: String(Math.floor(50000 + Math.random() * 19000)),
        nama: `Masa P4 ${RUN_ID}`,
        is_active: true,
        krs_start_at: new Date(Date.now() - 86400_000).toISOString(),
        krs_end_at: new Date(Date.now() + 86400_000 * 7).toISOString(),
      }),
    });
    assert.equal(taRes.status, 201);
    taId = ((await taRes.json()) as { data: { id: string } }).data.id;

    const mkPayloads = [
      {
        prodi_id: prodiId,
        kode_mk: `P4A-${RUN_ID.slice(-4)}`,
        nama_mk: 'Pengantar Ekonomi UT',
        sks: 3,
        semester_paket: 1,
        kategori_mk: 'INTI',
        kode_setara_lama: 'EKMA4111',
      },
      {
        prodi_id: prodiId,
        kode_mk: `P4B-${RUN_ID.slice(-4)}`,
        nama_mk: 'Hukum Bisnis Terapan',
        sks: 3,
        semester_paket: 2,
        kategori_mk: 'NON_INTI',
      },
      {
        prodi_id: prodiId,
        kode_mk: `P4C-${RUN_ID.slice(-4)}`,
        nama_mk: 'Analisis Pasar Modal Pilihan',
        sks: 2,
        semester_paket: 5,
        kategori_mk: 'PILIHAN',
      },
    ];
    for (const [idx, payload] of mkPayloads.entries()) {
      const mkRes = await fetch(`${baseUrl}/api/v1/academic/mata-kuliah`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
        body: JSON.stringify(payload),
      });
      assert.equal(mkRes.status, 201);
      const id = ((await mkRes.json()) as { data: { id: string } }).data.id;
      if (idx === 0) mkSem1Id = id;
      if (idx === 1) mkSem2Id = id;
      if (idx === 2) mkSem5Id = id;
    }

    // Create 2 classes & enroll mhs in both (finalized pass for Sem 1, finalized fail for Sem 2)
    for (const [idx, mkId] of [mkSem1Id, mkSem2Id].entries()) {
      const kRes = await fetch(`${baseUrl}/api/v1/academic/kelas`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({
          mata_kuliah_id: mkId,
          tahun_akademik_id: taId,
          dosen_id: dData.data.profile.id,
          nama_kelas: `A${idx + 1}`,
          kuota: 30,
        }),
      });
      assert.equal(kRes.status, 201);
      const kid = ((await kRes.json()) as { data: { id: string } }).data.id;
      if (idx === 0) kelas1Id = kid;
      if (idx === 1) kelas2Id = kid;

      const enrRes = await fetch(`${baseUrl}/api/v1/academic/krs/enroll`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ kelas_id: kid, mahasiswa_id: mData.data.profile.id }),
      });
      assert.equal(enrRes.status, 201);
      const enrId = ((await enrRes.json()) as { data: { id: string } }).data.id;

      // Grade & finalize: MK1 -> A (lulus), MK2 -> D (tidak lulus)
      const nRes = await fetch(`${baseUrl}/api/v1/grading/enrollments/${enrId}/nilai`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${dosenToken}` },
        body: JSON.stringify(
          idx === 0
            ? { skor_presensi: 90, skor_tugas: 90, skor_uts: 88, skor_uas: 90 }
            : { skor_presensi: 50, skor_tugas: 50, skor_uts: 45, skor_uas: 50 }
        ),
      });
      assert.equal(nRes.status, 200);
      const nilaiId = ((await nRes.json()) as { data: { id: string } }).data.id;

      const fRes = await fetch(`${baseUrl}/api/v1/grading/nilai/${nilaiId}/finalize`, {
        method: 'PATCH',
        headers: { authorization: `Bearer ${dosenToken}` },
      });
      assert.equal(fRes.status, 200);
    }

    // Create BMP PublicDocument linked to mkSem1Id with UT metadata + Tinjauan/Daftar Isi
    const docRes = await fetch(`${baseUrl}/api/v1/public-docs/documents`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        kategori: 'EBOOK_UMUM',
        judul: `BMP Pengantar Ekonomi ${RUN_ID}`,
        deskripsi: 'Buku Materi Pokok UT Terintegrasi KRS',
        file_url: '/library/ekonomi-p4.pdf',
        kode_bahan_ajar: `EKMA4111-${RUN_ID.slice(-4)}`,
        edisi: 'Edisi 3',
        jumlah_modul: 9,
        isbn: '978-602-392-001-1',
        tinjauan_url: '/library/tinjauan-ekma4111.pdf',
        daftar_isi_url: '/library/daftar-isi-ekma4111.pdf',
        mata_kuliah_ids: [mkSem1Id],
        is_published: true,
      }),
    });
    assert.equal(docRes.status, 201);
    docBmpId = ((await docRes.json()) as { data: { id: string } }).data.id;
  });

  after(async () => {
    try {
      if (prevActiveTaId) {
        await prisma.tahunAkademik.update({
          where: { id: prevActiveTaId },
          data: { isActive: true },
        });
      }
      if (docBmpId) {
        await prisma.mataKuliahDocument.deleteMany({ where: { publicDocumentId: docBmpId } });
        await prisma.publicDocument.deleteMany({ where: { id: docBmpId } });
      }
      const kelasIds = [kelas1Id, kelas2Id].filter(Boolean);
      if (kelasIds.length > 0) {
        await prisma.nilaiAkhir.deleteMany({ where: { enrollment: { kelasId: { in: kelasIds } } } });
        await prisma.enrollment.deleteMany({ where: { kelasId: { in: kelasIds } } });
        await prisma.discussion.deleteMany({ where: { kelasId: { in: kelasIds } } });
        await prisma.kelasKuliah.deleteMany({ where: { id: { in: kelasIds } } });
      }
      const mkIds = [mkSem1Id, mkSem2Id, mkSem5Id].filter(Boolean);
      if (mkIds.length > 0) {
        await prisma.mataKuliah.deleteMany({ where: { id: { in: mkIds } } });
      }
      if (taId) await prisma.tahunAkademik.deleteMany({ where: { id: taId } });
      if (createdUserIds.length > 0) {
        await prisma.activityLog.deleteMany({ where: { userId: { in: createdUserIds } } });
        await prisma.mahasiswaProfile.deleteMany({ where: { userId: { in: createdUserIds } } });
        await prisma.dosenProfile.deleteMany({ where: { userId: { in: createdUserIds } } });
        await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
      }
      if (prodiId) await prisma.programStudi.deleteMany({ where: { id: prodiId } });
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it('returns 8-semester curriculum grouping (LL/BL, I/N/PI, **) + 7-row summary + valid multi-page LKAM %PDF', async () => {
    const lkamRes = await fetch(`${baseUrl}/api/v1/grading/lkam/me`, {
      headers: { authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(lkamRes.status, 200);
    const lkamBody = (
      await lkamRes.json()
    ) as {
      data: {
        semesters: Array<{
          semester: number;
          courses: Array<{
            kode_mk: string;
            status_mk: string;
            has_double_star: boolean;
            ket: 'LL' | 'BL';
            mutu: number;
          }>;
        }>;
        seven_row_summary: Array<{ no: number; label: string; value: number | string }>;
        transkrip: Array<{ kode_mk: string }>;
      };
    };

    assert.equal(lkamBody.data.semesters.length, 8);
    assert.equal(lkamBody.data.seven_row_summary.length, 7);
    assert.equal(lkamBody.data.transkrip.length, 2);

    const sem1 = lkamBody.data.semesters[0]!;
    const sem2 = lkamBody.data.semesters[1]!;
    const sem5 = lkamBody.data.semesters[4]!;
    assert.equal(sem1.courses[0]!.ket, 'LL');
    assert.equal(sem1.courses[0]!.status_mk, 'I');
    assert.equal(sem1.courses[0]!.has_double_star, true);
    assert.equal(sem1.courses[0]!.mutu, 12);

    assert.equal(sem2.courses[0]!.ket, 'BL');
    assert.equal(sem2.courses[0]!.status_mk, 'N');

    assert.equal(sem5.courses[0]!.ket, 'BL');
    assert.equal(sem5.courses[0]!.status_mk, 'PI');

    const pdfRes = await fetch(`${baseUrl}/api/v1/grading/lkam/me/pdf`, {
      headers: { authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(pdfRes.status, 200);
    assert.equal(pdfRes.headers.get('content-type'), 'application/pdf');
    const pdfBuf = Buffer.from(await pdfRes.arrayBuffer());
    assert.equal(pdfBuf.subarray(0, 4).toString('utf8'), '%PDF');
  });

  it('links BMP PublicDocument <-> MataKuliah via MataKuliahDocument and filters scope=my_books strictly per user KRS', async () => {
    // Enrolled student sees inMyKrs: true & receives linked BMP when ?scope=my_books
    const myBooksRes = await fetch(`${baseUrl}/api/v1/public-docs/library?scope=my_books`, {
      headers: { authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(myBooksRes.status, 200);
    const myBooks = (
      await myBooksRes.json()
    ) as {
      data: Array<{
        id: string;
        inMyKrs: boolean;
        edisi: string | null;
        tinjauanUrl: string | null;
        daftarIsiUrl: string | null;
      }>;
    };
    const matched = myBooks.data.find((b) => b.id === `pubdoc-${docBmpId}`);
    assert.ok(matched, 'Expected BMP linked to student KRS in scope=my_books');
    assert.equal(matched.inMyKrs, true);
    assert.equal(matched.edisi, 'Edisi 3');
    assert.equal(matched.tinjauanUrl, '/library/tinjauan-ekma4111.pdf');
    assert.equal(matched.daftarIsiUrl, '/library/daftar-isi-ekma4111.pdf');

    // Other student without KRS receives ZERO books on ?scope=my_books, while guest still sees Tinjauan/Daftar Isi on /library
    const otherMyBooksRes = await fetch(`${baseUrl}/api/v1/public-docs/library?scope=my_books`, {
      headers: { authorization: `Bearer ${otherMhsToken}` },
    });
    assert.equal(otherMyBooksRes.status, 200);
    const otherMyBooks = (await otherMyBooksRes.json()) as { data: unknown[] };
    assert.equal(otherMyBooks.data.length, 0);

    const guestLibRes = await fetch(`${baseUrl}/api/v1/public-docs/library`);
    assert.equal(guestLibRes.status, 200);
    const guestLib = (
      await guestLibRes.json()
    ) as { data: Array<{ id: string; inMyKrs: boolean; tinjauanUrl: string | null }> };
    const guestBmp = guestLib.data.find((b) => b.id === `pubdoc-${docBmpId}`);
    assert.ok(guestBmp);
    assert.equal(guestBmp.inMyKrs, false);
    assert.equal(guestBmp.tinjauanUrl, '/library/tinjauan-ekma4111.pdf');
  });
});
