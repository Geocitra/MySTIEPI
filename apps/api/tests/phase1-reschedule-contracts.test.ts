import 'dotenv/config';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { after, before, describe, it } from 'node:test';
import {
  CreateBahanAjarSchema,
  isAllowedVideoEmbedUrl,
  RecordPresensiSchema,
  RescheduleSesiKuliahSchema,
  UpdateBahanAjarSchema,
  UpdateSesiKuliahSchema,
} from '@mystiepi/shared';
import { prisma } from '../src/config/prisma.js';
import { createKelasKuliah } from '../src/modules/academic/academic.kelas.service.js';
import { getKelasAttendanceMatrix } from '../src/modules/learning/learning.attendance-admin.service.js';
import { createSesiKuliah } from '../src/modules/learning/learning.session.service.js';

describe('PHASE-1 - Schema Foundation, Shared Contracts, Conflict Guards & lateToAlphaRatio', () => {
  const runId = crypto.randomUUID().slice(0, 8);
  let adminUserId = '';
  let prodiId = '';
  let taId = '';
  let dosenAId = '';
  let dosenBId = '';
  let mkAId = '';
  let mkBId = '';
  let mhsId = '';
  let kelasAId = '';
  let kelasBId = '';
  let originalRatio = 0;

  before(async () => {
    const admin = await prisma.user.create({
      data: {
        email: `p1-admin-${runId}@stiepi.test`,
        passwordHash: 'hash',
        namaLengkap: 'Admin Phase 1',
        primaryRole: 'admin_akademik',
      },
    });
    adminUserId = admin.id;

    const [dUserA, dUserB, mUser] = await Promise.all([
      prisma.user.create({
        data: {
          email: `p1-dosenA-${runId}@stiepi.test`,
          passwordHash: 'hash',
          namaLengkap: 'Dosen A',
          primaryRole: 'dosen',
        },
      }),
      prisma.user.create({
        data: {
          email: `p1-dosenB-${runId}@stiepi.test`,
          passwordHash: 'hash',
          namaLengkap: 'Dosen B',
          primaryRole: 'dosen',
        },
      }),
      prisma.user.create({
        data: {
          email: `p1-mhs-${runId}@stiepi.test`,
          passwordHash: 'hash',
          namaLengkap: 'Mhs Phase 1',
          primaryRole: 'mahasiswa',
        },
      }),
    ]);

    const prodi = await prisma.programStudi.create({
      data: {
        kodeProdi: `P1${runId.slice(0, 4).toUpperCase()}`,
        namaProdi: `Prodi Phase 1 ${runId}`,
        jenjang: 'S1',
        fakultas: 'Ekonomi',
      },
    });
    prodiId = prodi.id;

    const ta = await prisma.tahunAkademik.create({
      data: {
        kode: `P1${runId.slice(0, 6)}`,
        nama: `Semester Phase 1 ${runId}`,
        krsStartAt: new Date(Date.now() - 86400_000),
        krsEndAt: new Date(Date.now() + 86400_000 * 30),
        isActive: false,
      },
    });
    taId = ta.id;

    const [dA, dB, mhs, mkA, mkB] = await Promise.all([
      prisma.dosenProfile.create({ data: { user: { connect: { id: dUserA.id } }, prodi: { connect: { id: prodiId } }, nidn: `NIDN-A-${runId}` } }),
      prisma.dosenProfile.create({ data: { user: { connect: { id: dUserB.id } }, prodi: { connect: { id: prodiId } }, nidn: `NIDN-B-${runId}` } }),
      prisma.mahasiswaProfile.create({
        data: { user: { connect: { id: mUser.id } }, nim: `NIM-P1-${runId}`, prodi: { connect: { id: prodiId } }, angkatan: 2026 },
      }),
      prisma.mataKuliah.create({
        data: { kodeMk: `MK1-${runId}`, namaMk: 'MK Conflict A', sks: 3, semesterPaket: 1, prodi: { connect: { id: prodiId } } },
      }),
      prisma.mataKuliah.create({
        data: { kodeMk: `MK2-${runId}`, namaMk: 'MK Conflict B', sks: 3, semesterPaket: 1, prodi: { connect: { id: prodiId } } },
      }),
    ]);
    dosenAId = dA.id;
    dosenBId = dB.id;
    mhsId = mhs.id;
    mkAId = mkA.id;
    mkBId = mkB.id;

    const policy = await prisma.academicPolicy.findFirst({ where: { isDefault: true } });
    originalRatio = policy?.lateToAlphaRatio ?? 0;
  });

  after(async () => {
    await prisma.academicPolicy.updateMany({
      where: { isDefault: true },
      data: { lateToAlphaRatio: originalRatio },
    });
    if (mhsId) {
      await prisma.presensi.deleteMany({ where: { mahasiswaId: mhsId } });
      await prisma.enrollment.deleteMany({ where: { mahasiswaId: mhsId } });
      await prisma.mahasiswaProfile.deleteMany({ where: { id: mhsId } });
    }
    if (taId) {
      await prisma.sesiKuliah.deleteMany({ where: { kelas: { tahunAkademikId: taId } } });
      await prisma.discussion.deleteMany({ where: { kelas: { tahunAkademikId: taId } } });
      await prisma.kelasKuliah.deleteMany({ where: { tahunAkademikId: taId } });
      await prisma.tahunAkademik.deleteMany({ where: { id: taId } });
    }
    await prisma.dosenProfile.deleteMany({ where: { user: { email: { contains: runId } } } });
    if (prodiId) {
      await prisma.mahasiswaProfile.deleteMany({ where: { prodiId } });
      await prisma.mataKuliah.deleteMany({ where: { prodiId } });
      await prisma.programStudi.deleteMany({ where: { id: prodiId } });
    }
    await prisma.activityLog.deleteMany({ where: { user: { email: { contains: runId } } } });
    await prisma.user.deleteMany({ where: { email: { contains: runId } } });
  });

  it('validates shared contracts and video embed URL whitelist strictly', () => {
    assert.equal(isAllowedVideoEmbedUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), true);
    assert.equal(isAllowedVideoEmbedUrl('https://youtu.be/dQw4w9WgXcQ'), true);
    assert.equal(isAllowedVideoEmbedUrl('https://drive.google.com/file/d/abc/view'), true);
    assert.equal(isAllowedVideoEmbedUrl('javascript:alert(1)'), false);
    assert.equal(isAllowedVideoEmbedUrl('http://youtube.com/watch?v=123'), false);
    assert.equal(isAllowedVideoEmbedUrl('https://evil.example.com/video.mp4'), false);

    assert.equal(
      CreateBahanAjarSchema.safeParse({
        mata_kuliah_id: crypto.randomUUID(),
        judul: 'Video Tidak Aman',
        tipe: 'video',
        file_url: 'https://evil.example.com/xss.html',
      }).success,
      false
    );
    assert.equal(
      CreateBahanAjarSchema.safeParse({
        mata_kuliah_id: crypto.randomUUID(),
        judul: 'Video Kuliah YouTube',
        tipe: 'video',
        file_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      }).success,
      true
    );

    assert.equal(
      UpdateSesiKuliahSchema.safeParse({
        judul: 'Sesi Revisi',
        attendance_gate_mode: 'lecturer_manual',
      }).success,
      true
    );
    assert.equal(
      RescheduleSesiKuliahSchema.safeParse({
        reason: 'Dosen dinas luar kota mendadak',
        action: 'move_schedule',
        new_unlock_at: '2026-12-20T09:00:00Z',
        new_lock_at: '2026-12-20T11:00:00Z',
      }).success,
      true
    );
    assert.equal(
      UpdateBahanAjarSchema.safeParse({ judul: 'Slide Revisi', is_library_master: true }).success,
      true
    );
    assert.equal(
      RecordPresensiSchema.safeParse({
        sesi_id: crypto.randomUUID(),
        override_reason: 'Hadir di kelas, HP bermasalah',
      }).success,
      true
    );
  });

  it('rejects lecturer and physical room schedule conflicts on KelasKuliah and SesiKuliah', async () => {
    const kelasA = await createKelasKuliah(
      {
        mata_kuliah_id: mkAId,
        tahun_akademik_id: taId,
        dosen_id: dosenAId,
        nama_kelas: 'A',
        kuota: 40,
        bobot_presensi: 10,
        bobot_tugas: 20,
        bobot_uts: 30,
        bobot_uas: 40,
        grading_mode: 'CAMPUS_HYBRID',
        hari: 'Senin',
        jam_mulai: '08:00',
        jam_selesai: '10:00',
        lokasi: 'Ruang 201',
      },
      adminUserId
    );
    kelasAId = kelasA.id;

    // Bentrok dosen sama di hari & jam overlap
    await assert.rejects(
      () =>
        createKelasKuliah(
          {
            mata_kuliah_id: mkBId,
            tahun_akademik_id: taId,
            dosen_id: dosenAId,
            nama_kelas: 'B',
            kuota: 40,
            bobot_presensi: 10,
            bobot_tugas: 20,
            bobot_uts: 30,
            bobot_uas: 40,
            grading_mode: 'CAMPUS_HYBRID',
            hari: 'Senin',
            jam_mulai: '09:00',
            jam_selesai: '11:00',
            lokasi: 'Ruang 202',
          },
          adminUserId
        ),
      /Bentrok jadwal hari Senin/i
    );

    // Bentrok ruang fisik sama untuk dosen berbeda
    await assert.rejects(
      () =>
        createKelasKuliah(
          {
            mata_kuliah_id: mkBId,
            tahun_akademik_id: taId,
            dosen_id: dosenBId,
            nama_kelas: 'B',
            kuota: 40,
            bobot_presensi: 10,
            bobot_tugas: 20,
            bobot_uts: 30,
            bobot_uas: 40,
            grading_mode: 'CAMPUS_HYBRID',
            hari: 'Senin',
            jam_mulai: '08:30',
            jam_selesai: '10:30',
            lokasi: 'Ruang 201',
          },
          adminUserId
        ),
      /Ruang Ruang 201 sudah digunakan/i
    );

    // Jadwal tidak bentrok untuk dosenA di hari lain -> sukses
    const kelasB = await createKelasKuliah(
      {
        mata_kuliah_id: mkBId,
        tahun_akademik_id: taId,
        dosen_id: dosenAId,
        nama_kelas: 'B',
        kuota: 40,
        bobot_presensi: 10,
        bobot_tugas: 20,
        bobot_uts: 30,
        bobot_uas: 40,
        grading_mode: 'CAMPUS_HYBRID',
        hari: 'Selasa',
        jam_mulai: '08:00',
        jam_selesai: '10:00',
        lokasi: 'Ruang 201',
      },
      adminUserId
    );
    kelasBId = kelasB.id;

    // Sesi overlap antar kelas dosenA
    await createSesiKuliah(
      kelasAId,
      {
        pertemuan_ke: 1,
        judul: 'Sesi 1 Kelas A',
        delivery_mode: 'OFFLINE_CAMPUS',
        attendance_gate_mode: 'lecturer_manual',
        unlock_at: new Date('2026-12-21T08:00:00Z'),
        lock_at: new Date('2026-12-21T10:00:00Z'),
      },
      adminUserId
    );

    await assert.rejects(
      () =>
        createSesiKuliah(
          kelasBId,
          {
            pertemuan_ke: 1,
            judul: 'Sesi 1 Kelas B Bentrok',
            delivery_mode: 'ONLINE_SYNC',
            attendance_gate_mode: 'lecturer_manual',
            unlock_at: new Date('2026-12-21T09:00:00Z'),
            lock_at: new Date('2026-12-21T11:00:00Z'),
          },
          adminUserId
        ),
      /Bentrok jadwal sesi/i
    );
  });

  it('computes lateToAlphaRatio in attendance matrix while keeping default 0 harmless', async () => {
    await prisma.enrollment.create({
      data: { mahasiswaId: mhsId, kelasId: kelasAId, status: 'approved' },
    });
    const s2 = await prisma.sesiKuliah.create({
      data: { kelasId: kelasAId, pertemuanKe: 2, judul: 'Sesi 2', deliveryMode: 'OFFLINE_CAMPUS' },
    });
    const s3 = await prisma.sesiKuliah.create({
      data: { kelasId: kelasAId, pertemuanKe: 3, judul: 'Sesi 3', deliveryMode: 'OFFLINE_CAMPUS' },
    });
    const s4 = await prisma.sesiKuliah.create({
      data: { kelasId: kelasAId, pertemuanKe: 4, judul: 'Sesi 4', deliveryMode: 'OFFLINE_CAMPUS' },
    });
    const s1 = await prisma.sesiKuliah.findFirstOrThrow({
      where: { kelasId: kelasAId, pertemuanKe: 1 },
    });

    await prisma.presensi.createMany({
      data: [
        { sesiId: s1.id, mahasiswaId: mhsId, status: 'hadir', sumber: 'manual_dosen' },
        { sesiId: s2.id, mahasiswaId: mhsId, status: 'terlambat', sumber: 'manual_dosen', lateMinutes: 20 },
        { sesiId: s3.id, mahasiswaId: mhsId, status: 'terlambat', sumber: 'manual_dosen', lateMinutes: 25 },
        { sesiId: s4.id, mahasiswaId: mhsId, status: 'terlambat', sumber: 'manual_dosen', lateMinutes: 30 },
      ],
    });

    // Default lateToAlphaRatio = 0 -> semua terlambat dihitung hadir (4/4 = 100%)
    const defaultMatrix = await getKelasAttendanceMatrix(kelasAId);
    assert.equal(defaultMatrix.late_to_alpha_ratio, 0);
    assert.equal(defaultMatrix.students[0]?.attendance_percent, 100);

    // Aktifkan lateToAlphaRatio = 3 -> 3 terlambat = -1 hadir efektif (3/4 = 75%)
    await prisma.academicPolicy.updateMany({
      where: { isDefault: true },
      data: { lateToAlphaRatio: 3 },
    });
    const strictMatrix = await getKelasAttendanceMatrix(kelasAId);
    assert.equal(strictMatrix.late_to_alpha_ratio, 3);
    assert.equal(strictMatrix.students[0]?.attendance_percent, 75);
  });
});
