import 'dotenv/config';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import {
  ERROR_CODES,
  UpdateKrsPreferencesSchema,
  UpdateTutonConsentSchema,
} from '@mystiepi/shared';
import { createApp } from '../src/app.js';
import { prisma } from '../src/config/prisma.js';
import { hasExamSlotConflict } from '../src/modules/academic/academic.helpers.js';
import { calculateKrsRegistrationFee } from '../src/modules/academic/academic.krs-ut.service.js';

describe('Phase 2 - Pure Helpers & Shared Contracts', () => {
  it('detects exam slot clashes cleanly and calculates SIPAS vs Reguler registration fees', () => {
    assert.equal(hasExamSlotConflict('11', '11'), true);
    assert.equal(hasExamSlotConflict(' 24 ', '24'), true);
    assert.equal(hasExamSlotConflict('11', '12'), false);
    assert.equal(hasExamSlotConflict(null, '11'), false);

    assert.equal(
      calculateKrsRegistrationFee('SIPAS_NON_TTM', [
        { jenisPengambilan: 'PAKET', sks: 3 },
        { jenisPengambilan: 'PAKET', sks: 4 },
      ]),
      1_300_000
    );
    assert.equal(
      calculateKrsRegistrationFee('SIPAS_NON_TTM', [
        { jenisPengambilan: 'PAKET', sks: 3 },
        { jenisPengambilan: 'ULANG', sks: 2 },
      ]),
      1_600_000
    );
    assert.equal(
      calculateKrsRegistrationFee('REGULER_NON_PAKET', [
        { jenisPengambilan: 'REGULER', sks: 3 },
        { jenisPengambilan: 'REGULER', sks: 3 },
      ]),
      900_000
    );

    assert.equal(
      UpdateKrsPreferencesSchema.safeParse({
        wilayah_ujian: '24 - Bandung',
        skema_ujian: 'Objektif',
      }).success,
      true
    );
    assert.equal(UpdateTutonConsentSchema.safeParse({ items: [] }).success, false);
  });
});

describe('Phase 2 - Live KRS Exam Slot, Registration Billing & Update Tuton Flow', () => {
  const runId = crypto.randomUUID().slice(0, 8);
  let server: http.Server;
  let baseUrl = '';
  let adminToken = '';
  let mhsToken = '';
  let previousActiveTaId: string | null = null;
  let prodiMnjId = '';
  let dosenProfileId = '';
  let mhsProfileId = '';

  const createdUserIds: string[] = [];
  const createdTaIds: string[] = [];
  const createdMkIds: string[] = [];
  const createdKelasIds: string[] = [];

  let taActiveId = '';
  let kelasSlot11AId = '';
  let kelasSlot11BId = '';
  let kelasSlot22Id = '';
  let enrollmentAId = '';
  let enrollmentBId = '';
  let billingTxId = '';

  before(async () => {
    await prisma.$connect();
    server = http.createServer(createApp());
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address();
    assert.ok(addr && typeof addr !== 'string');
    baseUrl = `http://127.0.0.1:${addr.port}`;

    const [mnj, prevTa] = await Promise.all([
      prisma.programStudi.findUnique({ where: { kodeProdi: 'MNJ' } }),
      prisma.tahunAkademik.findFirst({ where: { isActive: true }, select: { id: true } }),
    ]);
    assert.ok(mnj, 'Seed Prodi MNJ harus ada di DB');
    prodiMnjId = mnj.id;
    previousActiveTaId = prevTa?.id ?? null;

    const adminLogin = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier: 'admin.akademik@stiepi.ac.id', password: 'password123' }),
    });
    assert.equal(adminLogin.status, 200);
    adminToken = ((await adminLogin.json()) as { data: { access_token: string } }).data
      .access_token;

    const dsnRes = await fetch(`${baseUrl}/api/v1/users/dosen`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        email: `p2.dosen.${runId}@stiepi.ac.id`,
        password: 'Password123!',
        nama_lengkap: `Dosen P2 ${runId}`,
        nidn: `P2D-${runId}`,
        prodi_id: prodiMnjId,
      }),
    });
    const dsnRaw = await dsnRes.text();
    assert.equal(dsnRes.status, 201, dsnRaw);
    const dsnJson = JSON.parse(dsnRaw) as {
      data: { user: { id: string }; profile: { id: string } };
    };
    createdUserIds.push(dsnJson.data.user.id);
    dosenProfileId = dsnJson.data.profile.id;

    const mhsNim = `P2M-${runId}`;
    const mhsRes = await fetch(`${baseUrl}/api/v1/users/mahasiswa`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        email: `p2.mhs.${runId}@stiepi.ac.id`,
        password: 'Password123!',
        nama_lengkap: `Mahasiswa P2 ${runId}`,
        nim: mhsNim,
        prodi_id: prodiMnjId,
        angkatan: 2026,
        dosen_pa_id: dosenProfileId,
      }),
    });
    const mhsRaw = await mhsRes.text();
    assert.equal(mhsRes.status, 201, mhsRaw);
    const mhsJson = JSON.parse(mhsRaw) as {
      data: { user: { id: string }; profile: { id: string } };
    };
    createdUserIds.push(mhsJson.data.user.id);
    mhsProfileId = mhsJson.data.profile.id;

    await prisma.mahasiswaProfile.update({
      where: { id: mhsProfileId },
      data: { skemaLayanan: 'SIPAS_NON_TTM', sksMaksimal: 20 },
    });

    const mhsLogin = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ identifier: mhsNim, password: 'Password123!' }),
    });
    assert.equal(mhsLogin.status, 200);
    mhsToken = ((await mhsLogin.json()) as { data: { access_token: string } }).data.access_token;

    const randCode = String(Math.floor(80000 + Math.random() * 9000));
    const taRes = await fetch(`${baseUrl}/api/v1/academic/tahun-akademik`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        kode: randCode,
        nama: `Masa P2 ${runId}`,
        is_active: true,
        krs_start_at: new Date(Date.now() - 86400_000).toISOString(),
        krs_end_at: new Date(Date.now() + 86400_000 * 7).toISOString(),
      }),
    });
    assert.equal(taRes.status, 201);
    taActiveId = ((await taRes.json()) as { data: { id: string } }).data.id;
    createdTaIds.push(taActiveId);

    const mkSpec = [
      { kode: `P2A-${runId}`, nama: 'Manajemen Risiko P2', sks: 3, slot: '11' },
      { kode: `P2B-${runId}`, nama: 'Akuntansi P2 Clash', sks: 3, slot: '11' },
      { kode: `P2C-${runId}`, nama: 'Digital Ekonomi P2', sks: 3, slot: '22' },
    ];
    for (const [idx, spec] of mkSpec.entries()) {
      const mkRes = await fetch(`${baseUrl}/api/v1/academic/mata-kuliah`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          prodi_id: prodiMnjId,
          kode_mk: spec.kode,
          nama_mk: spec.nama,
          sks: spec.sks,
          semester_paket: 1,
          kode_waktu_ujian: spec.slot,
        }),
      });
      assert.equal(mkRes.status, 201);
      const mkId = ((await mkRes.json()) as { data: { id: string } }).data.id;
      createdMkIds.push(mkId);

      const kelasRes = await fetch(`${baseUrl}/api/v1/academic/kelas`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          mata_kuliah_id: mkId,
          tahun_akademik_id: taActiveId,
          dosen_id: dosenProfileId,
          nama_kelas: `A${idx + 1}`,
          kuota: 30,
          hari: ['Senin', 'Selasa', 'Rabu'][idx],
          jam_mulai: '08:00',
          jam_selesai: '10:00',
        }),
      });
      assert.equal(kelasRes.status, 201);
      const kelasId = ((await kelasRes.json()) as { data: { id: string } }).data.id;
      createdKelasIds.push(kelasId);
      if (idx === 0) kelasSlot11AId = kelasId;
      if (idx === 1) kelasSlot11BId = kelasId;
      if (idx === 2) kelasSlot22Id = kelasId;
    }
  });

  after(async () => {
    try {
      if (previousActiveTaId) {
        await prisma.tahunAkademik.update({
          where: { id: previousActiveTaId },
          data: { isActive: true },
        });
      }
      if (createdKelasIds.length > 0) {
        await prisma.enrollment.deleteMany({ where: { kelasId: { in: createdKelasIds } } });
        await prisma.sesiKuliah.deleteMany({ where: { kelasId: { in: createdKelasIds } } });
        await prisma.discussion.deleteMany({ where: { kelasId: { in: createdKelasIds } } });
        await prisma.kelasKuliah.deleteMany({ where: { id: { in: createdKelasIds } } });
      }
      if (createdUserIds.length > 0) {
        await prisma.activityLog.deleteMany({ where: { userId: { in: createdUserIds } } });
        await prisma.transaction.deleteMany({ where: { userId: { in: createdUserIds } } });
      }
      if (createdMkIds.length > 0) {
        await prisma.mataKuliah.deleteMany({ where: { id: { in: createdMkIds } } });
      }
      if (createdTaIds.length > 0) {
        await prisma.tahunAkademik.deleteMany({ where: { id: { in: createdTaIds } } });
      }
      if (createdUserIds.length > 0) {
        await prisma.mahasiswaProfile.deleteMany({ where: { userId: { in: createdUserIds } } });
        await prisma.dosenProfile.deleteMany({ where: { userId: { in: createdUserIds } } });
        await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
      }
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it('rejects exam slot clash (kodeWaktuUjian) & blocks partial drop of PAKET SIPAS', async () => {
    const enrARes = await fetch(`${baseUrl}/api/v1/academic/krs/enroll`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${mhsToken}`,
      },
      body: JSON.stringify({ kelas_id: kelasSlot11AId, jenis_pengambilan: 'PAKET' }),
    });
    assert.equal(enrARes.status, 201);
    enrollmentAId = ((await enrARes.json()) as { data: { id: string } }).data.id;

    // Different class day (Selasa), different MK, SAME kodeWaktuUjian ('11') -> 409 CONFLICT
    const clashRes = await fetch(`${baseUrl}/api/v1/academic/krs/enroll`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${mhsToken}`,
      },
      body: JSON.stringify({ kelas_id: kelasSlot11BId, jenis_pengambilan: 'PAKET' }),
    });
    assert.equal(clashRes.status, 409);
    const clashBody = (await clashRes.json()) as { error_code: string; message: string };
    assert.equal(clashBody.error_code, ERROR_CODES.CONFLICT);
    assert.match(clashBody.message, /Kode waktu ujian \(11\) bentrok/i);

    // Partial drop of PAKET on SIPAS_NON_TTM -> 403 FORBIDDEN
    const dropRes = await fetch(`${baseUrl}/api/v1/academic/krs/${enrollmentAId}/status`, {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${mhsToken}`,
      },
      body: JSON.stringify({ status: 'dropped' }),
    });
    assert.equal(dropRes.status, 403);

    // Non-clashing slot ('22') succeeds
    const enrCRes = await fetch(`${baseUrl}/api/v1/academic/krs/enroll`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${mhsToken}`,
      },
      body: JSON.stringify({ kelas_id: kelasSlot22Id, jenis_pengambilan: 'PAKET' }),
    });
    assert.equal(enrCRes.status, 201);
    enrollmentBId = ((await enrCRes.json()) as { data: { id: string } }).data.id;
  });

  it('requires Wilayah/Skema Ujian before generating idempotent KRS Billing and promotes enrollment on settlement', async () => {
    const blockedRes = await fetch(`${baseUrl}/api/v1/academic/krs/billing`, {
      method: 'POST',
      headers: { authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(blockedRes.status, 400);

    const prefRes = await fetch(`${baseUrl}/api/v1/academic/krs/preferences`, {
      method: 'PATCH',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${mhsToken}`,
      },
      body: JSON.stringify({
        wilayah_ujian: '24 - Bandung',
        skema_ujian: 'Objektif',
        skema_layanan: 'SIPAS_NON_TTM',
      }),
    });
    assert.equal(prefRes.status, 200);

    const bill1 = await fetch(`${baseUrl}/api/v1/academic/krs/billing`, {
      method: 'POST',
      headers: { authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(bill1.status, 201);
    const bill1Json = (await bill1.json()) as {
      data: { idempotent: boolean; transaction: { id: string; orderId: string; amount: string } };
    };
    assert.equal(bill1Json.data.idempotent, false);
    assert.equal(Number(bill1Json.data.transaction.amount), 1_300_000);
    billingTxId = bill1Json.data.transaction.id;

    // Second call returns the exact same pending billing idempotently
    const bill2 = await fetch(`${baseUrl}/api/v1/academic/krs/billing`, {
      method: 'POST',
      headers: { authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(bill2.status, 200);
    const bill2Json = (await bill2.json()) as {
      data: { idempotent: boolean; transaction: { id: string } };
    };
    assert.equal(bill2Json.data.idempotent, true);
    assert.equal(bill2Json.data.transaction.id, billingTxId);

    // Sandbox payment settlement auto-promotes draft KRS enrollments -> approved + tuton activated
    const settleRes = await fetch(
      `${baseUrl}/api/v1/billing/transactions/${billingTxId}/sandbox-settle`,
      {
        method: 'POST',
        headers: { authorization: `Bearer ${mhsToken}` },
      }
    );
    assert.equal(settleRes.status, 200);

    const metaRes = await fetch(`${baseUrl}/api/v1/academic/krs/workspace`, {
      headers: { authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(metaRes.status, 200);
    const metaJson = (await metaRes.json()) as {
      data: { sks_breakdown: { maks_sks: number; sks_paket: number; sisa_sks: number } };
    };
    assert.equal(metaJson.data.sks_breakdown.maks_sks, 20);
    assert.equal(metaJson.data.sks_breakdown.sks_paket, 6);
    assert.equal(metaJson.data.sks_breakdown.sisa_sks, 14);
  });

  it('manages centralized Update Tuton consent linked to billing and enforces kelas access gate', async () => {
    const listRes = await fetch(`${baseUrl}/api/v1/academic/krs/tuton-consent`, {
      headers: { authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(listRes.status, 200);
    const listJson = (await listRes.json()) as {
      data: { items: Array<{ enrollment_id: string; nomor_billing: string | null; status_mata_kuliah: string; ikut_tuton: boolean }> };
    };
    const itemA = listJson.data.items.find((i) => i.enrollment_id === enrollmentAId);
    assert.ok(itemA);
    assert.ok(itemA.nomor_billing);
    assert.equal(itemA.status_mata_kuliah, 'approved');
    assert.equal(itemA.ikut_tuton, true);

    // Opt-out of Tuton for kelasSlot22Id -> requireKelasAccess must block with 403
    const updateOut = await fetch(`${baseUrl}/api/v1/academic/krs/tuton-consent`, {
      method: 'PUT',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${mhsToken}`,
      },
      body: JSON.stringify({
        items: [{ enrollment_id: enrollmentBId, ikut_tuton: false }],
      }),
    });
    assert.equal(updateOut.status, 200);

    const blockedSesi = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasSlot22Id}/sesi`, {
      headers: { authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(blockedSesi.status, 403);
    const blockedBody = (await blockedSesi.json()) as { error_code: string };
    assert.equal(blockedBody.error_code, ERROR_CODES.TUTON_ACTIVATION_REQUIRED);

    // Opt-in back -> class access restored cleanly (200)
    const updateIn = await fetch(`${baseUrl}/api/v1/academic/krs/tuton-consent`, {
      method: 'PUT',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${mhsToken}`,
      },
      body: JSON.stringify({
        items: [{ enrollment_id: enrollmentBId, ikut_tuton: true }],
      }),
    });
    assert.equal(updateIn.status, 200);

    const openSesi = await fetch(`${baseUrl}/api/v1/learning/kelas/${kelasSlot22Id}/sesi`, {
      headers: { authorization: `Bearer ${mhsToken}` },
    });
    assert.equal(openSesi.status, 200);
  });
});
