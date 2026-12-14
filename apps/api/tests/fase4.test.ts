import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {
  CreateExamSchema,
  CreateSkemaSertifikasiSchema,
  ERROR_CODES,
  ReopenNilaiSchema,
} from '@mystiepi/shared';
import { createApp } from '../src/app.js';
import {
  assertAttemptMutable,
  computeAttemptExpiresAt,
  gradePgAnswers,
  sanitizeQuestionsForClient,
} from '../src/modules/exam/exam.service.js';
import {
  calculateWeightedScore,
  computeGpaSummary,
  mapScoreToGrade,
} from '../src/modules/grading/grading.service.js';
import { AppError } from '../src/shared/errors/AppError.js';

describe('Fase 4 - Exam & Certification Contracts', () => {
  it('validates STIEPI 2.0 3-category certification schema', () => {
    const ok = CreateSkemaSertifikasiSchema.safeParse({
      kode_skema: 'bnsp-teller-01',
      nama_skema: 'Sertifikasi Kompetensi Teller Perbankan Syariah',
      academy_category: 'FINANCE_ACCOUNTING',
      certificate_type: 'BNSP_COMPETENCY',
      issuer_name: 'LSP Perbankan Indonesia',
      durasi_menit: 90,
      passing_grade: 75,
    });
    assert.equal(ok.success, true);
    if (ok.success) {
      assert.equal(ok.data.kode_skema, 'BNSP-TELLER-01');
    }
  });

  it('rejects CreateExamSchema when window_end <= window_start or missing parent', () => {
    const badWindow = CreateExamSchema.safeParse({
      kelas_id: '550e8400-e29b-41d4-a716-446655440000',
      jenis: 'uas',
      judul: 'UAS Manajemen Perbankan',
      window_start: '2026-12-10T10:00:00Z',
      window_end: '2026-12-10T09:00:00Z',
      durasi_menit: 90,
      jumlah_soal: 40,
    });
    assert.equal(badWindow.success, false);

    const missingParent = CreateExamSchema.safeParse({
      jenis: 'uas',
      judul: 'UAS Tanpa Kelas',
      window_start: '2026-12-10T08:00:00Z',
      window_end: '2026-12-10T10:00:00Z',
      durasi_menit: 90,
      jumlah_soal: 40,
    });
    assert.equal(missingParent.success, false);
  });

  it('requires reason >= 10 chars when reopening finalized grades', () => {
    assert.equal(ReopenNilaiSchema.safeParse({ reason: 'short' }).success, false);
    assert.equal(
      ReopenNilaiSchema.safeParse({ reason: 'Koreksi nilai tugas susulan atas izin Dekan' }).success,
      true
    );
  });
});

describe('Fase 4 - Exam Engine Anti-Cheat & Edge Cases', () => {
  it('caps expires_at to window_end when student starts late', () => {
    const startedAt = new Date('2026-12-10T09:30:00Z');
    const windowEnd = new Date('2026-12-10T10:00:00Z');
    const expires = computeAttemptExpiresAt(startedAt, 90, windowEnd);
    assert.equal(expires.toISOString(), windowEnd.toISOString());
  });

  it('strips kunciJawaban when sanitizing questions for client', () => {
    const sanitized = sanitizeQuestionsForClient([
      {
        id: 'q1',
        tipe: 'pg',
        pertanyaan: 'Apa itu CAR?',
        opsiJson: { A: 'Capital Adequacy Ratio', B: 'Cash Ratio' },
        kunciJawaban: 'A',
        bobotPoin: 5,
      },
    ]);
    assert.equal(sanitized.length, 1);
    assert.equal('kunciJawaban' in sanitized[0], false);
  });

  it('grades PG answers accurately and flags manual questions', () => {
    const res = gradePgAnswers(
      [
        { id: 'q1', tipe: 'pg', pertanyaan: 'P1', opsiJson: {}, kunciJawaban: 'A', bobotPoin: 2 },
        { id: 'q2', tipe: 'pg', pertanyaan: 'P2', opsiJson: {}, kunciJawaban: 'C', bobotPoin: 2 },
        { id: 'q3', tipe: 'studi_kasus', pertanyaan: 'P3', opsiJson: null, kunciJawaban: 'rubrik', bobotPoin: 6 },
      ],
      { q1: 'a', q2: 'B' }
    );
    assert.equal(res.earnedPgPoints, 2);
    assert.equal(res.totalPoints, 10);
    assert.equal(res.pgScorePercent, 20);
    assert.equal(res.hasManualQuestions, true);
  });

  it('blocks mutating submitted or expired attempts', () => {
    assert.throws(
      () => assertAttemptMutable('submitted', new Date(Date.now() + 60000), 60),
      (err: unknown) =>
        err instanceof AppError && err.errorCode === ERROR_CODES.INVALID_STATE_TRANSITION
    );

    assert.throws(
      () => assertAttemptMutable('in_progress', new Date(Date.now() - 120000), 60),
      (err: unknown) => err instanceof AppError && err.errorCode === ERROR_CODES.EXAM_EXPIRED
    );
  });
});

describe('Fase 4 - Gradebook, LKAM & Route Security', () => {
  it('calculates weighted score, letter grade, and GPA summary accurately', () => {
    const total = calculateWeightedScore(
      { presensi: 100, tugas: 80, uts: 85, uas: 90 },
      { bobotPresensi: 15, bobotTugas: 25, bobotUts: 30, bobotUas: 30 }
    );
    assert.equal(total, 87.5);

    const mapped = mapScoreToGrade(total);
    assert.equal(mapped.nilaiHuruf, 'A');
    assert.equal(mapped.bobotMutu, 4.0);
    assert.equal(mapped.isLulus, true);

    const gpa = computeGpaSummary([
      { sks: 3, bobotMutu: 4.0, isLulus: true },
      { sks: 3, bobotMutu: 3.0, isLulus: true },
      { sks: 2, bobotMutu: 1.0, isLulus: false },
    ]);
    assert.equal(gpa.ipk, 2.88);
    assert.equal(gpa.total_sks_diambil, 8);
    assert.equal(gpa.total_sks_lulus, 6);
    assert.equal(gpa.total_mutu, 23);
    assert.equal(gpa.total_mk_diambil, 3);
  });

  it('protects private exam/grading routes while validating public cert verify format', async () => {
    const app = createApp();
    const server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));

    try {
      const addr = server.address();
      assert.ok(addr && typeof addr !== 'string');
      const base = `http://127.0.0.1:${addr.port}`;

      const examRes = await fetch(
        `${base}/api/v1/exams/550e8400-e29b-41d4-a716-446655440000/start`,
        { method: 'POST' }
      );
      assert.equal(examRes.status, 401);

      const lkamRes = await fetch(`${base}/api/v1/grading/lkam/me`);
      assert.equal(lkamRes.status, 401);

      const readinessRes = await fetch(`${base}/api/v1/grading/graduation-readiness/me`);
      assert.equal(readinessRes.status, 401);

      const badTokenVerify = await fetch(`${base}/api/v1/certifications/verify/not-a-uuid`);
      assert.equal(badTokenVerify.status, 400);
    } finally {
      await new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
      );
    }
  });
});
