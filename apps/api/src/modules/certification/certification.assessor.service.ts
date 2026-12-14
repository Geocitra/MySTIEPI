import { ERROR_CODES, type AssignSkemaAssessorInput } from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';

export async function listSkemaAssessors(skemaId: string) {
  return prisma.skemaAssessor.findMany({
    where: { skemaId },
    include: {
      user: { select: { id: true, namaLengkap: true, email: true, primaryRole: true } },
    },
    orderBy: { createdAt: 'asc' },
  });
}

export async function assignSkemaAssessor(
  skemaId: string,
  input: AssignSkemaAssessorInput,
  actorUserId: string,
  ip?: string
) {
  const [skema, targetUser] = await Promise.all([
    prisma.skemaSertifikasi.findUnique({ where: { id: skemaId }, select: { id: true } }),
    prisma.user.findUnique({
      where: { id: input.user_id },
      select: { id: true, primaryRole: true, isActive: true },
    }),
  ]);
  if (!skema) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Skema sertifikasi tidak ditemukan');
  }
  if (!targetUser || !targetUser.isActive) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'User instruktur/asesor tidak ditemukan atau nonaktif');
  }
  if (!['instruktur_asesor', 'dosen'].includes(targetUser.primaryRole)) {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      'Hanya akun ber-role instruktur_asesor atau dosen yang dapat ditugaskan ke skema'
    );
  }

  const assignment = await prisma.skemaAssessor.upsert({
    where: { skemaId_userId: { skemaId, userId: input.user_id } },
    update: { assignmentRole: input.assignment_role, assignedById: actorUserId },
    create: {
      skemaId,
      userId: input.user_id,
      assignmentRole: input.assignment_role,
      assignedById: actorUserId,
    },
    include: {
      user: { select: { id: true, namaLengkap: true, email: true, primaryRole: true } },
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'SKEMA_ASSESSOR_ASSIGNED',
    entityType: 'skema_assessors',
    entityId: assignment.id,
    metadata: { skemaId, targetUserId: input.user_id, role: input.assignment_role },
    ipAddress: ip,
  });

  return assignment;
}

export async function removeSkemaAssessor(
  skemaId: string,
  targetUserId: string,
  actorUserId: string,
  ip?: string
) {
  const existing = await prisma.skemaAssessor.findUnique({
    where: { skemaId_userId: { skemaId, userId: targetUserId } },
  });
  if (!existing) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Penugasan instruktur/asesor tidak ditemukan');
  }

  await prisma.skemaAssessor.delete({ where: { id: existing.id } });

  await recordActivityLog({
    userId: actorUserId,
    action: 'SKEMA_ASSESSOR_REMOVED',
    entityType: 'skema_assessors',
    entityId: existing.id,
    metadata: { skemaId, targetUserId },
    ipAddress: ip,
  });

  return { removed: true };
}

export async function getAcademyOverview() {
  const [
    totalSkemas,
    publishedSkemas,
    activeEnrollments,
    pendingAssessorReviews,
    activeCertificates,
    revokedCertificates,
    settledTransactions,
    eligibleCommissions,
  ] = await Promise.all([
    prisma.skemaSertifikasi.count(),
    prisma.skemaSertifikasi.count({ where: { isPublished: true } }),
    prisma.sertifikasiEnrollment.count({ where: { status: 'active' } }),
    prisma.examAttempt.count({
      where: {
        status: 'pending_assessor_review',
        exam: { skemaId: { not: null } },
      },
    }),
    prisma.certificate.count({ where: { status: 'active' } }),
    prisma.certificate.count({ where: { status: 'revoked' } }),
    prisma.transaction.count({
      where: {
        itemType: { in: ['CERTIFICATION', 'ACADEMY_COURSE'] },
        status: 'settlement',
      },
    }),
    prisma.transaction.count({
      where: {
        itemType: { in: ['CERTIFICATION', 'ACADEMY_COURSE'] },
        commissionStatus: 'ELIGIBLE',
      },
    }),
  ]);

  return {
    total_skemas: totalSkemas,
    published_skemas: publishedSkemas,
    active_enrollments: activeEnrollments,
    pending_assessor_reviews: pendingAssessorReviews,
    active_certificates: activeCertificates,
    revoked_certificates: revokedCertificates,
    settled_transactions: settledTransactions,
    eligible_commissions: eligibleCommissions,
  };
}
