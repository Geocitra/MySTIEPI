import 'dotenv/config';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { autoMarkAlphaForExpiredSessions } from '../src/modules/learning/learning.attendance.service.js';
import { signTokenPair } from '../src/modules/auth/auth.helpers.js';

describe('PHASE-2 - Sesi Edit/Delete, Hybrid Gate, 08:20 Reschedule & Override Reason', () => {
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

  before(async () => {
    const app = createApp();
    server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    assert.ok(addr && typeof addr === 'object');
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const [adminU, dosenU, mhs1U, mhs2U] = await Promise.all([
      prisma.user.create({
        data: {
          email: `p2-admin-${runId}@stiepi.test`,
          passwordHash: 'hash',
          namaLengkap: 'Admin P2',
          primaryRole: 'admin_akademik',
        },
      }),
      prisma.user.create({
        data: {
          email: `p2-dosen-${runId}@stiepi.test`,
          passwordHash: 'hash',
          namaLengkap: 'Dosen P2',
          primaryRole: 'dosen',
        },
      }),
      prisma.user.create({
        data: {
          email: `p2-mhs1-${runId}@stiepi.test`,
          passwordHash: 'hash',
          namaLengkap: 'Mahasiswa 1 P2',
          primaryRole: 'mahasiswa',
        },
      }),
      prisma.user.create({
        data: {
          email: `p2-mhs2-${runId}@stiepi.test`,
          passwordHash: 'hash',
          namaLengkap: 'Mahasiswa 2 P2',
          primaryRole: 'mahasiswa',
        },
      }),
    ]);

    adminUserId = adminU.id;
    dosenUserId = dosenU.id;
    mhs1UserId = mhs1U.id;
    mhs2UserId = mhs2U.id;

    adminToken = signTokenPair(adminUserId, 'admin_akademik').pair.accessToken;
    dosenToken = signTokenPair(dosenUserId, 'dosen').pair.accessToken;
    mhs1Token = signTokenPair(mhs1UserId, 'mahasiswa').pair.accessToken;
    mhs2Token = signTokenPair(mhs2UserId, 'mahasiswa').pair.accessToken;

    const prodi = await prisma.programStudi.create({
      data: {
        kodeProdi: `P2${runId.slice(0, 4).toUpperCase()}`,
        namaProdi: `Prodi P2 ${runId}`,
        jenjang: 'S1',
        fakultas: 'Ekonomi',
      },
    });
    prodiId = prodi.id;

    const ta = await prisma.tahunAkademik.create({
      data: {
        kode: `P2${runId.slice(0, 6)}`,
        nama: `Semester P2 ${runId}`,
        krsStartAt: new Date(Date.now() - 86400_000),
        krsEndAt: new Date(Date.now() + 86400_000 * 30),
        isActive: false,
      },
    });
    taId = ta.id;

    const [dProf, m1Prof, m2Prof, mk] = await Promise.all([
      prisma.dosenProfile.create({
        data: { user: { connect: { id: dosenUserId } }, prodi: { connect: { id: prodiId } }, nidn: `NIDNP2-${runId}` },
      }),
      prisma.mahasiswaProfile.create({
        data: { user: { connect: { id: mhs1UserId } }, prodi: { connect: { id: prodiId } }, nim: `NIMP2A-${runId}`, angkatan: 2026 },
      }),
      prisma.mahasiswaProfile.create({
        data: { user: { connect: { id: mhs2UserId } }, prodi: { connect: { id: prodiId } }, nim: `NIMP2B-${runId}`, angkatan: 2026 },
      }),
      prisma.mataKuliah.create({
        data: { kodeMk: `MKP2-${runId}`, namaMk: 'MK Phase 2', sks: 3, semesterPaket: 1, prodi: { connect: { id: prodiId } } },
      }),
    ]);

    dosenId = dProf.id;
    mhs1Id = m1Prof.id;
    mhs2Id = m2Prof.id;
    mkId = mk.id;

    const kelas = await prisma.kelasKuliah.create({
      data: {
        mataKuliahId: mkId,
        tahunAkademikId: taId,
        dosenId,
        namaKelas: 'A',
        kuota: 40,
        bobotPresensi: 10,
        bobotTugas: 20,
        bobotUts: 30,
        bobotUas: 40,
      },
    });
    kelasId = kelas.id;

    await prisma.enrollment.createMany({
      data: [
        { mahasiswaId: mhs1Id, kelasId, status: 'approved' },
        { mahasiswaId: mhs2Id, kelasId, status: 'approved' },
      ],
    });
  });

  after(async () => {
    if (server) await new Promise<void>((resolve) => server.close(() => resolve()));
    if (kelasId) {
      await prisma.announcement.deleteMany({ where: { kelasId } });
      await prisma.presensi.deleteMany({ where: { sesi: { kelasId } } });
      await prisma.discussion.deleteMany({ where: { kelasId } });
      await prisma.sesiKuliah.deleteMany({ where: { kelasId } });
      await prisma.enrollment.deleteMany({ where: { kelasId } });
      await prisma.kelasKuliah.deleteMany({ where: { id: kelasId } });
    }
    if (taId) await prisma.tahunAkademik.deleteMany({ where: { id: taId } });
    if (dosenId) await prisma.dosenProfile.deleteMany({ where: { id: dosenId } });
    if (prodiId) {
      await prisma.mahasiswaProfile.deleteMany({ where: { prodiId } });
      await prisma.mataKuliah.deleteMany({ where: { prodiId } });
      await prisma.programStudi.deleteMany({ where: { id: prodiId } });
    }
    await prisma.activityLog.deleteMany({ where: { user: { email: { contains: runId } } } });
    await prisma.user.deleteMany({ where: { email: { contains: runId } } });
  });

  it('supports editing and deleting unused SesiKuliah while blocking deletion once presensi exists', async () => {
    const createRes = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasId}/sesi`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${dosenToken}` },
      body: JSON.stringify({
        pertemuan_ke: 1,
        judul: 'Sesi Awal',
        delivery_mode: 'OFFLINE_CAMPUS',
        attendance_gate_mode: 'lecturer_manual',
      }),
    });
    assert.equal(createRes.status, 201);
    const sesiId = ((await createRes.json()) as { data: { id: string } }).data.id;

    const patchRes = await fetch(`${baseUrl}/api/v1/learning/sesi/${sesiId}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${dosenToken}` },
      body: JSON.stringify({ judul: 'Sesi 1 Diedit' }),
    });
    assert.equal(patchRes.status, 200);
    const patchBody = (await patchRes.json()) as { data: { judul: string } };
    assert.equal(patchBody.data.judul, 'Sesi 1 Diedit');

    const delRes = await fetch(`${baseUrl}/api/v1/learning/sesi/${sesiId}`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${dosenToken}` },
    });
    assert.equal(delRes.status, 200);
  });

  it('enforces lecturer_manual gate, executes 08:20 reschedule preserving HADIR and clearing ALPHA/TERLAMBAT, and stores override_reason', async () => {
    const pastUnlock = new Date(Date.now() - 2 * 3600_000).toISOString();
    const pastLock = new Date(Date.now() - 3600_000).toISOString();
    const createRes = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasId}/sesi`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${dosenToken}` },
      body: JSON.stringify({
        pertemuan_ke: 2,
        judul: 'Sesi Hybrid 08:00',
        delivery_mode: 'OFFLINE_CAMPUS',
        attendance_gate_mode: 'lecturer_manual',
        unlock_at: pastUnlock,
        lock_at: pastLock,
      }),
    });
    assert.equal(createRes.status, 201);
    const sesiId = ((await createRes.json()) as { data: { id: string } }).data.id;

    // 1. lecturer_manual blocks student check-in AND prevents auto-alpha worker even when past lockAt
    const earlyCheckIn = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasId}/presensi`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${mhs1Token}` },
      body: JSON.stringify({ sesi_id: sesiId }),
    });
    assert.equal(earlyCheckIn.status, 400);

    const autoMarked = await autoMarkAlphaForExpiredSessions(kelasId);
    assert.equal(autoMarked, 0);

    // 2. Simulasi: mhs1 sudah HADIR, mhs2 terlanjur ALPHA/TERLAMBAT sebelum dosen reschedule jam 08:20
    await prisma.presensi.createMany({
      data: [
        { sesiId, mahasiswaId: mhs1Id, status: 'hadir', sumber: 'manual_dosen' },
        { sesiId, mahasiswaId: mhs2Id, status: 'alpha', sumber: 'system_auto' },
      ],
    });

    // Hapus sesi yang sudah punya presensi harus diblokir 409
    const blockedDel = await fetch(`${baseUrl}/api/v1/learning/sesi/${sesiId}`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${dosenToken}` },
    });
    assert.equal(blockedDel.status, 409);

    // 3. Dosen reschedule sesi (08:20)
    const nextStart = new Date(Date.now() + 86400_000).toISOString();
    const nextEnd = new Date(Date.now() + 86400_000 + 7200_000).toISOString();
    const reschedRes = await fetch(`${baseUrl}/api/v1/learning/sesi/${sesiId}/reschedule`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${dosenToken}` },
      body: JSON.stringify({
        reason: 'Dosen mendadak rapat prodi pukul 08:20',
        action: 'move_schedule',
        new_delivery_mode: 'ONLINE_SYNC',
        new_unlock_at: nextStart,
        new_lock_at: nextEnd,
        preserve_present_records: true,
        reset_late_and_alpha: true,
      }),
    });
    assert.equal(reschedRes.status, 200);
    const reschedBody = (await reschedRes.json()) as {
      data: { sesi: { isRescheduled: boolean }; cleared_presensi_count: number };
    };
    assert.equal(reschedBody.data.sesi.isRescheduled, true);
    assert.equal(reschedBody.data.cleared_presensi_count, 1);

    // mhs1 tetap HADIR, mhs2 alpha terhapus
    const remaining = await prisma.presensi.findMany({ where: { sesiId } });
    assert.equal(remaining.length, 1);
    assert.equal(remaining[0]?.mahasiswaId, mhs1Id);

    // Announcement & Admin Reschedule Monitoring terisi
    const adminRecRes = await fetch(`${baseUrl}/api/v1/learning/admin/rescheduled-sessions`, {
      headers: { authorization: `Bearer ${adminToken}` },
    });
    assert.equal(adminRecRes.status, 200);
    const adminRecBody = (await adminRecRes.json()) as {
      data: Array<{ id: string; rescheduleReason: string | null }>;
    };
    assert.ok(adminRecBody.data.some((r) => r.id === sesiId));

    // 4. Dosen buka presensi manual -> mhs2 bisa absen, lalu dosen override mhs2 dengan override_reason
    const openRes = await fetch(`${baseUrl}/api/v1/learning/sesi/${sesiId}/attendance-control`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${dosenToken}` },
      body: JSON.stringify({ action: 'open_now', mark_alpha: false }),
    });
    assert.equal(openRes.status, 200);

    const mhs2CheckIn = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasId}/presensi`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${mhs2Token}` },
      body: JSON.stringify({ sesi_id: sesiId }),
    });
    assert.equal(mhs2CheckIn.status, 200);

    const overrideRes = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasId}/presensi`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${dosenToken}` },
      body: JSON.stringify({
        sesi_id: sesiId,
        mahasiswa_id: mhs2Id,
        status: 'izin',
        sumber: 'manual_dosen',
        override_reason: 'Izin tugas kantor dengan surat resmi',
      }),
    });
    assert.equal(overrideRes.status, 200);

    const rosterRes = await fetch(`${baseUrl}/api/v1/learning/sesi/${sesiId}/presensi`, {
      headers: { authorization: `Bearer ${dosenToken}` },
    });
    assert.equal(rosterRes.status, 200);
    const rosterBody = (await rosterRes.json()) as {
      data: { roster: Array<{ mahasiswa_id: string; presensi: { overrideReason?: string | null } | null }> };
    };
    const mhs2Row = rosterBody.data.roster.find((r) => r.mahasiswa_id === mhs2Id);
    assert.equal(mhs2Row?.presensi?.overrideReason, 'Izin tugas kantor dengan surat resmi');
  });
});
