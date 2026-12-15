import 'dotenv/config';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import { ERROR_CODES } from '@mystiepi/shared';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';

describe('Tahap 1 - Live E2E Cycle (Schedule, TUITION SPP, KRS PA, History & Tuton Policy)', () => {
  const runId = crypto.randomUUID().slice(0, 8);
  let server: http.Server;
  let baseUrl = '';
  let adminToken = '';
  let academyAdminToken = '';
  let dosenToken = '';
  let mhsToken = '';

  let prodiMnjId = '';
  let previousActiveTaId: string | null = null;
  let previousPolicyId: string | null = null;
  let previousRequireTuton = false;

  const createdUserIds: string[] = [];
  const createdTaIds: string[] = [];
  const createdMkIds: string[] = [];
  const createdKelasIds: string[] = [];
  const createdTxIds: string[] = [];

  let dosenProfileId = '';
  let dosenBProfileId = '';
  let mhsUserId = '';
  let mhsProfileId = '';
  let taActiveId = '';
  let taOldId = '';
  let mkAId = '';
  let mkBId = '';
  let kelasAId = '';
  let kelasBId = '';
  let enrollmentAId = '';
  let tuitionTxId = '';

  const mhsNim = `T1M-${runId}`;

  before(async () => {
    try {
      await prisma.$connect();
      server = http.createServer(createApp());
      await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
      const addr = server.address();
      assert.ok(addr && typeof addr !== 'string');
      baseUrl = `http://127.0.0.1:${addr.port}`;

      const [mnj, prevTa, prevPolicy] = await Promise.all([
        prisma.programStudi.findUnique({ where: { kodeProdi: 'MNJ' } }),
        prisma.tahunAkademik.findFirst({ where: { isActive: true }, select: { id: true } }),
        prisma.academicPolicy.findFirst({
          where: { isDefault: true },
          select: { id: true, requireTutonActivation: true },
        }),
      ]);
      assert.ok(mnj, 'Seed Prodi MNJ harus ada di DB');
      prodiMnjId = mnj.id;
      previousActiveTaId = prevTa?.id ?? null;
      previousPolicyId = prevPolicy?.id ?? null;
      previousRequireTuton = prevPolicy?.requireTutonActivation ?? false;

      const [admLogin, acadLogin] = await Promise.all([
        fetch(`${baseUrl}/api/v1/auth/login`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            identifier: 'biro.akademik@stiepi.ac.id',
            password: 'AdminStiepi2026!',
          }),
        }),
        fetch(`${baseUrl}/api/v1/auth/login`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            identifier: 'academy@stiepi.ac.id',
            password: 'AdminStiepi2026!',
          }),
        }),
      ]);
      assert.equal(admLogin.status, 200, `admLogin status ${admLogin.status}`);
      assert.equal(acadLogin.status, 200, `acadLogin status ${acadLogin.status}`);
      adminToken = ((await admLogin.json()) as { data: { access_token: string } }).data
        .access_token;
      academyAdminToken = ((await acadLogin.json()) as { data: { access_token: string } }).data
        .access_token;

      // Create Dosen PA + Mahasiswa bound to Dosen PA
      const dosenRes = await fetch(`${baseUrl}/api/v1/users/dosen`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          nama_lengkap: `Dosen T1 ${runId}`,
          email: `dosen.t1.${runId}@qa.mystiepi.test`,
          password: 'Password123!',
          nidn: `NIDNT1-${runId}`,
          prodi_id: prodiMnjId,
          is_asesor: false,
          primary_role: 'dosen',
        }),
      });
      const dosenRaw = await dosenRes.text();
      assert.equal(dosenRes.status, 201, `dosenRes: ${dosenRaw}`);
      const dosenBody = JSON.parse(dosenRaw) as {
        data: { user: { id: string }; profile: { id: string } };
      };
      createdUserIds.push(dosenBody.data.user.id);
      dosenProfileId = dosenBody.data.profile.id;

      const dosenBRes = await fetch(`${baseUrl}/api/v1/users/dosen`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          nama_lengkap: `Dosen B T1 ${runId}`,
          email: `dosenb.t1.${runId}@qa.mystiepi.test`,
          password: 'Password123!',
          nidn: `NIDNT1B-${runId}`,
          prodi_id: prodiMnjId,
          is_asesor: false,
          primary_role: 'dosen',
        }),
      });
      const dosenBRaw = await dosenBRes.text();
      assert.equal(dosenBRes.status, 201, `dosenBRes: ${dosenBRaw}`);
      const dosenBBody = JSON.parse(dosenBRaw) as {
        data: { user: { id: string }; profile: { id: string } };
      };
      createdUserIds.push(dosenBBody.data.user.id);
      dosenBProfileId = dosenBBody.data.profile.id;

      const mhsRes = await fetch(`${baseUrl}/api/v1/users/mahasiswa`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          nama_lengkap: `Mahasiswa T1 ${runId}`,
          email: `mhs.t1.${runId}@qa.mystiepi.test`,
          password: 'Password123!',
          nim: mhsNim,
          prodi_id: prodiMnjId,
          angkatan: 2026,
          dosen_pa_id: dosenProfileId,
        }),
      });
      const mhsRaw = await mhsRes.text();
      assert.equal(mhsRes.status, 201, `mhsRes: ${mhsRaw}`);
      const mhsBody = JSON.parse(mhsRaw) as {
        data: { user: { id: string }; profile: { id: string } };
      };
      mhsUserId = mhsBody.data.user.id;
      mhsProfileId = mhsBody.data.profile.id;
      createdUserIds.push(mhsUserId);

      const [dosenLogin, mhsLogin] = await Promise.all([
        fetch(`${baseUrl}/api/v1/auth/login`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            identifier: `dosen.t1.${runId}@qa.mystiepi.test`,
            password: 'Password123!',
          }),
        }),
        fetch(`${baseUrl}/api/v1/auth/login`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            identifier: mhsNim,
            password: 'Password123!',
          }),
        }),
      ]);
      assert.equal(dosenLogin.status, 200);
      assert.equal(mhsLogin.status, 200);
      dosenToken = ((await dosenLogin.json()) as { data: { access_token: string } }).data
        .access_token;
      mhsToken = ((await mhsLogin.json()) as { data: { access_token: string } }).data.access_token;

      // Create historical TA + active TA for tests
      const randBase = Math.floor(70000 + Math.random() * 19000);
      const oldTa = await prisma.tahunAkademik.create({
        data: {
          kode: `${randBase}`,
          nama: `Masa Lama T1 ${runId}`,
          isActive: false,
          krsStartAt: new Date(Date.now() - 86400_000 * 120),
          krsEndAt: new Date(Date.now() - 86400_000 * 90),
        },
      });
      taOldId = oldTa.id;
      createdTaIds.push(taOldId);

      const taRes = await fetch(`${baseUrl}/api/v1/academic/tahun-akademik`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          kode: `${randBase + 1}`,
          nama: `Masa Aktif T1 ${runId}`,
          is_active: true,
          krs_start_at: new Date(Date.now() - 86400_000).toISOString(),
          krs_end_at: new Date(Date.now() + 86400_000 * 7).toISOString(),
        }),
      });
      const taRaw = await taRes.text();
      assert.equal(taRes.status, 201, `taRes: ${taRaw}`);
      taActiveId = (JSON.parse(taRaw) as { data: { id: string } }).data.id;
      createdTaIds.push(taActiveId);
    } catch (err) {
      console.error('[tahap1-cycle.e2e before error]', err);
      throw err;
    }
  });

  after(async () => {
    try {
      if (previousPolicyId) {
        await prisma.academicPolicy.update({
          where: { id: previousPolicyId },
          data: { requireTutonActivation: previousRequireTuton },
        });
      }
      if (previousActiveTaId) {
        await prisma.tahunAkademik.update({
          where: { id: previousActiveTaId },
          data: { isActive: true },
        });
      }
      if (createdKelasIds.length > 0) {
        const enrollments = await prisma.enrollment.findMany({
          where: { kelasId: { in: createdKelasIds } },
          select: { id: true },
        });
        const enrollmentIds = enrollments.map((e) => e.id);
        if (enrollmentIds.length > 0) {
          await prisma.nilaiAkhir.deleteMany({ where: { enrollmentId: { in: enrollmentIds } } });
        }
        await prisma.enrollment.deleteMany({ where: { kelasId: { in: createdKelasIds } } });
        await prisma.sesiKuliah.deleteMany({ where: { kelasId: { in: createdKelasIds } } });
        await prisma.discussion.deleteMany({ where: { kelasId: { in: createdKelasIds } } });
        await prisma.kelasKuliah.deleteMany({ where: { id: { in: createdKelasIds } } });
      }
      if (createdTxIds.length > 0 || createdUserIds.length > 0) {
        await prisma.transaction.deleteMany({
          where: {
            OR: [
              ...(createdTxIds.length > 0 ? [{ id: { in: createdTxIds } }] : []),
              ...(createdUserIds.length > 0 ? [{ userId: { in: createdUserIds } }] : []),
            ],
          },
        });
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
    } finally {
      if (server) {
        server.closeAllConnections?.();
        await new Promise<void>((resolve, reject) =>
          server.close((err) => (err ? reject(err) : resolve()))
        );
      }
      await prisma.$disconnect();
    }
  });

  it('T1-01: Creates & updates KelasKuliah with schedule/location and rejects overlapping KRS schedule', async () => {
    const [mkARes, mkBRes] = await Promise.all([
      fetch(`${baseUrl}/api/v1/academic/mata-kuliah`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          prodi_id: prodiMnjId,
          kode_mk: `T1A-${runId}`,
          nama_mk: 'Akuntansi Keuangan T1',
          sks: 3,
          semester_paket: 1,
        }),
      }),
      fetch(`${baseUrl}/api/v1/academic/mata-kuliah`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          prodi_id: prodiMnjId,
          kode_mk: `T1B-${runId}`,
          nama_mk: 'Statistika Bisnis T1',
          sks: 3,
          semester_paket: 1,
        }),
      }),
    ]);
    assert.equal(mkARes.status, 201);
    assert.equal(mkBRes.status, 201);
    mkAId = ((await mkARes.json()) as { data: { id: string } }).data.id;
    mkBId = ((await mkBRes.json()) as { data: { id: string } }).data.id;
    createdMkIds.push(mkAId, mkBId);

    const kARes = await fetch(`${baseUrl}/api/v1/academic/kelas`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        mata_kuliah_id: mkAId,
        tahun_akademik_id: taActiveId,
        dosen_id: dosenProfileId,
        nama_kelas: 'A',
        kuota: 30,
        bobot_presensi: 15,
        bobot_tugas: 25,
        bobot_uts: 30,
        bobot_uas: 30,
        metode_pembelajaran: 'Tuweb / Tuton',
        hari: 'Senin',
        jam_mulai: '08:00',
        jam_selesai: '10:30',
        lokasi: 'R.201',
        tanggal_mulai: '2026-09-07',
      }),
    });
    assert.equal(kARes.status, 201);
    const kABody = (await kARes.json()) as {
      data: { id: string; hari: string; lokasi: string; jamMulai: string };
    };
    kelasAId = kABody.data.id;
    createdKelasIds.push(kelasAId);
    assert.equal(kABody.data.hari, 'Senin');
    assert.equal(kABody.data.jamMulai, '08:00');
    assert.equal(kABody.data.lokasi, 'R.201');

    // Update schedule location
    const patchRes = await fetch(`${baseUrl}/api/v1/academic/kelas/${kelasAId}`, {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ lokasi: 'R.305 Hybrid' }),
    });
    assert.equal(patchRes.status, 200);
    const patchBody = (await patchRes.json()) as { data: { lokasi: string } };
    assert.equal(patchBody.data.lokasi, 'R.305 Hybrid');

    // Create overlapping class B on Senin 09:00-11:00
    const kBRes = await fetch(`${baseUrl}/api/v1/academic/kelas`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        mata_kuliah_id: mkBId,
        tahun_akademik_id: taActiveId,
        dosen_id: dosenBProfileId,
        nama_kelas: 'A',
        kuota: 30,
        bobot_presensi: 15,
        bobot_tugas: 25,
        bobot_uts: 30,
        bobot_uas: 30,
        metode_pembelajaran: 'TTM',
        hari: 'Senin',
        jam_mulai: '09:00',
        jam_selesai: '11:00',
        lokasi: 'R.306',
      }),
    });
    assert.equal(kBRes.status, 201);
    kelasBId = ((await kBRes.json()) as { data: { id: string } }).data.id;
    createdKelasIds.push(kelasBId);

    // Enroll class A -> draft
    const enrollARes = await fetch(`${baseUrl}/api/v1/academic/krs/enroll`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${mhsToken}`,
      },
      body: JSON.stringify({ kelas_id: kelasAId }),
    });
    assert.equal(enrollARes.status, 201);
    enrollmentAId = ((await enrollARes.json()) as { data: { id: string; status: string } }).data.id;

    // Enrolling class B must fail with 409 conflict due to Senin schedule overlap
    const enrollBRes = await fetch(`${baseUrl}/api/v1/academic/krs/enroll`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${mhsToken}`,
      },
      body: JSON.stringify({ kelas_id: kelasBId }),
    });
    assert.equal(enrollBRes.status, 409);
  });

  it('T1-02: Draft KRS is excluded from student/overview & student/schedule until PA approves', async () => {
    const [ovRes, schRes] = await Promise.all([
      fetch(`${baseUrl}/api/v1/academic/student/overview`, {
        headers: { authorization: `Bearer ${mhsToken}` },
      }),
      fetch(`${baseUrl}/api/v1/academic/student/schedule?tahun_akademik_id=${taActiveId}`, {
        headers: { authorization: `Bearer ${mhsToken}` },
      }),
    ]);
    assert.equal(ovRes.status, 200);
    assert.equal(schRes.status, 200);

    const ovBody = (await ovRes.json()) as {
      data: { draft_krs_count: number; upcoming_tasks: unknown[]; exams: unknown[] };
    };
    const schBody = (await schRes.json()) as {
      data: { draft_krs_count: number; schedules: unknown[] };
    };

    assert.equal(ovBody.data.draft_krs_count, 1);
    assert.equal(ovBody.data.upcoming_tasks.length, 0);
    assert.equal(ovBody.data.exams.length, 0);
    assert.equal(schBody.data.draft_krs_count, 1);
    assert.equal(schBody.data.schedules.length, 0);
  });

  it('T1-03: Idempotent TUITION billing, RBAC confirm guard, and 409 TUITION_UNPAID block on PA approval', async () => {
    const billPayload = {
      tahun_akademik_id: taActiveId,
      billing_title: `SPP T1 ${runId}`,
      amount: 2500000,
      due_date: '2020-01-15',
      user_id: mhsUserId,
    };

    const firstCreate = await fetch(`${baseUrl}/api/v1/billing/admin/tuition`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(billPayload),
    });
    assert.equal(firstCreate.status, 201);
    const firstBody = (await firstCreate.json()) as {
      data: { created_count: number; skipped_count: number; bills: Array<{ id: string }> };
    };
    assert.equal(firstBody.data.created_count, 1);
    assert.equal(firstBody.data.skipped_count, 0);
    tuitionTxId = firstBody.data.bills[0].id;
    createdTxIds.push(tuitionTxId);

    // Repeat same payload -> idempotent skip
    const secondCreate = await fetch(`${baseUrl}/api/v1/billing/admin/tuition`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(billPayload),
    });
    assert.equal(secondCreate.status, 201);
    const secondBody = (await secondCreate.json()) as {
      data: { created_count: number; skipped_count: number };
    };
    assert.equal(secondBody.data.created_count, 0);
    assert.equal(secondBody.data.skipped_count, 1);

    // List TUITION bills
    const listTuition = await fetch(`${baseUrl}/api/v1/billing/admin/tuition?status=pending`, {
      headers: { authorization: `Bearer ${adminToken}` },
    });
    assert.equal(listTuition.status, 200);
    const listBody = (await listTuition.json()) as { data: Array<{ id: string }> };
    assert.ok(listBody.data.some((tx) => tx.id === tuitionTxId));

    // admin_academy is blocked from confirming TUITION manual payment
    const academyConfirm = await fetch(
      `${baseUrl}/api/v1/billing/admin/transactions/${tuitionTxId}/confirm`,
      {
        method: 'PATCH',
        headers: { authorization: `Bearer ${academyAdminToken}` },
      }
    );
    assert.equal(academyConfirm.status, 403);

    // Dosen PA sees overdue_count === 1 and is blocked with 409 TUITION_UNPAID
    const adviseesRes = await fetch(`${baseUrl}/api/v1/academic/pa/advisees`, {
      headers: { authorization: `Bearer ${dosenToken}` },
    });
    assert.equal(adviseesRes.status, 200);
    const adviseesBody = (await adviseesRes.json()) as {
      data: Array<{ id: string; tuition_summary?: { overdue_count: number; pending_count: number } }>;
    };
    const adv = adviseesBody.data.find((a) => a.id === mhsProfileId);
    assert.equal(adv?.tuition_summary?.overdue_count, 1);
    assert.equal(adv?.tuition_summary?.pending_count, 1);

    const blockedApprove = await fetch(
      `${baseUrl}/api/v1/academic/krs/${enrollmentAId}/status`,
      {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${dosenToken}`,
        },
        body: JSON.stringify({ status: 'approved' }),
      }
    );
    assert.equal(blockedApprove.status, 409);
    const blockedBody = (await blockedApprove.json()) as { error_code: string };
    assert.equal(blockedBody.error_code, ERROR_CODES.TUITION_UNPAID);

    // admin_akademik settles TUITION -> PA approve succeeds & schedule appears
    const settleRes = await fetch(
      `${baseUrl}/api/v1/billing/admin/transactions/${tuitionTxId}/confirm`,
      {
        method: 'PATCH',
        headers: { authorization: `Bearer ${adminToken}` },
      }
    );
    assert.equal(settleRes.status, 200);

    const approveOk = await fetch(`${baseUrl}/api/v1/academic/krs/${enrollmentAId}/status`, {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${dosenToken}`,
      },
      body: JSON.stringify({ status: 'approved' }),
    });
    assert.equal(approveOk.status, 200);

    const schAfter = await fetch(
      `${baseUrl}/api/v1/academic/student/schedule?tahun_akademik_id=${taActiveId}`,
      { headers: { authorization: `Bearer ${mhsToken}` } }
    );
    assert.equal(schAfter.status, 200);
    const schAfterBody = (await schAfter.json()) as {
      data: { draft_krs_count: number; schedules: Array<{ kelas_id: string; lokasi: string }> };
    };
    assert.equal(schAfterBody.data.draft_krs_count, 0);
    assert.equal(schAfterBody.data.schedules.length, 1);
    assert.equal(schAfterBody.data.schedules[0].kelas_id, kelasAId);
    assert.equal(schAfterBody.data.schedules[0].lokasi, 'R.305 Hybrid');
  });

  it('T1-04: Returns riwayat_nilai_mk (SUDAH_LULUS / MENGULANG) on catalog & my KRS', async () => {
    const oldKelas = await prisma.kelasKuliah.create({
      data: {
        mataKuliahId: mkBId,
        tahunAkademikId: taOldId,
        dosenId: dosenProfileId,
        namaKelas: 'Z',
        kuota: 30,
      },
    });
    createdKelasIds.push(oldKelas.id);

    const oldEnrollment = await prisma.enrollment.create({
      data: {
        mahasiswaId: mhsProfileId,
        kelasId: oldKelas.id,
        status: 'approved',
      },
    });
    await prisma.nilaiAkhir.create({
      data: {
        enrollmentId: oldEnrollment.id,
        skorPresensi: 90,
        skorTugas: 85,
        skorUts: 88,
        skorUas: 92,
        skorTotal: 89,
        nilaiHuruf: 'A',
        bobotMutu: 4.0,
        isLulus: true,
        isFinalized: true,
      },
    });

    const kelasRes = await fetch(`${baseUrl}/api/v1/academic/kelas`, {
      headers: { authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(kelasRes.status, 200);
    const kelasBody = (await kelasRes.json()) as {
      data: Array<{
        id: string;
        riwayat_nilai_mk?: { status: string; nilai_huruf: string | null };
      }>;
    };
    const itemB = kelasBody.data.find((k) => k.id === kelasBId);
    assert.deepEqual(itemB?.riwayat_nilai_mk, { status: 'SUDAH_LULUS', nilai_huruf: 'A' });
    const itemA = kelasBody.data.find((k) => k.id === kelasAId);
    assert.deepEqual(itemA?.riwayat_nilai_mk, { status: 'BELUM_DITEMPUH', nilai_huruf: null });

    const myKrsRes = await fetch(`${baseUrl}/api/v1/academic/krs/me`, {
      headers: { authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(myKrsRes.status, 200);
    const myKrsBody = (await myKrsRes.json()) as {
      data: Array<{ id: string; riwayat_nilai_mk?: { status: string; nilai_huruf: string | null } }>;
    };
    const krsA = myKrsBody.data.find((e) => e.id === enrollmentAId);
    assert.deepEqual(krsA?.riwayat_nilai_mk, { status: 'BELUM_DITEMPUH', nilai_huruf: null });
  });

  it('T1-05: Enforces AcademicPolicy.requireTutonActivation on ONLINE_ASYNC classes until student activates Tuton', async () => {
    const sesiRes = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasAId}/sesi`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${dosenToken}`,
      },
      body: JSON.stringify({
        pertemuan_ke: 1,
        judul: 'Pertemuan Tuton 1',
        delivery_mode: 'ONLINE_ASYNC',
      }),
    });
    assert.equal(sesiRes.status, 201);
    assert.ok(previousPolicyId, 'Default AcademicPolicy harus tersedia');

    await prisma.academicPolicy.update({
      where: { id: previousPolicyId },
      data: { requireTutonActivation: true },
    });

    try {
      const deniedRes = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasAId}/sesi`, {
        headers: { authorization: `Bearer ${mhsToken}` },
      });
      assert.equal(deniedRes.status, 403);
      const deniedBody = (await deniedRes.json()) as { error_code: string };
      assert.equal(deniedBody.error_code, ERROR_CODES.TUTON_ACTIVATION_REQUIRED);

      const activateRes = await fetch(
        `${baseUrl}/api/v1/academic/krs/${enrollmentAId}/activate-tuton`,
        {
          method: 'PATCH',
          headers: { authorization: `Bearer ${mhsToken}` },
        }
      );
      assert.equal(activateRes.status, 200);

      const allowedRes = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasAId}/sesi`, {
        headers: { authorization: `Bearer ${mhsToken}` },
      });
      assert.equal(allowedRes.status, 200);
    } finally {
      await prisma.academicPolicy.update({
        where: { id: previousPolicyId },
        data: { requireTutonActivation: previousRequireTuton },
      });
    }
  });
});
