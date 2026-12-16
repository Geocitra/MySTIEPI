import type { Prisma } from '@prisma/client';
import {
  ERROR_CODES,
  type BatchScoreForumInput,
  type UserRole,
} from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';

export async function getDiscussionParticipantsForGrading(
  kelasId: string,
  discussionId: string,
  actorUserId: string,
  actorRole: UserRole
) {
  const discussion = await prisma.discussion.findFirst({
    where: { id: discussionId, kelasId },
    include: {
      kelas: { select: { id: true, dosen: { select: { userId: true } } } },
    },
  });
  if (!discussion) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Forum diskusi tidak ditemukan di kelas ini');
  }
  if (actorRole === 'dosen' && discussion.kelas.dosen.userId !== actorUserId) {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda bukan dosen pengampu kelas ini');
  }

  const [enrollments, scores, messages] = await Promise.all([
    prisma.enrollment.findMany({
      where: { kelasId, status: 'approved' },
      include: {
        mahasiswa: {
          select: {
            id: true,
            nim: true,
            user: { select: { id: true, namaLengkap: true } },
          },
        },
      },
      orderBy: { mahasiswa: { nim: 'asc' } },
    }),
    prisma.forumScore.findMany({
      where: { discussionId, kelasId },
    }),
    prisma.chatMessage.findMany({
      where: { discussionId },
      select: { senderId: true, message: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  const scoreByEnrollment = new Map(scores.map((s) => [s.enrollmentId, s]));
  const statsByUser = new Map<
    string,
    { replyCount: number; lastMessage: string | null; lastRepliedAt: Date | null }
  >();
  for (const m of messages) {
    const cur = statsByUser.get(m.senderId) ?? {
      replyCount: 0,
      lastMessage: m.message,
      lastRepliedAt: m.createdAt,
    };
    cur.replyCount += 1;
    statsByUser.set(m.senderId, cur);
  }

  return {
    discussion: {
      id: discussion.id,
      nama: discussion.nama,
      tipe: discussion.tipe,
      lockAt: discussion.lockAt,
      isGraded: discussion.isGraded,
    },
    participants: enrollments.map((e) => {
      const stats = statsByUser.get(e.mahasiswa.user.id);
      const sc = scoreByEnrollment.get(e.id);
      return {
        enrollment_id: e.id,
        nim: e.mahasiswa.nim,
        nama_lengkap: e.mahasiswa.user.namaLengkap,
        reply_count: stats?.replyCount ?? 0,
        last_message: stats?.lastMessage ?? null,
        last_replied_at: stats?.lastRepliedAt ?? null,
        nilai: sc ? Number(sc.nilai) : null,
        feedback_dosen: sc?.feedbackDosen ?? null,
        graded_at: sc?.gradedAt ?? null,
      };
    }),
  };
}

export async function upsertDiscussionScores(
  kelasId: string,
  discussionId: string,
  actorUserId: string,
  actorRole: UserRole,
  input: BatchScoreForumInput,
  ip?: string
) {
  const discussion = await prisma.discussion.findFirst({
    where: { id: discussionId, kelasId },
    include: {
      kelas: { select: { id: true, dosen: { select: { userId: true } } } },
    },
  });
  if (!discussion) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Forum diskusi tidak ditemukan di kelas ini');
  }
  if (actorRole === 'dosen' && discussion.kelas.dosen.userId !== actorUserId) {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda bukan dosen pengampu kelas ini');
  }

  const enrollmentIds = input.scores.map((s) => s.enrollment_id);
  const validEnrollments = await prisma.enrollment.findMany({
    where: { id: { in: enrollmentIds }, kelasId, status: 'approved' },
    select: { id: true },
  });
  const validSet = new Set(validEnrollments.map((e) => e.id));
  for (const row of input.scores) {
    if (!validSet.has(row.enrollment_id)) {
      throw new AppError(
        400,
        ERROR_CODES.VALIDATION_ERROR,
        'Terdapat peserta yang tidak terdaftar aktif pada kelas ini'
      );
    }
  }

  const finalizedCount = await prisma.nilaiAkhir.count({
    where: { enrollmentId: { in: enrollmentIds }, isFinalized: true },
  });
  if (finalizedCount > 0) {
    throw new AppError(
      409,
      ERROR_CODES.INVALID_STATE_TRANSITION,
      'Sebagian nilai akhir mahasiswa sudah difinalisasi. Ajukan reopen nilai ke Admin Akademik.'
    );
  }

  const saved = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const out = [];
    const now = new Date();
    for (const row of input.scores) {
      const up = await tx.forumScore.upsert({
        where: {
          discussionId_enrollmentId: {
            discussionId,
            enrollmentId: row.enrollment_id,
          },
        },
        update: {
          nilai: row.nilai,
          feedbackDosen: row.feedback_dosen ?? null,
          gradedById: actorUserId,
          gradedAt: now,
        },
        create: {
          kelasId,
          discussionId,
          enrollmentId: row.enrollment_id,
          nilai: row.nilai,
          feedbackDosen: row.feedback_dosen ?? null,
          gradedById: actorUserId,
          gradedAt: now,
        },
      });
      out.push(up);
    }
    await tx.discussion.update({
      where: { id: discussionId },
      data: { isGraded: true },
    });
    return out;
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'FORUM_SCORES_UPDATED',
    entityType: 'discussions',
    entityId: discussionId,
    metadata: { kelasId, scoredCount: saved.length },
    ipAddress: ip,
  });

  return { scored_count: saved.length, scores: saved };
}
