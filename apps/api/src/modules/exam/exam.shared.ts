import type { Prisma } from '@prisma/client';
import {
  ERROR_CODES,
  type AttemptStatus,
  type CreateBankSoalInput,
  type CreateExamInput,
  type UserRole,
} from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';
import { assertSkemaAssessorAuthorized } from '../certification/certification.service.js';

export interface BankSoalLike {
  id: string;
  tipe: string;
  pertanyaan: string;
  opsiJson: unknown;
  kunciJawaban: string;
  bobotPoin: number;
}

export function computeAttemptExpiresAt(
  startedAt: Date,
  durasiMenit: number,
  windowEnd: Date
): Date {
  const durationEndMs = startedAt.getTime() + durasiMenit * 60 * 1000;
  return new Date(Math.min(durationEndMs, windowEnd.getTime()));
}

export function sanitizeQuestionsForClient(soals: BankSoalLike[]) {
  return soals.map((s) => ({
    id: s.id,
    tipe: s.tipe,
    pertanyaan: s.pertanyaan,
    opsi_json: s.opsiJson,
    bobot_poin: s.bobotPoin,
  }));
}

export function gradePgAnswers(
  soals: BankSoalLike[],
  jawabanMap: Record<string, string>
): {
  pgScorePercent: number;
  earnedPgPoints: number;
  totalPoints: number;
  hasManualQuestions: boolean;
} {
  let totalPoints = 0;
  let earnedPgPoints = 0;
  let hasManualQuestions = false;

  for (const soal of soals) {
    totalPoints += soal.bobotPoin;
    if (soal.tipe === 'pg') {
      const userAnswer = (jawabanMap[soal.id] ?? '').trim().toUpperCase();
      const key = soal.kunciJawaban.trim().toUpperCase();
      if (userAnswer && userAnswer === key) {
        earnedPgPoints += soal.bobotPoin;
      }
    } else {
      hasManualQuestions = true;
    }
  }

  const pgScorePercent =
    totalPoints > 0 ? Number(((earnedPgPoints / totalPoints) * 100).toFixed(2)) : 0;

  return { pgScorePercent, earnedPgPoints, totalPoints, hasManualQuestions };
}

export function assertAttemptMutable(
  status: AttemptStatus,
  expiresAt: Date,
  gracePeriodSec: number,
  now = new Date()
): void {
  if (status !== 'in_progress') {
    throw new AppError(
      409,
      ERROR_CODES.INVALID_STATE_TRANSITION,
      `Attempt ujian berstatus '${status}' dan tidak dapat diubah lagi`
    );
  }
  const hardLimitMs = expiresAt.getTime() + gracePeriodSec * 1000;
  if (now.getTime() > hardLimitMs) {
    throw new AppError(409, ERROR_CODES.EXAM_EXPIRED, 'Waktu pengerjaan ujian telah habis');
  }
}

export async function createBankSoal(
  input: CreateBankSoalInput,
  actorUserId: string,
  actorRole: UserRole,
  ip?: string
) {
  if (!input.skema_id && !input.mata_kuliah_id && !input.pmb_period_id) {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      'Bank soal harus terhubung ke skema_id, mata_kuliah_id, atau pmb_period_id'
    );
  }

  if (actorRole === 'dosen') {
    if (!input.mata_kuliah_id || input.skema_id || input.pmb_period_id) {
      throw new AppError(
        403,
        ERROR_CODES.FORBIDDEN,
        'Dosen hanya dapat membuat bank soal untuk mata kuliah yang diampu'
      );
    }
    const teaches = await prisma.kelasKuliah.findFirst({
      where: { mataKuliahId: input.mata_kuliah_id, dosen: { userId: actorUserId } },
      select: { id: true },
    });
    if (!teaches) {
      throw new AppError(
        403,
        ERROR_CODES.FORBIDDEN,
        'Anda tidak mengampu kelas pada mata kuliah ini'
      );
    }
  } else if (actorRole === 'instruktur_asesor') {
    if (!input.skema_id || input.mata_kuliah_id || input.pmb_period_id) {
      throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Asesor hanya dapat membuat soal skema LSP');
    }
    await assertSkemaAssessorAuthorized(input.skema_id, actorUserId, actorRole);
  } else if (actorRole === 'admin_academy' && (input.pmb_period_id || input.mata_kuliah_id)) {
    throw new AppError(
      403,
      ERROR_CODES.FORBIDDEN,
      'Admin Academy hanya dapat membuat bank soal untuk skema LSP'
    );
  }

  const soal = await prisma.bankSoal.create({
    data: {
      skemaId: input.skema_id ?? null,
      mataKuliahId: input.mata_kuliah_id ?? null,
      pmbPeriodId: input.pmb_period_id ?? null,
      tipe: input.tipe,
      pertanyaan: input.pertanyaan,
      opsiJson: (input.opsi_json ?? undefined) as Prisma.InputJsonValue | undefined,
      kunciJawaban: input.kunci_jawaban,
      bobotPoin: input.bobot_poin,
      createdById: actorUserId,
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'BANK_SOAL_CREATED',
    entityType: 'bank_soals',
    entityId: soal.id,
    ipAddress: ip,
  });

  return soal;
}

export async function createExam(
  input: CreateExamInput,
  actorUserId: string,
  actorRole: UserRole,
  ip?: string
) {
  if (actorRole === 'dosen') {
    if (!input.kelas_id) {
      throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Dosen hanya dapat membuat ujian untuk kelas kuliah');
    }
    const kelas = await prisma.kelasKuliah.findUnique({
      where: { id: input.kelas_id },
      select: { dosen: { select: { userId: true } } },
    });
    if (!kelas || kelas.dosen.userId !== actorUserId) {
      throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda bukan dosen pengampu kelas ini');
    }
  }

  if (input.sesi_id) {
    if (!input.kelas_id) {
      throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'sesi_id hanya valid untuk ujian kelas');
    }
    const sesi = await prisma.sesiKuliah.findUnique({
      where: { id: input.sesi_id },
      select: { kelasId: true },
    });
    if (!sesi || sesi.kelasId !== input.kelas_id) {
      throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Sesi kuliah tidak ditemukan pada kelas ini');
    }
  }

  const exam = await prisma.exam.create({
    data: {
      kelasId: input.kelas_id ?? null,
      sesiId: input.sesi_id ?? null,
      skemaId: input.skema_id ?? null,
      pmbPeriodId: input.pmb_period_id ?? null,
      jenis: input.jenis,
      judul: input.judul,
      windowStart: input.window_start,
      windowEnd: input.window_end,
      durasiMenit: input.durasi_menit,
      jumlahSoal: input.jumlah_soal,
      isRandomized: input.is_randomized,
      passingGrade: input.passing_grade,
      maxAttempts: input.max_attempts,
      createdById: actorUserId,
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'EXAM_CREATED',
    entityType: 'exams',
    entityId: exam.id,
    ipAddress: ip,
  });

  return exam;
}

