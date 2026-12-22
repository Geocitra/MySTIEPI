import type { Prisma } from '@prisma/client';
import {
  ERROR_CODES,
  type AttemptStatus,
  type GradeAssessorAttemptInput,
  type UserRole,
} from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';
import { assertSkemaAssessorAuthorized } from '../certification/certification.service.js';
import { assertAttemptMutable, gradePgAnswers } from './exam.shared.js';

export async function finalizeAttemptScoring(
  attemptId: string,
  targetStatus: 'submitted' | 'auto_submitted',
  options?: { actorUserId?: string; graceSec?: number; enforceMutable?: boolean }
) {
  return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const locked = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT id FROM exam_attempts WHERE id = ${attemptId}::uuid FOR UPDATE
    `;
    if (locked.length === 0) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Attempt ujian tidak ditemukan');
    }

    const attempt = await tx.examAttempt.findUnique({
      where: { id: attemptId },
      include: {
        exam: {
          include: { skema: { select: { certificateType: true } } },
        },
      },
    });
    if (!attempt) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Attempt ujian tidak ditemukan');
    }
    if (options?.actorUserId && attempt.userId !== options.actorUserId) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Attempt ujian tidak ditemukan');
    }

    if (options?.enforceMutable) {
      assertAttemptMutable(
        attempt.status as AttemptStatus,
        attempt.expiresAt,
        options.graceSec ?? 60
      );
    } else if (attempt.status !== 'in_progress') {
      return attempt;
    }

    const soalIds = attempt.soalOrderJson as string[];
    const soals = await tx.bankSoal.findMany({ where: { id: { in: soalIds } } });
    const jawabanMap = (attempt.jawabanJson as Record<string, string>) ?? {};

    const { pgScorePercent, hasManualQuestions } = gradePgAnswers(soals, jawabanMap);
    const needsAssessor =
      hasManualQuestions || attempt.exam.skema?.certificateType === 'BNSP_COMPETENCY';

    const finalStatus: AttemptStatus = needsAssessor ? 'pending_assessor_review' : targetStatus;
    const passingGrade = Number(attempt.exam.passingGrade);
    const isPassed = needsAssessor ? null : pgScorePercent >= passingGrade;

    const claim = await tx.examAttempt.updateMany({
      where: { id: attempt.id, status: 'in_progress' },
      data: {
        status: finalStatus,
        submittedAt: new Date(),
        skorAkhir: pgScorePercent,
        isPassed,
      },
    });
    if (claim.count === 0) {
      throw new AppError(
        409,
        ERROR_CODES.INVALID_STATE_TRANSITION,
        'Attempt ujian sudah diselesaikan sebelumnya'
      );
    }

    const updated = await tx.examAttempt.findUniqueOrThrow({ where: { id: attempt.id } });

    if (attempt.exam.pmbPeriodId && attempt.exam.jenis === 'pmb_seleksi' && !needsAssessor) {
      const user = await tx.user.findUnique({
        where: { id: attempt.userId },
        select: { email: true },
      });
      await tx.pmbApplicant.updateMany({
        where: {
          periodId: attempt.exam.pmbPeriodId,
          OR: [
            { userId: attempt.userId },
            ...(user ? [{ email: user.email.toLowerCase() }] : []),
          ],
        },
        data: { cbtScore: pgScorePercent },
      });
    }

    return updated;
  });
}

export async function submitExamAttempt(
  attemptId: string,
  actorUserId: string,
  ip?: string
) {
  const policy = await prisma.academicPolicy.findFirst({ where: { isDefault: true } });
  const updated = await finalizeAttemptScoring(attemptId, 'submitted', {
    actorUserId,
    graceSec: policy?.examGracePeriodSec ?? 60,
    enforceMutable: true,
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'EXAM_ATTEMPT_SUBMITTED',
    entityType: 'exam_attempts',
    entityId: updated.id,
    metadata: { status: updated.status, skorAkhir: updated.skorAkhir },
    ipAddress: ip,
  });

  return updated;
}

export async function reviewAssessorAttempt(
  attemptId: string,
  actorUserId: string,
  actorRole: UserRole,
  input: GradeAssessorAttemptInput,
  ip?: string
) {
  const attempt = await prisma.examAttempt.findUnique({
    where: { id: attemptId },
    include: {
      exam: {
        select: {
          passingGrade: true,
          kelasId: true,
          skemaId: true,
          pmbPeriodId: true,
          jenis: true,
          kelas: { select: { dosen: { select: { userId: true } } } },
        },
      },
    },
  });
  if (!attempt) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Attempt ujian tidak ditemukan');
  }
  if (actorRole === 'dosen') {
    if (!attempt.exam.kelas || attempt.exam.kelas.dosen.userId !== actorUserId) {
      throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda bukan dosen pengampu kelas ujian ini');
    }
  } else if (actorRole === 'instruktur_asesor') {
    if (!attempt.exam.skemaId) {
      throw new AppError(
        403,
        ERROR_CODES.FORBIDDEN,
        'Instruktur/Asesor tidak berwenang menilai ujian akademik atau PMB'
      );
    }
    await assertSkemaAssessorAuthorized(attempt.exam.skemaId, actorUserId, actorRole);
  }
  if (attempt.status !== 'pending_assessor_review' && attempt.status !== 'submitted') {
    throw new AppError(
      409,
      ERROR_CODES.INVALID_STATE_TRANSITION,
      'Attempt tidak berada pada antrean penilaian asesor/dosen'
    );
  }

  const soalIds = attempt.soalOrderJson as string[];
  const soals = await prisma.bankSoal.findMany({ where: { id: { in: soalIds } } });
  const jawabanMap = (attempt.jawabanJson as Record<string, string>) ?? {};
  const { earnedPgPoints, totalPoints } = gradePgAnswers(soals, jawabanMap);

  const combinedPoints = Math.min(totalPoints, earnedPgPoints + input.manual_score_points);
  const skorAkhir =
    totalPoints > 0 ? Number(((combinedPoints / totalPoints) * 100).toFixed(2)) : 0;
  const isPassed =
    input.is_competent !== undefined
      ? input.is_competent
      : skorAkhir >= Number(attempt.exam.passingGrade);

  const updated = await prisma.examAttempt.update({
    where: { id: attemptId },
    data: {
      status: 'graded',
      skorAkhir,
      isPassed,
      catatanAsesor: input.catatan_asesor ?? null,
      reviewedById: actorUserId,
      reviewedAt: new Date(),
    },
  });

  if (attempt.exam.pmbPeriodId && attempt.exam.jenis === 'pmb_seleksi') {
    const user = await prisma.user.findUnique({
      where: { id: attempt.userId },
      select: { email: true },
    });
    await prisma.pmbApplicant.updateMany({
      where: {
        periodId: attempt.exam.pmbPeriodId,
        OR: [
          { userId: attempt.userId },
          ...(user ? [{ email: user.email.toLowerCase() }] : []),
        ],
      },
      data: { cbtScore: skorAkhir },
    });
  }

  await recordActivityLog({
    userId: actorUserId,
    action: 'EXAM_ATTEMPT_REVIEWED',
    entityType: 'exam_attempts',
    entityId: updated.id,
    metadata: { skorAkhir, isPassed },
    ipAddress: ip,
  });

  return updated;
}

export async function autoSubmitExpiredAttempts(): Promise<number> {
  const policy = await prisma.academicPolicy.findFirst({ where: { isDefault: true } });
  const graceSec = policy?.examGracePeriodSec ?? 60;
  const cutoff = new Date(Date.now() - graceSec * 1000);

  const expired = await prisma.examAttempt.findMany({
    where: { status: 'in_progress', expiresAt: { lt: cutoff } },
    select: { id: true },
  });

  for (const item of expired) {
    await finalizeAttemptScoring(item.id, 'auto_submitted');
    await recordActivityLog({
      userId: null,
      action: 'EXAM_AUTO_SUBMITTED',
      entityType: 'exam_attempts',
      entityId: item.id,
      metadata: { source: 'worker_scheduler', graceSec },
    });
  }
  return expired.length;
}
