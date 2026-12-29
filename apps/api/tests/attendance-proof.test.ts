import 'dotenv/config';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { signTokenPair } from '../src/modules/auth/auth.helpers.js';

describe('PRESENSI-PROOF - Koordinat GPS, Geofence & Foto Selfie Terproteksi', () => {
  const runId = crypto.randomUUID().slice(0, 8);
  let server: http.Server;
  let baseUrl = '';

  let adminToken = '';
  let dosenToken = '';
  let mhs1Token = '';
  let mhs2Token = '';

  let adminUserId = '';
  let dosenUserId = '';
  let mhs1UserId = '';
  let mhs2UserId = '';
  let prodiId = '';
  let taId = '';
  let mkId = '';
  let dosenId = '';
  let mhs1Id = '';
  let mhs2Id = '';
  let kelasId = '';
  let offlineSesiId = '';
  let onlineSesiId = '';

  let prevPolicy: {
    id: string;
    requireAttendanceSelfie: boolean;
    requireAttendanceLocation: boolean;
    campusLatitude: number | null;
    campusLongitude: number | null;
    campusRadiusM: number;
  } | null = null;

  before(async () => {
    const app = createApp();
    server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    assert.ok(addr && typeof addr === 'object');
    baseUrl = `http://127.0.0.1:${addr.port}`;

    prevPolicy = await prisma.academicPolicy.findFirst({
      where: { isDefault: true },
      select: {
        id: true,
        requireAttendanceSelfie: true,
        requireAttendanceLocation: true,
        campusLatitude: true,
        campusLongitude: true,
        campusRadiusM: true,
      },
    });

    const [adminU, dosenU, mhs1U, mhs2U] = await Promise.all([
      prisma.user.create({
        data: {
          email: `ap-admin-${runId}@stiepi.test`,
          passwordHash: 'hash',
          namaLengkap: 'Admin Presensi',
          primaryRole: 'admin_akademik',
          isActive: true,
        },
      }),
      prisma.user.create({
        data: {
          email: `ap-dosen-${runId}@stiepi.test`,
          passwordHash: 'hash',
          namaLengkap: 'Dosen Presensi',
          primaryRole: 'dosen',
          isActive: true,
        },
      }),
      prisma.user.create({
        data: {
          email: `ap-mhs1-${runId}@stiepi.test`,
          passwordHash: 'hash',
          namaLengkap: 'Mahasiswa Satu',
          primaryRole: 'mahasiswa',
          isActive: true,
        },
      }),
      prisma.user.create({
        data: {
          email: `ap-mhs2-${runId}@stiepi.test`,
          passwordHash: 'hash',
          namaLengkap: 'Mahasiswa Dua',
          primaryRole: 'mahasiswa',
          isActive: true,
        },
      }),
    ]);

    adminUserId = adminU.id;
    dosenUserId = dosenU.id;
    mhs1UserId = mhs1U.id;
    mhs2UserId = mhs2U.id;

    adminToken = signTokenPair(adminU.id, 'admin_akademik').pair.accessToken;
    dosenToken = signTokenPair(dosenU.id, 'dosen').pair.accessToken;
    mhs1Token = signTokenPair(mhs1U.id, 'mahasiswa').pair.accessToken;
    mhs2Token = signTokenPair(mhs2U.id, 'mahasiswa').pair.accessToken;

    const [prodi, ta] = await Promise.all([
      prisma.programStudi.create({
        data: { kodeProdi: `AP${runId.slice(0, 4)}`, namaProdi: `Prodi ${runId}`, jenjang: 'S1' },
      }),
      prisma.tahunAkademik.create({
        data: {
          kode: `9${runId.slice(0, 4)}`,
          nama: `TA ${runId}`,
          isActive: false,
          krsStartAt: new Date(Date.now() - 86_400_000),
          krsEndAt: new Date(Date.now() + 86_400_000),
        },
      }),
    ]);
    prodiId = prodi.id;
    taId = ta.id;

    const [mk, dosen, mhs1, mhs2] = await Promise.all([
      prisma.mataKuliah.create({
        data: {
          prodiId: prodi.id,
          kodeMk: `APMK-${runId}`,
          namaMk: 'Manajemen Lapangan',
          sks: 3,
          semesterPaket: 1,
        },
      }),
      prisma.dosenProfile.create({
        data: {
          user: { connect: { id: dosenU.id } },
          prodi: { connect: { id: prodi.id } },
          nidn: `AP-N-${runId}`,
        },
      }),
      prisma.mahasiswaProfile.create({
        data: {
          user: { connect: { id: mhs1U.id } },
          prodi: { connect: { id: prodi.id } },
          nim: `AP1-${runId}`,
          angkatan: 2026,
        },
      }),
      prisma.mahasiswaProfile.create({
        data: {
          user: { connect: { id: mhs2U.id } },
          prodi: { connect: { id: prodi.id } },
          nim: `AP2-${runId}`,
          angkatan: 2026,
        },
      }),
    ]);
    mkId = mk.id;
    dosenId = dosen.id;
    mhs1Id = mhs1.id;
    mhs2Id = mhs2.id;

    const kelas = await prisma.kelasKuliah.create({
      data: {
        mataKuliahId: mk.id,
        tahunAkademikId: ta.id,
        dosenId: dosen.id,
        namaKelas: 'A',
        kuota: 30,
      },
    });
    kelasId = kelas.id;

    await prisma.enrollment.createMany({
      data: [
        { mahasiswaId: mhs1.id, kelasId: kelas.id, status: 'approved', ikutTuton: true },
        { mahasiswaId: mhs2.id, kelasId: kelas.id, status: 'approved', ikutTuton: true },
      ],
    });

    const now = new Date();
    const unlockAt = new Date(now.getTime() - 10 * 60 * 1000);
    const lockAt = new Date(now.getTime() + 60 * 60 * 1000);

    const [sOff, sOn] = await Promise.all([
      prisma.sesiKuliah.create({
        data: {
          kelasId: kelas.id,
          pertemuanKe: 1,
          judul: 'Tatap Muka Kampus',
          deliveryMode: 'OFFLINE_CAMPUS',
          attendanceGateMode: 'scheduled_auto',
          unlockAt,
          lockAt,
        },
      }),
      prisma.sesiKuliah.create({
        data: {
          kelasId: kelas.id,
          pertemuanKe: 2,
          judul: 'Tuton Daring',
          deliveryMode: 'ONLINE_ASYNC',
          attendanceGateMode: 'scheduled_auto',
          unlockAt,
          lockAt,
        },
      }),
    ]);
    offlineSesiId = sOff.id;
    onlineSesiId = sOn.id;
  });

  after(async () => {
    try {
      if (prevPolicy) {
        await prisma.academicPolicy.update({
          where: { id: prevPolicy.id },
          data: {
            requireAttendanceSelfie: prevPolicy.requireAttendanceSelfie,
            requireAttendanceLocation: prevPolicy.requireAttendanceLocation,
            campusLatitude: prevPolicy.campusLatitude,
            campusLongitude: prevPolicy.campusLongitude,
            campusRadiusM: prevPolicy.campusRadiusM,
          },
        });
      }
      if (kelasId) {
        await prisma.presensi.deleteMany({ where: { sesi: { kelasId } } });
        await prisma.sesiKuliah.deleteMany({ where: { kelasId } });
        await prisma.enrollment.deleteMany({ where: { kelasId } });
        await prisma.kelasKuliah.deleteMany({ where: { id: kelasId } });
      }
      if (prodiId) {
        await prisma.mataKuliah.deleteMany({ where: { prodiId } });
        await prisma.dosenProfile.deleteMany({ where: { prodiId } });
        await prisma.mahasiswaProfile.deleteMany({ where: { prodiId } });
        await prisma.programStudi.deleteMany({ where: { id: prodiId } });
      }
      if (taId) await prisma.tahunAkademik.deleteMany({ where: { id: taId } });
      const uids = [adminUserId, dosenUserId, mhs1UserId, mhs2UserId].filter(Boolean);
      if (uids.length) {
        await prisma.activityLog.deleteMany({ where: { userId: { in: uids } } });
        await prisma.user.deleteMany({ where: { id: { in: uids } } });
      }
    } finally {
      server?.close();
      await prisma.$disconnect();
    }
  });

  it('mengaktifkan kebijakan GPS + Selfie, memvalidasi geofence OFFLINE vs ONLINE, serta melindungi selfie dari IDOR', async () => {
    // 1. Admin mengaktifkan wajib selfie & lokasi GPS dengan titik STIEPI Padang (-0.9035, 100.3519, radius 250m)
    const policyRes = await fetch(`${baseUrl}/api/v1/academic/policy`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        require_attendance_selfie: true,
        require_attendance_location: true,
        campus_latitude: -0.9035,
        campus_longitude: 100.3519,
        campus_radius_m: 250,
      }),
    });
    assert.equal(policyRes.status, 200);

    // 2. Mahasiswa gagal presensi bila koordinat/selfie tidak dikirim
    const missingProofRes = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasId}/presensi`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${mhs1Token}`,
      },
      body: JSON.stringify({ sesi_id: offlineSesiId, status: 'hadir' }),
    });
    assert.equal(missingProofRes.status, 400);

    // 3. Mahasiswa mengunggah foto selfie JPEG ke /storage/upload/presensi
    const jpegBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
    const form = new FormData();
    form.append('file', new Blob([jpegBytes], { type: 'image/jpeg' }), 'selfie.jpg');
    const uploadRes = await fetch(`${baseUrl}/api/v1/storage/upload/presensi`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${mhs1Token}` },
      body: form,
    });
    assert.equal(uploadRes.status, 201);
    const uploadJson = (await uploadRes.json()) as { data: { file_url: string } };
    const selfieUrl = uploadJson.data.file_url;
    assert.ok(selfieUrl.startsWith('/api/v1/storage/files/presensi/'));

    // 4. OFFLINE_CAMPUS ditolak jika berada di luar radius (misal 10 km dari kampus)
    const farOfflineRes = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasId}/presensi`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${mhs1Token}`,
      },
      body: JSON.stringify({
        sesi_id: offlineSesiId,
        status: 'hadir',
        latitude: -0.99,
        longitude: 100.42,
        location_accuracy_m: 15,
        selfie_url: selfieUrl,
      }),
    });
    assert.equal(farOfflineRes.status, 400);

    // 5. OFFLINE_CAMPUS berhasil jika berada di dalam radius kampus
    const nearOfflineRes = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasId}/presensi`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${mhs1Token}`,
      },
      body: JSON.stringify({
        sesi_id: offlineSesiId,
        status: 'hadir',
        latitude: -0.9036,
        longitude: 100.352,
        location_accuracy_m: 12,
        selfie_url: selfieUrl,
      }),
    });
    assert.equal(nearOfflineRes.status, 200);

    // 6. ONLINE_ASYNC (Tuton) tetap berhasil walau jarak jauh, dan koordinat tetap tersimpan
    const farOnlineRes = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasId}/presensi`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${mhs1Token}`,
      },
      body: JSON.stringify({
        sesi_id: onlineSesiId,
        status: 'hadir',
        latitude: -6.2,
        longitude: 106.8,
        location_accuracy_m: 20,
        selfie_url: selfieUrl,
      }),
    });
    assert.equal(farOnlineRes.status, 200);

    // 7. IDOR protection: mhs2 tidak boleh download selfie mhs1 (403), sedangkan mhs1 & dosen boleh (200)
    const fileEndpoint = `${baseUrl}${selfieUrl}`;
    const [mhs2Fetch, mhs1Fetch, dosenFetch] = await Promise.all([
      fetch(fileEndpoint, { headers: { Authorization: `Bearer ${mhs2Token}` } }),
      fetch(fileEndpoint, { headers: { Authorization: `Bearer ${mhs1Token}` } }),
      fetch(fileEndpoint, { headers: { Authorization: `Bearer ${dosenToken}` } }),
    ]);
    assert.equal(mhs2Fetch.status, 403);
    assert.equal(mhs1Fetch.status, 200);
    assert.equal(dosenFetch.status, 200);

    // 8. Roster dosen menampilkan koordinat, jarak kampus, dan selfieUrl
    const rosterRes = await fetch(
      `${baseUrl}/api/v1/learning/sesi/${offlineSesiId}/presensi`,
      { headers: { Authorization: `Bearer ${dosenToken}` } }
    );
    assert.equal(rosterRes.status, 200);
    const rosterJson = (await rosterRes.json()) as {
      data: {
        roster: Array<{
          mahasiswa_id: string;
          presensi: {
            latitude: number | null;
            longitude: number | null;
            distanceFromCampusM: number | null;
            selfieUrl: string | null;
          } | null;
        }>;
      };
    };
    const mhs1Row = rosterJson.data.roster.find((r) => r.mahasiswa_id === mhs1Id);
    assert.ok(mhs1Row?.presensi);
    assert.equal(mhs1Row.presensi.selfieUrl, selfieUrl);
    assert.equal(typeof mhs1Row.presensi.latitude, 'number');
    assert.ok((mhs1Row.presensi.distanceFromCampusM ?? 999) <= 250);
  });
});
