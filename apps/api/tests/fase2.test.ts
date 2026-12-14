import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {
  CreateExamSchema,
  CreateLiveSessionSchema,
  CreateSesiKuliahSchema,
  CreateTugasSchema,
  ERROR_CODES,
  InitTutonTemplateSchema,
  ReviewDispensasiSchema,
  SubmitTugasSchema,
} from '@mystiepi/shared';
import { createApp } from '../src/app.js';
import { assertValidDispensationTransition } from '../src/modules/dispensation/dispensation.service.js';
import {
  assertValidSubmissionTransition,
  evaluateAttendanceWindow,
  evaluateSubmissionTiming,
} from '../src/modules/learning/learning.service.js';
import { AppError } from '../src/shared/errors/AppError.js';

describe('Fase 2 - Learning & Dispensation Contracts', () => {
  it('validates SubmitTugasSchema SHA-256 hash format', () => {
    const bad = SubmitTugasSchema.safeParse({
      file_url: '/storage/tugas1.pdf',
      file_hash: 'not-a-sha256',
    });
    assert.equal(bad.success, false);

    const ok = SubmitTugasSchema.safeParse({
      file_url: '/storage/tugas1.pdf',
      file_hash: 'a'.repeat(64),
    });
    assert.equal(ok.success, true);
  });

  it('rejects CreateTugasSchema when hard_cutoff_at < deadline_at', () => {
    const bad = CreateTugasSchema.safeParse({
      judul: 'Analisis Kredit Bank',
      instruksi: 'Buat analisis kredit korporasi',
      deadline_at: '2026-10-10T23:59:00Z',
      hard_cutoff_at: '2026-10-09T23:59:00Z',
    });
    assert.equal(bad.success, false);
  });

  it('requires catatan_reviewer when rejecting a dispensation', () => {
    const bad = ReviewDispensasiSchema.safeParse({ status: 'rejected' });
    assert.equal(bad.success, false);

    const ok = ReviewDispensasiSchema.safeParse({
      status: 'rejected',
      catatan_reviewer: 'Surat dokter tidak terlampir dengan jelas',
    });
    assert.equal(ok.success, true);
  });

  it('allows pertemuan_ke = 0 (Pendahuluan) and validates InitTutonTemplate & exam sesi_id', () => {
    const okZero = CreateSesiKuliahSchema.safeParse({
      pertemuan_ke: 0,
      judul: 'Pendahuluan & Orientasi Tuton',
      delivery_mode: 'ONLINE_ASYNC',
    });
    assert.equal(okZero.success, true);

    const badNeg = CreateSesiKuliahSchema.safeParse({
      pertemuan_ke: -1,
      judul: 'Invalid Session',
    });
    assert.equal(badNeg.success, false);

    const tpl = InitTutonTemplateSchema.parse({});
    assert.equal(tpl.include_pendahuluan, true);
    assert.equal(tpl.delivery_mode, 'ONLINE_ASYNC');

    const quiz = CreateExamSchema.safeParse({
      kelas_id: '550e8400-e29b-41d4-a716-446655440000',
      sesi_id: '550e8400-e29b-41d4-a716-446655440001',
      jenis: 'quiz',
      judul: 'Latihan Formatif Sesi 1',
      window_start: '2026-10-01T00:00:00Z',
      window_end: '2026-10-10T00:00:00Z',
      durasi_menit: 20,
      jumlah_soal: 5,
    });
    assert.equal(quiz.success, true);
  });
});

describe('Fase 2 - Submission Timing & Edge Cases', () => {
  const deadline = new Date('2026-10-10T10:00:00Z');

  it('treats upload within 2-minute grace period as on-time', () => {
    const res = evaluateSubmissionTiming({
      now: new Date('2026-10-10T10:01:30Z'),
      deadlineAt: deadline,
      hardCutoffAt: null,
      allowLate: false,
      lateSubmissionMode: 'reject',
      latePenaltyPerDay: 10,
      approvedExtendedDeadline: null,
    });
    assert.equal(res.isLate, false);
    assert.equal(res.penaltyPercent, 0);
  });

  it('rejects late submission when lateSubmissionMode is require_approval and no dispensation', () => {
    assert.throws(
      () =>
        evaluateSubmissionTiming({
          now: new Date('2026-10-10T10:15:00Z'),
          deadlineAt: deadline,
          hardCutoffAt: null,
          allowLate: true,
          lateSubmissionMode: 'require_approval',
          latePenaltyPerDay: 10,
          approvedExtendedDeadline: null,
        }),
      (err: unknown) =>
        err instanceof AppError &&
        err.statusCode === 409 &&
        err.errorCode === ERROR_CODES.DEADLINE_PASSED
    );
  });

  it('allows late submission without penalty when approved dispensation extends deadline', () => {
    const res = evaluateSubmissionTiming({
      now: new Date('2026-10-12T09:00:00Z'),
      deadlineAt: deadline,
      hardCutoffAt: new Date('2026-10-11T10:00:00Z'),
      allowLate: false,
      lateSubmissionMode: 'reject',
      latePenaltyPerDay: 10,
      approvedExtendedDeadline: new Date('2026-10-13T10:00:00Z'),
    });
    assert.equal(res.isLate, false);
    assert.equal(res.penaltyPercent, 0);
  });

  it('calculates daily penalty when allow_penalty is active', () => {
    const res = evaluateSubmissionTiming({
      now: new Date('2026-10-11T12:00:00Z'),
      deadlineAt: deadline,
      hardCutoffAt: new Date('2026-10-15T10:00:00Z'),
      allowLate: true,
      lateSubmissionMode: 'allow_penalty',
      latePenaltyPerDay: 10,
      approvedExtendedDeadline: null,
    });
    assert.equal(res.isLate, true);
    assert.equal(res.penaltyPercent, 20);
  });
});

describe('Fase 2 - State Machines & Route Protection', () => {
  it('prevents modifying already graded submission and reviewed dispensation', () => {
    assert.throws(
      () => assertValidSubmissionTransition('graded', 'submitted'),
      (err: unknown) =>
        err instanceof AppError && err.errorCode === ERROR_CODES.INVALID_STATE_TRANSITION
    );

    assert.throws(
      () => assertValidDispensationTransition('approved', 'rejected'),
      (err: unknown) =>
        err instanceof AppError && err.errorCode === ERROR_CODES.INVALID_STATE_TRANSITION
    );
  });

  it('blocks unauthenticated access to /api/v1/learning/rbv and /api/v1/dispensations', async () => {
    const app = createApp();
    const server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));

    try {
      const addr = server.address();
      assert.ok(addr && typeof addr !== 'string');
      const base = `http://127.0.0.1:${addr.port}`;

      const rbvRes = await fetch(`${base}/api/v1/learning/rbv`);
      assert.equal(rbvRes.status, 401);

      const dispRes = await fetch(`${base}/api/v1/dispensations`, { method: 'POST' });
      assert.equal(dispRes.status, 401);

      const gradingRes = await fetch(
        `${base}/api/v1/grading/kelas/550e8400-e29b-41d4-a716-446655440000/me`
      );
      assert.equal(gradingRes.status, 401);

      const dosenOvRes = await fetch(`${base}/api/v1/academic/dosen/overview`);
      assert.equal(dosenOvRes.status, 401);

      const tplRes = await fetch(
        `${base}/api/v1/learning/kelas/550e8400-e29b-41d4-a716-446655440000/init-tuton-template`,
        { method: 'POST' }
      );
      assert.equal(tplRes.status, 401);
    } finally {
      server.closeAllConnections?.();
      await new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
      );
    }
  });
});

describe('Fase 2 - Attendance Window & Late Evaluation', () => {
  const unlockAt = new Date('2026-12-03T07:00:00.000Z');
  const lockAt = new Date('2026-12-03T08:30:00.000Z');

  it('enforces not_open, open_ontime, open_late, and closed for scheduled ONLINE_SYNC sessions', () => {
    const tooEarly = evaluateAttendanceWindow({
      now: new Date('2026-12-03T06:40:00.000Z'),
      deliveryMode: 'ONLINE_SYNC',
      unlockAt,
      lockAt,
      openBeforeMin: 15,
      toleranceMin: 15,
    });
    assert.equal(tooEarly.state, 'not_open');

    const earlyOpen = evaluateAttendanceWindow({
      now: new Date('2026-12-03T06:50:00.000Z'),
      deliveryMode: 'ONLINE_SYNC',
      unlockAt,
      lockAt,
      openBeforeMin: 15,
      toleranceMin: 15,
    });
    assert.equal(earlyOpen.state, 'open_ontime');
    assert.equal(earlyOpen.status, 'hadir');
    assert.equal(earlyOpen.lateMinutes, 0);

    const late = evaluateAttendanceWindow({
      now: new Date('2026-12-03T07:22:00.000Z'),
      deliveryMode: 'ONLINE_SYNC',
      unlockAt,
      lockAt,
      openBeforeMin: 15,
      toleranceMin: 15,
    });
    assert.equal(late.state, 'open_late');
    assert.equal(late.status, 'terlambat');
    assert.equal(late.lateMinutes, 22);

    const closed = evaluateAttendanceWindow({
      now: new Date('2026-12-03T08:35:00.000Z'),
      deliveryMode: 'ONLINE_SYNC',
      unlockAt,
      lockAt,
      openBeforeMin: 15,
      toleranceMin: 15,
    });
    assert.equal(closed.state, 'closed');
  });

  it('keeps ONLINE_ASYNC Tuton sessions open_ontime between unlockAt and lockAt and allows unscheduled sessions', () => {
    const asyncBefore = evaluateAttendanceWindow({
      now: new Date('2026-12-03T06:55:00.000Z'),
      deliveryMode: 'ONLINE_ASYNC',
      unlockAt,
      lockAt,
      openBeforeMin: 15,
      toleranceMin: 15,
    });
    assert.equal(asyncBefore.state, 'not_open');

    const asyncDuring = evaluateAttendanceWindow({
      now: new Date('2026-12-03T07:45:00.000Z'),
      deliveryMode: 'ONLINE_ASYNC',
      unlockAt,
      lockAt,
      openBeforeMin: 15,
      toleranceMin: 15,
    });
    assert.equal(asyncDuring.state, 'open_ontime');
    assert.equal(asyncDuring.status, 'hadir');

    const unscheduled = evaluateAttendanceWindow({
      now: new Date(),
      deliveryMode: 'ONLINE_ASYNC',
      unlockAt: null,
      lockAt: null,
      openBeforeMin: 15,
      toleranceMin: 15,
    });
    assert.equal(unscheduled.state, 'unscheduled');
    assert.equal(unscheduled.status, 'hadir');
  });

  it('validates Tahap 3 BL-06 (tugas dispensation extended_deadline_at) & BL-08 (external_join_url)', () => {
    const missingDeadline = ReviewDispensasiSchema.safeParse({
      status: 'approved',
      target_type: 'tugas',
    });
    assert.equal(missingDeadline.success, false);

    const validTugasDisp = ReviewDispensasiSchema.safeParse({
      status: 'approved',
      target_type: 'tugas',
      extended_deadline_at: '2026-12-20T23:59:00Z',
    });
    assert.equal(validTugasDisp.success, true);

    const liveNoUrl = CreateLiveSessionSchema.safeParse({
      sesi_id: '550e8400-e29b-41d4-a716-446655440000',
      judul: 'Webinar Akuntansi Keuangan',
      scheduled_at: '2026-12-15T10:00:00Z',
      external_join_url: '',
    });
    assert.equal(liveNoUrl.success, true);
    if (liveNoUrl.success) {
      assert.equal(liveNoUrl.data.external_join_url, undefined);
    }

    const liveBadUrl = CreateLiveSessionSchema.safeParse({
      sesi_id: '550e8400-e29b-41d4-a716-446655440000',
      judul: 'Webinar Akuntansi Keuangan',
      scheduled_at: '2026-12-15T10:00:00Z',
      external_join_url: 'bukan-url-valid',
    });
    assert.equal(liveBadUrl.success, false);

    const liveValidUrl = CreateLiveSessionSchema.safeParse({
      sesi_id: '550e8400-e29b-41d4-a716-446655440000',
      judul: 'Webinar Akuntansi Keuangan',
      scheduled_at: '2026-12-15T10:00:00Z',
      external_join_url: 'https://meet.google.com/abc-defg-hij',
    });
    assert.equal(liveValidUrl.success, true);
  });
});
