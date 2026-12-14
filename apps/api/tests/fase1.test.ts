import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {
  CreateKelasKuliahSchema,
  CreateTahunAkademikSchema,
  CreateTuitionBillSchema,
  ERROR_CODES,
  SiadakImportKrsSchema,
  UpdateKelasKuliahSchema,
} from '@mystiepi/shared';
import { createApp } from '../src/app.js';
import { assertValidEnrollmentTransition } from '../src/modules/academic/academic.service.js';
import { AppError } from '../src/shared/errors/AppError.js';

describe('Fase 1 - Academic Shared Contracts', () => {
  it('rejects KelasKuliah weights when sum is not 100', () => {
    const bad = CreateKelasKuliahSchema.safeParse({
      mata_kuliah_id: '550e8400-e29b-41d4-a716-446655440000',
      tahun_akademik_id: '550e8400-e29b-41d4-a716-446655440001',
      dosen_id: '550e8400-e29b-41d4-a716-446655440002',
      nama_kelas: 'A',
      kuota: 40,
      bobot_presensi: 10,
      bobot_tugas: 20,
      bobot_uts: 30,
      bobot_uas: 30,
    });
    assert.equal(bad.success, false);

    const ok = CreateKelasKuliahSchema.safeParse({
      mata_kuliah_id: '550e8400-e29b-41d4-a716-446655440000',
      tahun_akademik_id: '550e8400-e29b-41d4-a716-446655440001',
      dosen_id: '550e8400-e29b-41d4-a716-446655440002',
      nama_kelas: 'A',
      kuota: 40,
      bobot_presensi: 15,
      bobot_tugas: 25,
      bobot_uts: 30,
      bobot_uas: 30,
    });
    assert.equal(ok.success, true);
  });

  it('rejects TahunAkademik when krs_end_at <= krs_start_at', () => {
    const bad = CreateTahunAkademikSchema.safeParse({
      kode: '20261',
      nama: '2026/2027 Ganjil',
      is_active: true,
      krs_start_at: '2026-09-10T00:00:00Z',
      krs_end_at: '2026-09-01T00:00:00Z',
    });
    assert.equal(bad.success, false);
  });

  it('validates SiadakImportKrsSchema and normalizes kode_mk to uppercase', () => {
    const ok = SiadakImportKrsSchema.safeParse({
      rows: [
        {
          nim: '202601001',
          kode_mk: 'mnj101',
          kode_tahun_akademik: '20261',
          nama_kelas: 'A',
        },
      ],
    });
    assert.equal(ok.success, true);
    if (ok.success) {
      assert.equal(ok.data.rows[0].kode_mk, 'MNJ101');
    }
  });

  it('validates KelasKuliah schedule fields and rejects jam_selesai <= jam_mulai', () => {
    const basePayload = {
      mata_kuliah_id: '550e8400-e29b-41d4-a716-446655440000',
      tahun_akademik_id: '550e8400-e29b-41d4-a716-446655440001',
      dosen_id: '550e8400-e29b-41d4-a716-446655440002',
      nama_kelas: 'A',
      kuota: 40,
      bobot_presensi: 15,
      bobot_tugas: 25,
      bobot_uts: 30,
      bobot_uas: 30,
    };

    const badTime = CreateKelasKuliahSchema.safeParse({
      ...basePayload,
      hari: 'Senin',
      jam_mulai: '10:00',
      jam_selesai: '09:00',
    });
    assert.equal(badTime.success, false);

    const badEqualTime = UpdateKelasKuliahSchema.safeParse({
      hari: 'Selasa',
      jam_mulai: '08:00',
      jam_selesai: '08:00',
    });
    assert.equal(badEqualTime.success, false);

    const okSchedule = CreateKelasKuliahSchema.safeParse({
      ...basePayload,
      metode_pembelajaran: 'Tuweb / Tuton',
      hari: 'Rabu',
      jam_mulai: '08:00',
      jam_selesai: '10:30',
      lokasi: 'LMS MySTIEPI (Online)',
      tanggal_mulai: '2026-09-01',
    });
    assert.equal(okSchedule.success, true);
  });

  it('validates CreateTuitionBillSchema and exposes Tahap 1 error codes', () => {
    assert.equal(ERROR_CODES.TUITION_UNPAID, 'TUITION_UNPAID');
    assert.equal(ERROR_CODES.TUTON_ACTIVATION_REQUIRED, 'TUTON_ACTIVATION_REQUIRED');

    const badAmount = CreateTuitionBillSchema.safeParse({
      tahun_akademik_id: '550e8400-e29b-41d4-a716-446655440001',
      billing_title: 'SPP Semester Ganjil 2026/2027',
      amount: 0,
      due_date: '2026-09-30',
    });
    assert.equal(badAmount.success, false);

    const okBill = CreateTuitionBillSchema.safeParse({
      tahun_akademik_id: '550e8400-e29b-41d4-a716-446655440001',
      billing_title: 'SPP Semester Ganjil 2026/2027',
      amount: 2500000,
      due_date: '2026-09-30',
    });
    assert.equal(okBill.success, true);
  });
});

describe('Fase 1 - Enrollment State Machine', () => {
  it('allows draft -> approved and approved -> dropped', () => {
    assert.doesNotThrow(() => assertValidEnrollmentTransition('draft', 'approved'));
    assert.doesNotThrow(() => assertValidEnrollmentTransition('draft', 'dropped'));
    assert.doesNotThrow(() => assertValidEnrollmentTransition('approved', 'dropped'));
  });

  it('blocks invalid transitions like dropped -> approved or approved -> draft', () => {
    assert.throws(
      () => assertValidEnrollmentTransition('dropped', 'approved'),
      (err: unknown) =>
        err instanceof AppError &&
        err.statusCode === 409 &&
        err.errorCode === ERROR_CODES.INVALID_STATE_TRANSITION
    );

    assert.throws(
      () => assertValidEnrollmentTransition('approved', 'draft'),
      (err: unknown) =>
        err instanceof AppError &&
        err.statusCode === 409 &&
        err.errorCode === ERROR_CODES.INVALID_STATE_TRANSITION
    );
  });
});

describe('Fase 1 - Academic Routes Auth Protection', () => {
  it('blocks unauthenticated access to /api/v1/academic/prodi with 401', async () => {
    const app = createApp();
    const server = http.createServer(app);

    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });

    try {
      const addr = server.address();
      assert.ok(addr && typeof addr !== 'string');
      const res = await fetch(`http://127.0.0.1:${addr.port}/api/v1/academic/prodi`);
      assert.equal(res.status, 401);
      const body = (await res.json()) as { success: boolean; error_code: string };
      assert.equal(body.success, false);
      assert.equal(body.error_code, ERROR_CODES.UNAUTHORIZED);

      const tuitionRes = await fetch(`http://127.0.0.1:${addr.port}/api/v1/billing/admin/tuition`);
      assert.equal(tuitionRes.status, 401);
      const tuitionBody = (await tuitionRes.json()) as { success: boolean; error_code: string };
      assert.equal(tuitionBody.success, false);
      assert.equal(tuitionBody.error_code, ERROR_CODES.UNAUTHORIZED);
    } finally {
      await new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    }
  });
});
