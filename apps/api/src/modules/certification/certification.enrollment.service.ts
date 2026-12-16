import type { Prisma } from '@prisma/client';
import crypto from 'node:crypto';
import {
  ERROR_CODES,
  hasAnyRole,
  ROLE_GROUPS,
  type EnrollSertifikasiInput,
  type RecordTrainingAttendanceInput,
  type ReviewPraAsesmenInput,
  type SubmitPraAsesmenInput,
} from '@mystiepi/shared';
import { env } from '../../config/env.js';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';
import { generateCertificatePdfBuffer } from '../../shared/utils/pdf.service.js';
import { saveUploadedBuffer } from '../storage/storage.service.js';
import {
  assertSkemaAssessorAuthorized,
  assertSkemaEnrollmentEligible,
} from './certification.skema.service.js';

export async function enrollSertifikasi(
  actorUserId: string,
  actorRole: string,
  input: EnrollSertifikasiInput,
  ip?: string
) {
  const skema = await prisma.skemaSertifikasi.findUnique({
    where: { id: input.skema_id },
  });
  if (!skema || !skema.isPublished) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Skema sertifikasi tidak ditemukan atau belum dipublikasikan');
  }

  await assertSkemaEnrollmentEligible(actorUserId, actorRole, skema);

  const existingEnrollment = await prisma.sertifikasiEnrollment.findUnique({
    where: {
      userId_skemaId: {
        userId: actorUserId,
        skemaId: skema.id,
      },
    },
    select: { id: true, status: true },
  });
  if (existingEnrollment) {
    throw new AppError(
      409,
      ERROR_CODES.CONFLICT,
      `Anda sudah terdaftar pada program ini (status: ${existingEnrollment.status})`
    );
  }

  const isFree = Number(skema.biaya) === 0;
  if (!isFree) {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      'Skema sertifikasi berbayar wajib melalui endpoint /api/v1/billing/checkout/certification'
    );
  }

  const enrollment = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const created = await tx.sertifikasiEnrollment.create({
      data: {
        userId: actorUserId,
        skemaId: skema.id,
        referralCode: input.referral_code ?? null,
        status: 'active',
        activatedAt: new Date(),
      },
    });

    if (skema.programKind === 'PELATIHAN') {
      await tx.trainingAttendance.create({
        data: {
          enrollmentId: created.id,
          userId: actorUserId,
          skemaId: skema.id,
          status: 'registered',
        },
      });
    }

    return created;
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'SERTIFIKASI_ENROLLED',
    entityType: 'sertifikasi_enrollments',
    entityId: enrollment.id,
    metadata: { status: enrollment.status },
    ipAddress: ip,
  });

  return enrollment;
}


export async function listMyAssessorSkemas(actorUserId: string, actorRole: string) {
  const isAdmin = hasAnyRole(actorRole, ROLE_GROUPS.LSP_ADMIN);
  return prisma.skemaSertifikasi.findMany({
    where: isAdmin
      ? { isPublished: true }
      : {
          isPublished: true,
          assessors: { some: { userId: actorUserId } },
        },
    include: {
      _count: {
        select: {
          enrollments: true,
          exams: true,
        },
      },
    },
    orderBy: [{ programKind: 'asc' }, { namaSkema: 'asc' }],
  });
}

export async function getAssessorOverview(actorUserId: string, actorRole: string) {
  const skemas = await listMyAssessorSkemas(actorUserId, actorRole);
  const skemaIds = skemas.map((s) => s.id);

  if (skemaIds.length === 0) {
    return {
      assigned_skemas: 0,
      training_skemas: 0,
      lsp_skemas: 0,
      pending_pra_asesmen: 0,
      pending_uji_reviews: 0,
    };
  }

  const [pendingPraAsesmen, pendingUjiReviews] = await Promise.all([
    prisma.sertifikasiEnrollment.count({
      where: {
        skemaId: { in: skemaIds },
        status: 'active',
        praAsesmenStatus: 'SUBMITTED',
      },
    }),
    prisma.examAttempt.count({
      where: {
        status: 'pending_assessor_review',
        exam: { skemaId: { in: skemaIds } },
      },
    }),
  ]);

  return {
    assigned_skemas: skemas.length,
    training_skemas: skemas.filter((s) => s.programKind === 'PELATIHAN').length,
    lsp_skemas: skemas.filter((s) => s.programKind === 'SERTIFIKASI_LSP').length,
    pending_pra_asesmen: pendingPraAsesmen,
    pending_uji_reviews: pendingUjiReviews,
  };
}

export async function listMyEnrollments(actorUserId: string) {
  return prisma.sertifikasiEnrollment.findMany({
    where: { userId: actorUserId },
    include: {
      skema: {
        include: {
          exams: {
            select: {
              id: true,
              judul: true,
              jenis: true,
              windowStart: true,
              windowEnd: true,
              durasiMenit: true,
            },
            orderBy: { windowStart: 'asc' },
          },
        },
      },
      trainingAttendance: {
        select: { id: true, status: true, notes: true, verifiedAt: true },
      },
      transaction: {
        select: {
          id: true,
          orderId: true,
          amount: true,
          status: true,
          paymentType: true,
          paidAt: true,
          midtransPayloadJson: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function submitPraAsesmen(
  enrollmentId: string,
  actorUserId: string,
  input: SubmitPraAsesmenInput,
  ip?: string
) {
  const enrollment = await prisma.sertifikasiEnrollment.findUnique({
    where: { id: enrollmentId },
    include: { skema: { select: { programKind: true } } },
  });
  if (!enrollment || enrollment.userId !== actorUserId) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Pendaftaran sertifikasi tidak ditemukan');
  }
  if (enrollment.status !== 'active') {
    throw new AppError(
      409,
      ERROR_CODES.INVALID_STATE_TRANSITION,
      'Pendaftaran belum berstatus aktif'
    );
  }
  if (enrollment.skema.programKind !== 'SERTIFIKASI_LSP') {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      'Pra-asesmen APL-01/APL-02 hanya berlaku untuk skema SERTIFIKASI_LSP'
    );
  }

  const updated = await prisma.sertifikasiEnrollment.update({
    where: { id: enrollmentId },
    data: {
      praAsesmenStatus: 'SUBMITTED',
      portfolioUrl: input.portfolio_url,
      selfAssessmentNotes: input.self_assessment_notes,
      praAsesmenNote: null,
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'PRA_ASESMEN_SUBMITTED',
    entityType: 'sertifikasi_enrollments',
    entityId: updated.id,
    ipAddress: ip,
  });

  return updated;
}

export async function reviewPraAsesmen(
  enrollmentId: string,
  actorUserId: string,
  actorRole: string,
  input: ReviewPraAsesmenInput,
  ip?: string
) {
  const enrollment = await prisma.sertifikasiEnrollment.findUnique({
    where: { id: enrollmentId },
    include: { skema: { select: { programKind: true } } },
  });
  if (!enrollment) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Pendaftaran sertifikasi tidak ditemukan');
  }
  await assertSkemaAssessorAuthorized(enrollment.skemaId, actorUserId, actorRole);

  if (enrollment.praAsesmenStatus === 'NOT_SUBMITTED') {
    throw new AppError(
      409,
      ERROR_CODES.INVALID_STATE_TRANSITION,
      'Peserta belum mengajukan berkas pra-asesmen'
    );
  }

  const updated = await prisma.sertifikasiEnrollment.update({
    where: { id: enrollmentId },
    data: {
      praAsesmenStatus: input.status,
      praAsesmenNote: input.note,
      praAsesmenVerifiedById: actorUserId,
      praAsesmenVerifiedAt: new Date(),
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'PRA_ASESMEN_REVIEWED',
    entityType: 'sertifikasi_enrollments',
    entityId: updated.id,
    metadata: { status: input.status },
    ipAddress: ip,
  });

  return updated;
}


export async function recordTrainingAttendance(
  enrollmentId: string,
  actorUserId: string,
  actorRole: string,
  input: RecordTrainingAttendanceInput,
  ip?: string
) {
  const enrollment = await prisma.sertifikasiEnrollment.findUnique({
    where: { id: enrollmentId },
    include: {
      skema: true,
      user: { select: { namaLengkap: true } },
    },
  });
  if (!enrollment) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Pendaftaran pelatihan tidak ditemukan');
  }
  await assertSkemaAssessorAuthorized(enrollment.skemaId, actorUserId, actorRole);
  if (enrollment.status !== 'active') {
    throw new AppError(
      409,
      ERROR_CODES.INVALID_STATE_TRANSITION,
      'Pendaftaran pelatihan belum berstatus aktif'
    );
  }
  if (enrollment.skema.programKind !== 'PELATIHAN') {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      'Presensi pelatihan hanya berlaku untuk program bertipe PELATIHAN'
    );
  }

  const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const attendance = await tx.trainingAttendance.upsert({
      where: { enrollmentId: enrollment.id },
      update: {
        status: input.status,
        notes: input.notes ?? null,
        verifiedById: actorUserId,
        verifiedAt: new Date(),
      },
      create: {
        enrollmentId: enrollment.id,
        userId: enrollment.userId,
        skemaId: enrollment.skemaId,
        status: input.status,
        notes: input.notes ?? null,
        verifiedById: actorUserId,
        verifiedAt: new Date(),
      },
    });

    let issuedCertificate = null;
    if (input.status === 'completed' && input.issue_training_certificate) {
      const existingCert = await tx.certificate.findFirst({
        where: {
          userId: enrollment.userId,
          skemaId: enrollment.skemaId,
          status: 'active',
        },
      });
      if (existingCert) {
        issuedCertificate = existingCert;
      } else {
        const now = new Date();
        const nomorSertifikat = `TRN-${enrollment.skema.kodeSkema}-${now.getFullYear()}-${crypto
          .randomUUID()
          .slice(0, 6)
          .toUpperCase()}`;
        const verificationToken = crypto.randomUUID();
        const pdfBuffer = await generateCertificatePdfBuffer({
          nomorSertifikat,
          namaPeserta: enrollment.user.namaLengkap,
          namaSkema: enrollment.skema.namaSkema,
          kodeSkema: enrollment.skema.kodeSkema,
          issuerName: enrollment.skema.issuerName,
          certificateType: 'COURSE_COMPLETION',
          status: 'active',
          issuedAt: now,
          expiredAt: null,
          verificationUrl: `${env.PUBLIC_WEB_URL.replace(/\/$/, '')}/verify/${verificationToken}`,
        });
        const uploaded = await saveUploadedBuffer({
          buffer: pdfBuffer,
          mimeType: 'application/pdf',
          category: 'certificates',
        });
        issuedCertificate = await tx.certificate.create({
          data: {
            userId: enrollment.userId,
            skemaId: enrollment.skemaId,
            examAttemptId: null,
            nomorSertifikat,
            verificationToken,
            certificateType: 'COURSE_COMPLETION',
            issuerName: enrollment.skema.issuerName,
            status: 'active',
            issuedAt: now,
            pdfUrl: uploaded.file_url,
          },
        });
      }
    }

    return { attendance, certificate: issuedCertificate };
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'TRAINING_ATTENDANCE_RECORDED',
    entityType: 'training_attendances',
    entityId: result.attendance.id,
    metadata: { status: input.status, certificateIssued: Boolean(result.certificate) },
    ipAddress: ip,
  });

  return result;
}

