import type { Prisma } from '@prisma/client';
import { ERROR_CODES, type AttemptStatus, type SaveExamAnswerInput, type UserRole } from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';
import { assertAttemptMutable, computeAttemptExpiresAt, sanitizeQuestionsForClient } from './exam.shared.js';

export async function startExamAttempt(
  examId: string,
  actorUserId: string,
  actorRole: UserRole,
  ip?: string
) {
  const exam = await prisma.exam.findUnique({
    where: { id: examId },
    include: {
      kelas: { select: { id: true, mataKuliahId: true } },
      skema: { select: { id: true, certificateType: true } },
      pmbPeriod: { select: { id: true } },
    },
  });

  if (!exam) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Ujian tidak ditemukan');
  }

  const now = new Date();
  if (now < exam.windowStart || now > exam.windowEnd) {
    throw new AppError(409, ERROR_CODES.EXAM_EXPIRED, 'Ujian di luar jadwal yang ditentukan');
  }

  let bonusAttempts = 0;

  // Authorization & policy checks
  if (exam.kelas) {
    if (actorRole !== 'mahasiswa') {
      throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Ujian mata kuliah hanya untuk mahasiswa');
    }
    const mhs = await prisma.mahasiswaProfile.findUnique({
      where: { userId: actorUserId },
      select: { id: true },
    });
    if (!mhs) throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil mahasiswa tidak ditemukan');

    const enrolled = await prisma.enrollment.findUnique({
      where: { mahasiswaId_kelasId: { mahasiswaId: mhs.id, kelasId: exam.kelas.id } },
      select: { status: true },
    });
    if (!enrolled || enrolled.status !== 'approved') {
      throw new AppError(
        403,
        ERROR_CODES.ENROLLMENT_REQUIRED,
        'Anda tidak terdaftar aktif pada kelas ujian ini'
      );
    }

    if (exam.jenis === 'uas') {
      const policy = await prisma.academicPolicy.findFirst({ where: { isDefault: true } });
      if (policy && policy.attendanceEnforcement === 'block_uas') {
        const runningSessions = await prisma.sesiKuliah.findMany({
          where: {
            kelasId: exam.kelas.id,
            pertemuanKe: { gte: 1 },
            OR: [{ unlockAt: null }, { unlockAt: { lte: now } }],
          },
          select: { id: true },
        });
        if (runningSessions.length > 0) {
          const runningIds = runningSessions.map((s) => s.id);
          const attended = await prisma.presensi.count({
            where: {
              mahasiswaId: mhs.id,
              sesiId: { in: runningIds },
              status: { in: ['hadir', 'terlambat', 'izin', 'sakit'] },
            },
          });
          const percent = (attended / runningSessions.length) * 100;
          if (percent < policy.minAttendancePercent) {
            throw new AppError(
              403,
              ERROR_CODES.ATTENDANCE_INSUFFICIENT,
              `Kehadiran berjalan (${percent.toFixed(0)}%) di bawah batas minimal UAS (${policy.minAttendancePercent}%)`
            );
          }
        }
      }
    }

    bonusAttempts = await prisma.izinDispensasi.count({
      where: {
        mahasiswaId: mhs.id,
        kelasId: exam.kelas.id,
        targetType: 'exam',
        targetId: exam.id,
        status: 'approved',
      },
    });
  } else if (exam.skema) {
    const certEnrolled = await prisma.sertifikasiEnrollment.findUnique({
      where: { userId_skemaId: { userId: actorUserId, skemaId: exam.skema.id } },
      select: { status: true },
    });
    if (!certEnrolled || certEnrolled.status !== 'active') {
      throw new AppError(
        403,
        ERROR_CODES.ENROLLMENT_REQUIRED,
        'Anda belum terdaftar aktif pada skema sertifikasi ini'
      );
    }
  } else if (exam.pmbPeriod) {
    const applicant = await prisma.pmbApplicant.findFirst({
      where: {
        periodId: exam.pmbPeriod.id,
        OR: [{ userId: actorUserId }, { convertedUserId: actorUserId }],
      },
      select: { status: true },
    });
    if (!applicant || !['selection_test', 'verified'].includes(applicant.status)) {
      throw new AppError(
        403,
        ERROR_CODES.ENROLLMENT_REQUIRED,
        'Anda belum terjadwal untuk mengikuti tes seleksi CBT gelombang PMB ini'
      );
    }
  }

  // Serialize same-user concurrent start attempts on this exam via advisory transaction lock
  const startedResult = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const lockKey = `${exam.id}:${actorUserId}`;
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;

    const activeAttempt = await tx.examAttempt.findFirst({
      where: { examId: exam.id, userId: actorUserId, status: 'in_progress' },
    });
    if (activeAttempt && activeAttempt.expiresAt > now) {
      const soalIds = activeAttempt.soalOrderJson as string[];
      const soals = await tx.bankSoal.findMany({ where: { id: { in: soalIds } } });
      const ordered = soalIds
        .map((id) => soals.find((s) => s.id === id))
        .filter((s): s is NonNullable<typeof s> => Boolean(s));

      return {
        resumed: true as const,
        attempt: activeAttempt,
        questions: sanitizeQuestionsForClient(ordered),
      };
    }

    const prevCount = await tx.examAttempt.count({
      where: { examId: exam.id, userId: actorUserId },
    });
    if (prevCount >= exam.maxAttempts + bonusAttempts) {
      throw new AppError(409, ERROR_CODES.CONFLICT, 'Kuota percobaan ujian telah habis');
    }

    const pool = await tx.bankSoal.findMany({
      where: {
        isArchived: false,
        ...(exam.skema
          ? { skemaId: exam.skema.id }
          : exam.pmbPeriod
            ? { pmbPeriodId: exam.pmbPeriod.id }
            : { mataKuliahId: exam.kelas!.mataKuliahId }),
      },
    });

    if (pool.length === 0) {
      throw new AppError(409, ERROR_CODES.CONFLICT, 'Bank soal untuk ujian ini masih kosong');
    }

    const shuffled = [...pool];
    if (exam.isRandomized) {
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
      }
    }
    const selected = shuffled.slice(0, Math.min(exam.jumlahSoal, shuffled.length));
    const soalOrder = selected.map((s) => s.id);
    const expiresAt = computeAttemptExpiresAt(now, exam.durasiMenit, exam.windowEnd);

    const attempt = await tx.examAttempt.create({
      data: {
        examId: exam.id,
        userId: actorUserId,
        attemptNo: prevCount + 1,
        startedAt: now,
        expiresAt,
        status: 'in_progress',
        soalOrderJson: soalOrder,
        jawabanJson: {},
      },
    });

    return {
      resumed: false as const,
      attempt,
      questions: sanitizeQuestionsForClient(selected),
    };
  });

  if (!startedResult.resumed) {
    await recordActivityLog({
      userId: actorUserId,
      action: 'EXAM_ATTEMPT_STARTED',
      entityType: 'exam_attempts',
      entityId: startedResult.attempt.id,
      ipAddress: ip,
    });
  }

  return {
    attempt: startedResult.attempt,
    questions: startedResult.questions,
  };
}

export async function saveExamAnswer(
  attemptId: string,
  actorUserId: string,
  input: SaveExamAnswerInput
) {
  const policy = await prisma.academicPolicy.findFirst({ where: { isDefault: true } });
  const graceSec = policy?.examGracePeriodSec ?? 60;

  return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const locked = await tx.$queryRaw<
      Array<{
        id: string;
        user_id: string;
        status: AttemptStatus;
        expires_at: Date;
        soal_order_json: unknown;
        jawaban_json: unknown;
      }>
    >`SELECT id, user_id, status, expires_at, soal_order_json, jawaban_json FROM exam_attempts WHERE id = ${attemptId}::uuid FOR UPDATE`;

    const attempt = locked[0];
    if (!attempt || attempt.user_id !== actorUserId) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Attempt ujian tidak ditemukan');
    }

    assertAttemptMutable(attempt.status, attempt.expires_at, graceSec);

    const soalOrder = (attempt.soal_order_json as string[]) ?? [];
    if (!soalOrder.includes(input.soal_id)) {
      throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Soal bukan bagian dari paket ujian ini');
    }

    const currentJawaban = (attempt.jawaban_json as Record<string, string>) ?? {};
    const nextJawaban = { ...currentJawaban, [input.soal_id]: input.jawaban };

    return tx.examAttempt.update({
      where: { id: attempt.id },
      data: {
        jawabanJson: nextJawaban,
        tabSwitchCount: { increment: input.tab_switch_increment },
      },
      select: {
        id: true,
        status: true,
        expiresAt: true,
        tabSwitchCount: true,
      },
    });
  });
}

export { submitExamAttempt, reviewAssessorAttempt, autoSubmitExpiredAttempts } from './exam.review.service.js';

