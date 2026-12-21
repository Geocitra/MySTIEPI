import 'dotenv/config';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { after, before, describe, it } from 'node:test';
import { prisma } from '../src/config/prisma.js';
import { createBahanAjar } from '../src/modules/learning/learning.material.service.js';
import {
  createSesiKuliah,
  listSesiByKelas,
} from '../src/modules/learning/learning.session.service.js';
import {
  createSubModulSesi,
  deleteSubModulSesi,
  updateSubModulSesi,
} from '../src/modules/learning/learning.submodul.service.js';

describe('SUBMOD-PHASE-4 - SubModulSesi CRUD, Cross-Session Guard & SetNull', () => {
  const runId = crypto.randomUUID().slice(0, 8);
  let adminId = '';
  let dosenUserId = '';
  let prodiId = '';
  let taId = '';
  let mkId = '';
  let kelasId = '';
  let sesi1Id = '';
  let sesi2Id = '';

  before(async () => {
    const [admin, dosenUser] = await Promise.all([
      prisma.user.create({
        data: {
          email: `submod-admin-${runId}@stiepi.test`,
          passwordHash: 'hash',
          namaLengkap: 'Admin SubMod',
          primaryRole: 'admin_akademik',
        },
      }),
      prisma.user.create({
        data: {
          email: `submod-dosen-${runId}@stiepi.test`,
          passwordHash: 'hash',
          namaLengkap: 'Dosen SubMod',
          primaryRole: 'dosen',
        },
      }),
    ]);
    adminId = admin.id;
    dosenUserId = dosenUser.id;

    const prodi = await prisma.programStudi.create({
      data: {
        kodeProdi: `SM${runId.slice(0, 4)}`,
        namaProdi: `Prodi SM ${runId}`,
        jenjang: 'S1',
        fakultas: 'Ekonomi',
      },
    });
    prodiId = prodi.id;

    const dosen = await prisma.dosenProfile.create({
      data: { userId: dosenUserId, nidn: `NIDN-SM-${runId}`, prodiId },
    });

    const ta = await prisma.tahunAkademik.create({
      data: {
        kode: `SM${runId.slice(0, 3)}`,
        nama: `TA SM ${runId}`,
        krsStartAt: new Date(),
        krsEndAt: new Date(Date.now() + 86400000 * 30),
      },
    });
    taId = ta.id;

    const mk = await prisma.mataKuliah.create({
      data: {
        prodiId,
        kodeMk: `MKSM-${runId.slice(0, 4)}`,
        namaMk: 'Ekonomi Publik',
        sks: 3,
        semesterPaket: 1,
      },
    });
    mkId = mk.id;

    const kelas = await prisma.kelasKuliah.create({
      data: {
        mataKuliahId: mkId,
        tahunAkademikId: taId,
        dosenId: dosen.id,
        namaKelas: `Kelas SM ${runId}`,
        kuota: 40,
      },
    });
    kelasId = kelas.id;

    const [s1, s2] = await Promise.all([
      createSesiKuliah(
        kelasId,
        {
          pertemuan_ke: 1,
          judul: 'Ekonomi Negara',
          deskripsi: 'Pengantar singkat kebijakan fiskal dan moneter.',
          delivery_mode: 'ONLINE_ASYNC',
          attendance_gate_mode: 'scheduled_auto',
        },
        adminId,
        'admin_akademik'
      ),
      createSesiKuliah(
        kelasId,
        {
          pertemuan_ke: 2,
          judul: 'Pasar Modal',
          delivery_mode: 'ONLINE_ASYNC',
          attendance_gate_mode: 'scheduled_auto',
        },
        adminId,
        'admin_akademik'
      ),
    ]);
    sesi1Id = s1.id;
    sesi2Id = s2.id;
  });

  after(async () => {
    if (mkId) await prisma.bahanAjar.deleteMany({ where: { mataKuliahId: mkId } });
    if (kelasId) {
      await prisma.sesiKuliah.deleteMany({ where: { kelasId } });
      await prisma.kelasKuliah.deleteMany({ where: { id: kelasId } });
    }
    if (mkId) await prisma.mataKuliah.deleteMany({ where: { id: mkId } });
    if (taId) await prisma.tahunAkademik.deleteMany({ where: { id: taId } });
    if (dosenUserId) await prisma.dosenProfile.deleteMany({ where: { userId: dosenUserId } });
    if (prodiId) await prisma.programStudi.deleteMany({ where: { id: prodiId } });
    if (adminId || dosenUserId) {
      await prisma.user.deleteMany({
        where: { id: { in: [adminId, dosenUserId].filter(Boolean) } },
      });
    }
    await prisma.$disconnect();
  });

  it('creates SubModulSesi, attaches multi-file BahanAjar, rejects cross-session sub_modul_id, and preserves files on delete', async () => {
    const sm1 = await createSubModulSesi(
      sesi1Id,
      { judul: 'Ekonomi Keuangan Negara', deskripsi: 'Membahas APBN dan pajak.', urutan: 0 },
      dosenUserId,
      'dosen'
    );

    const file1 = await createBahanAjar(
      {
        mata_kuliah_id: mkId,
        sesi_id: sesi1Id,
        sub_modul_id: sm1.id,
        judul: 'Video Penjelasan APBN',
        tipe: 'video',
        file_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        urutan: 0,
        is_library_master: false,
      },
      dosenUserId,
      'dosen'
    );

    const file2 = await createBahanAjar(
      {
        mata_kuliah_id: mkId,
        sesi_id: sesi1Id,
        sub_modul_id: sm1.id,
        judul: 'Slide Ekonomi Keuangan.pptx',
        tipe: 'slide',
        file_url: '/api/v1/storage/files/slide-keuangan.pptx',
        urutan: 1,
        is_library_master: false,
      },
      dosenUserId,
      'dosen'
    );

    await assert.rejects(
      () =>
        createBahanAjar(
          {
            mata_kuliah_id: mkId,
            sesi_id: sesi2Id,
            sub_modul_id: sm1.id,
            judul: 'Salah Sesi',
            tipe: 'pdf',
            file_url: '/api/v1/storage/files/salah.pdf',
            urutan: 0,
            is_library_master: false,
          },
          dosenUserId,
          'dosen'
        ),
      /Sub-modul tidak sesuai dengan sesi kuliah/i
    );

    const updated = await updateSubModulSesi(
      sm1.id,
      { judul: 'Kebijakan Fiskal & APBN' },
      dosenUserId,
      'dosen'
    );
    assert.equal(updated.judul, 'Kebijakan Fiskal & APBN');

    const sessions = await listSesiByKelas(kelasId, dosenUserId, 'dosen');
    const s1Loaded = sessions.find((s) => s.id === sesi1Id);
    assert.ok(s1Loaded);
    assert.equal(s1Loaded.subModuls.length, 1);
    assert.equal(s1Loaded.subModuls[0].bahanAjars.length, 2);

    await deleteSubModulSesi(sm1.id, dosenUserId, 'dosen');
    const orphanedFile = await prisma.bahanAjar.findUnique({ where: { id: file1.id } });
    assert.ok(orphanedFile);
    assert.equal(orphanedFile.subModulId, null);
    assert.ok(file2.id);
  });
});
