import { ERROR_CODES, type SubmitTutorFeedbackInput, type UserRole } from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';

export async function getTutorFeedbackSummary(
  kelasId: string,
  actorUserId: string,
  actorRole: UserRole
) {
  if (actorRole === 'mahasiswa') {
    const mhs = await prisma.mahasiswaProfile.findUnique({
      where: { userId: actorUserId },
      select: { id: true },
    });
    if (!mhs) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil mahasiswa tidak ditemukan');
    }
    const submission = await prisma.tutorFeedbackSubmission.findUnique({
      where: { kelasId_mahasiswaId: { kelasId, mahasiswaId: mhs.id } },
      select: { submittedAt: true },
    });
    return {
      submitted: Boolean(submission),
      submitted_at: submission?.submittedAt ?? null,
    };
  }

  const feedbacks = await prisma.tutorFeedback.findMany({
    where: { kelasId },
    select: {
      ratingPenguasaan: true,
      ratingRespon: true,
      ratingKeaktifan: true,
      komentar: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  const count = feedbacks.length;
  const avg = (picker: (f: (typeof feedbacks)[number]) => number) =>
    count > 0
      ? Number((feedbacks.reduce((sum, f) => sum + picker(f), 0) / count).toFixed(2))
      : 0;

  return {
    total_respondents: count,
    avg_penguasaan: avg((f) => f.ratingPenguasaan),
    avg_respon: avg((f) => f.ratingRespon),
    avg_keaktifan: avg((f) => f.ratingKeaktifan),
    comments: feedbacks
      .map((f) => f.komentar)
      .filter((c): c is string => Boolean(c && c.trim().length > 0)),
  };
}

export async function submitAnonymousTutorFeedback(
  kelasId: string,
  actorUserId: string,
  input: SubmitTutorFeedbackInput,
  ip?: string
) {
  const mhs = await prisma.mahasiswaProfile.findUnique({
    where: { userId: actorUserId },
    select: { id: true },
  });
  if (!mhs) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil mahasiswa tidak ditemukan');
  }

  const existing = await prisma.tutorFeedbackSubmission.findUnique({
    where: { kelasId_mahasiswaId: { kelasId, mahasiswaId: mhs.id } },
    select: { id: true },
  });
  if (existing) {
    throw new AppError(
      409,
      ERROR_CODES.CONFLICT,
      'Anda sudah mengisi Evaluasi Tutor anonim pada kelas ini'
    );
  }

  const created = await prisma.$transaction(async (tx) => {
    const tracker = await tx.tutorFeedbackSubmission.create({
      data: { kelasId, mahasiswaId: mhs.id },
      select: { submittedAt: true },
    });
    // Disimpan terpisah tanpa userId / mahasiswaId / enrollmentId agar 100% anonim
    await tx.tutorFeedback.create({
      data: {
        kelasId,
        ratingPenguasaan: input.rating_penguasaan,
        ratingRespon: input.rating_respon,
        ratingKeaktifan: input.rating_keaktifan,
        komentar: input.komentar ?? null,
      },
    });
    return tracker;
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'TUTOR_FEEDBACK_PARTICIPATED',
    entityType: 'kelas_kuliahs',
    entityId: kelasId,
    ipAddress: ip,
  });

  return { submitted: true, submitted_at: created.submittedAt };
}
