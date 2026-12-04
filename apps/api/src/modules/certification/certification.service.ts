import crypto from 'node:crypto';
import type { Prisma } from '@prisma/client';
import {
  ERROR_CODES,
  type AssignSkemaAssessorInput,
  type CreateSkemaSertifikasiInput,
  type EnrollSertifikasiInput,
  type ExternalSyncCertificateInput,
  type ListCertificatesManageQuery,
  type ProgramKind,
  type RecordTrainingAttendanceInput,
  type ReviewPraAsesmenInput,
  type RevokeCertificateInput,
  type SubmitPraAsesmenInput,
  type TrainingDeliveryMode,
  type UpdateSkemaSertifikasiInput,
} from '@mystiepi/shared';
import { env } from '../../config/env.js';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';
import { getMyLkam } from '../grading/grading.service.js';

export async function listPublishedSkemas(filters?: {
  programKind?: ProgramKind;
  deliveryMode?: TrainingDeliveryMode;
}) {
  return prisma.skemaSertifikasi.findMany({
    where: {
      isPublished: true,
      ...(filters?.programKind ? { programKind: filters.programKind } : {}),
      ...(filters?.deliveryMode ? { deliveryMode: filters.deliveryMode } : {}),
    },
    include: {
      prerequisiteSkema: {
        select: { id: true, kodeSkema: true, namaSkema: true },
      },
    },
    orderBy: [{ programKind: 'asc' }, { academyCategory: 'asc' }, { namaSkema: 'asc' }],
  });
}

export async function assertSkemaEnrollmentEligible(
  userId: string,
  actorRole: string,
  skema: {
    id: string;
    targetAudience: string;
    prerequisiteSkemaId: string | null;
    externalPortalUrl: string | null;
  }
) {
  if (skema.targetAudience === 'MAHASISWA_ONLY' && actorRole === 'peserta_umum') {
    const portalHint =
      skema.externalPortalUrl ?? env.PUBLIC_TRAINING_PORTAL_URL ?? 'Portal Pelatihan Umum';
    throw new AppError(
      403,
      ERROR_CODES.FORBIDDEN,
      `Program ini khusus Mahasiswa terdaftar STIEPI. Peserta umum silakan mendaftar melalui ${portalHint}`
    );
  }

  if (skema.prerequisiteSkemaId) {
    const passedPrerequisite = await prisma.certificate.findFirst({
      where: {
        userId,
        skemaId: skema.prerequisiteSkemaId,
        status: 'active',
      },
      select: { id: true },
    });
    if (!passedPrerequisite) {
      throw new AppError(
        409,
        ERROR_CODES.PREREQUISITE_NOT_MET,
        'Anda wajib menyelesaikan pelatihan prasyarat dan memperoleh sertifikat pelatihan sebelum mendaftar sertifikasi LSP ini'
      );
    }
  }
}

export async function createSkemaSertifikasi(
  input: CreateSkemaSertifikasiInput,
  actorUserId: string,
  ip?: string
) {
  if (input.prerequisite_skema_id) {
    const prereq = await prisma.skemaSertifikasi.findUnique({
      where: { id: input.prerequisite_skema_id },
      select: { id: true },
    });
    if (!prereq) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Skema pelatihan prasyarat tidak ditemukan');
    }
  }

  const skema = await prisma.skemaSertifikasi.create({
    data: {
      kodeSkema: input.kode_skema,
      namaSkema: input.nama_skema,
      deskripsi: input.deskripsi ?? null,
      academyCategory: input.academy_category,
      certificateType: input.certificate_type,
      programKind: input.program_kind,
      deliveryMode: input.delivery_mode,
      targetAudience: input.target_audience,
      lokasiOffline: input.lokasi_offline ?? null,
      jadwalMulai: input.jadwal_mulai ?? null,
      jadwalSelesai: input.jadwal_selesai ?? null,
      prerequisiteSkemaId: input.prerequisite_skema_id ?? null,
      externalPortalUrl: input.external_portal_url ?? null,
      issuerName: input.issuer_name,
      lspSchemeCode: input.lsp_scheme_code ?? null,
      isCountedForGraduation: input.is_counted_for_graduation,
      biaya: input.biaya,
      durasiMenit: input.durasi_menit,
      passingGrade: input.passing_grade,
      maxAttempts: input.max_attempts,
      masaBerlakuBulan: input.masa_berlaku_bulan ?? null,
      isPublished: input.is_published,
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'SKEMA_SERTIFIKASI_CREATED',
    entityType: 'skema_sertifikasis',
    entityId: skema.id,
    ipAddress: ip,
  });

  return skema;
}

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

export async function issueCertificateForAttempt(
  attemptId: string,
  actorUserId: string,
  actorRole: string,
  ip?: string
) {
  const attempt = await prisma.examAttempt.findUnique({
    where: { id: attemptId },
    include: {
      exam: {
        include: { skema: true },
      },
      certificate: true,
    },
  });

  if (!attempt || !attempt.exam.skema) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Attempt ujian sertifikasi tidak ditemukan');
  }

  if (
    (actorRole === 'mahasiswa' || actorRole === 'peserta_umum') &&
    attempt.userId !== actorUserId
  ) {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda tidak berhak menerbitkan sertifikat milik orang lain');
  }

  if (attempt.certificate) {
    return attempt.certificate;
  }

  if (!attempt.isPassed) {
    throw new AppError(
      409,
      ERROR_CODES.CONFLICT,
      'Peserta belum lulus ujian sertifikasi ini'
    );
  }

  const skema = attempt.exam.skema;
  const now = new Date();
  const expiredAt = skema.masaBerlakuBulan
    ? new Date(new Date(now).setMonth(now.getMonth() + skema.masaBerlakuBulan))
    : null;

  const nomorSertifikat = `STIEPI-${skema.kodeSkema}-${now.getFullYear()}-${crypto
    .randomUUID()
    .slice(0, 8)
    .toUpperCase()}`;

  const cert = await prisma.certificate.create({
    data: {
      userId: attempt.userId,
      skemaId: skema.id,
      examAttemptId: attempt.id,
      nomorSertifikat,
      certificateType: skema.certificateType,
      issuerName: skema.issuerName,
      status: 'active',
      issuedAt: now,
      expiredAt,
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'CERTIFICATE_ISSUED',
    entityType: 'certificates',
    entityId: cert.id,
    metadata: { nomorSertifikat },
    ipAddress: ip,
  });

  return cert;
}

export async function verifyCertificatePublic(verificationToken: string) {
  const cert = await prisma.certificate.findUnique({
    where: { verificationToken },
    include: {
      user: { select: { namaLengkap: true } },
      skema: { select: { kodeSkema: true, namaSkema: true, academyCategory: true } },
    },
  });

  if (!cert) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Sertifikat tidak ditemukan');
  }

  const isExpired = cert.expiredAt ? new Date() > cert.expiredAt : false;

  return {
    nomor_sertifikat: cert.nomorSertifikat,
    pemegang: cert.user.namaLengkap,
    skema: cert.skema,
    certificate_type: cert.certificateType,
    issuer_name: cert.issuerName,
    status: cert.status === 'revoked' ? 'revoked' : isExpired ? 'expired' : 'active',
    revoke_reason: cert.status === 'revoked' ? cert.revokeReason : null,
    issued_at: cert.issuedAt,
    expired_at: cert.expiredAt,
  };
}

export async function revokeCertificate(
  certId: string,
  actorUserId: string,
  input: RevokeCertificateInput,
  ip?: string
) {
  const cert = await prisma.certificate.update({
    where: { id: certId },
    data: {
      status: 'revoked',
      revokeReason: input.reason,
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'CERTIFICATE_REVOKED',
    entityType: 'certificates',
    entityId: cert.id,
    metadata: { reason: input.reason },
    ipAddress: ip,
  });

  return cert;
}

export async function getStudentFourAssetsSummary(userId: string) {
  const [lkam, activeCertificates] = await Promise.all([
    getMyLkam(userId),
    prisma.certificate.findMany({
      where: {
        userId,
        status: 'active',
        skema: { isCountedForGraduation: true },
      },
      include: {
        skema: { select: { kodeSkema: true, namaSkema: true, certificateType: true } },
      },
    }),
  ]);

  const minRequiredCerts = 2;

  return {
    asset_1_academic_degree: {
      ipk: lkam.summary.ipk,
      total_sks_lulus: lkam.summary.total_sks_lulus,
    },
    asset_2_professional_credentials: {
      earned_count: activeCertificates.length,
      required_minimum: minRequiredCerts,
      is_graduation_requirement_met: activeCertificates.length >= minRequiredCerts,
      certificates: activeCertificates.map((c) => ({
        nomor_sertifikat: c.nomorSertifikat,
        nama_skema: c.skema.namaSkema,
        certificate_type: c.certificateType,
        issued_at: c.issuedAt,
      })),
    },
  };
}

export async function listMyCertificates(userId: string) {
  return prisma.certificate.findMany({
    where: { userId },
    include: {
      skema: { select: { kodeSkema: true, namaSkema: true, academyCategory: true } },
    },
    orderBy: { issuedAt: 'desc' },
  });
}

export async function listAllSkemasForAdmin() {
  return prisma.skemaSertifikasi.findMany({
    include: {
      assessors: {
        include: {
          user: { select: { id: true, namaLengkap: true, email: true, primaryRole: true } },
        },
        orderBy: { createdAt: 'asc' },
      },
      _count: {
        select: {
          enrollments: true,
          certificates: true,
          bankSoals: true,
          exams: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function listEnrollmentsBySkema(
  skemaId: string,
  actorUserId?: string,
  actorRole?: string
) {
  if (actorUserId && actorRole) {
    await assertSkemaAssessorAuthorized(skemaId, actorUserId, actorRole);
  }
  return prisma.sertifikasiEnrollment.findMany({
    where: { skemaId },
    include: {
      user: {
        select: {
          id: true,
          namaLengkap: true,
          email: true,
          primaryRole: true,
          mahasiswaProfile: { select: { nim: true } },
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

export async function listMyAssessorSkemas(actorUserId: string, actorRole: string) {
  const isAdmin = actorRole === 'admin_academy' || actorRole === 'admin_akademik';
  return prisma.skemaSertifikasi.findMany({
    where: isAdmin
      ? { isPublished: true }
      : {
          isPublished: true,
          OR: [
            { assessors: { some: { userId: actorUserId } } },
            { assessors: { none: {} } },
          ],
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

export async function togglePublishSkema(
  skemaId: string,
  isPublished: boolean,
  actorUserId: string,
  ip?: string
) {
  const existing = await prisma.skemaSertifikasi.findUnique({ where: { id: skemaId } });
  if (!existing) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Skema sertifikasi tidak ditemukan');
  }

  const updated = await prisma.skemaSertifikasi.update({
    where: { id: skemaId },
    data: { isPublished },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: isPublished ? 'SKEMA_SERTIFIKASI_PUBLISHED' : 'SKEMA_SERTIFIKASI_UNPUBLISHED',
    entityType: 'skema_sertifikasi',
    entityId: updated.id,
    metadata: { kodeSkema: updated.kodeSkema, isPublished },
    ipAddress: ip,
  });

  return updated;
}

export async function assertSkemaAssessorAuthorized(
  skemaId: string,
  actorUserId: string,
  actorRole: string
) {
  if (actorRole === 'admin_academy' || actorRole === 'admin_akademik') {
    return;
  }
  const assigned = await prisma.skemaAssessor.findMany({
    where: { skemaId },
    select: { userId: true },
  });
  if (assigned.length > 0 && !assigned.some((a) => a.userId === actorUserId)) {
    throw new AppError(
      403,
      ERROR_CODES.FORBIDDEN,
      'Anda tidak ditugaskan sebagai instruktur atau asesor pada skema ini'
    );
  }
}

export async function updateSkemaSertifikasi(
  skemaId: string,
  input: UpdateSkemaSertifikasiInput,
  actorUserId: string,
  ip?: string
) {
  const existing = await prisma.skemaSertifikasi.findUnique({ where: { id: skemaId } });
  if (!existing) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Skema sertifikasi tidak ditemukan');
  }

  if (input.prerequisite_skema_id !== undefined && input.prerequisite_skema_id !== null) {
    if (input.prerequisite_skema_id === skemaId) {
      throw new AppError(
        400,
        ERROR_CODES.VALIDATION_ERROR,
        'Skema tidak dapat menjadi prasyarat bagi dirinya sendiri'
      );
    }
    const prereq = await prisma.skemaSertifikasi.findUnique({
      where: { id: input.prerequisite_skema_id },
      select: { id: true },
    });
    if (!prereq) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Skema pelatihan prasyarat tidak ditemukan');
    }
  }

  const nextDeliveryMode = input.delivery_mode ?? existing.deliveryMode;
  const nextLokasiOffline =
    input.lokasi_offline !== undefined ? input.lokasi_offline : existing.lokasiOffline;
  if (nextDeliveryMode !== 'ONLINE' && (!nextLokasiOffline || nextLokasiOffline.trim().length < 3)) {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      'lokasi_offline wajib diisi untuk pelatihan OFFLINE atau BLENDED'
    );
  }

  const updated = await prisma.skemaSertifikasi.update({
    where: { id: skemaId },
    data: {
      ...(input.nama_skema !== undefined ? { namaSkema: input.nama_skema } : {}),
      ...(input.deskripsi !== undefined ? { deskripsi: input.deskripsi } : {}),
      ...(input.academy_category !== undefined ? { academyCategory: input.academy_category } : {}),
      ...(input.certificate_type !== undefined ? { certificateType: input.certificate_type } : {}),
      ...(input.program_kind !== undefined ? { programKind: input.program_kind } : {}),
      ...(input.delivery_mode !== undefined ? { deliveryMode: input.delivery_mode } : {}),
      ...(input.target_audience !== undefined ? { targetAudience: input.target_audience } : {}),
      ...(input.lokasi_offline !== undefined ? { lokasiOffline: input.lokasi_offline } : {}),
      ...(input.jadwal_mulai !== undefined ? { jadwalMulai: input.jadwal_mulai } : {}),
      ...(input.jadwal_selesai !== undefined ? { jadwalSelesai: input.jadwal_selesai } : {}),
      ...(input.prerequisite_skema_id !== undefined
        ? { prerequisiteSkemaId: input.prerequisite_skema_id }
        : {}),
      ...(input.external_portal_url !== undefined
        ? { externalPortalUrl: input.external_portal_url }
        : {}),
      ...(input.issuer_name !== undefined ? { issuerName: input.issuer_name } : {}),
      ...(input.lsp_scheme_code !== undefined ? { lspSchemeCode: input.lsp_scheme_code } : {}),
      ...(input.is_counted_for_graduation !== undefined
        ? { isCountedForGraduation: input.is_counted_for_graduation }
        : {}),
      ...(input.biaya !== undefined ? { biaya: input.biaya } : {}),
      ...(input.durasi_menit !== undefined ? { durasiMenit: input.durasi_menit } : {}),
      ...(input.passing_grade !== undefined ? { passingGrade: input.passing_grade } : {}),
      ...(input.max_attempts !== undefined ? { maxAttempts: input.max_attempts } : {}),
      ...(input.masa_berlaku_bulan !== undefined
        ? { masaBerlakuBulan: input.masa_berlaku_bulan }
        : {}),
      ...(input.is_published !== undefined ? { isPublished: input.is_published } : {}),
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'SKEMA_SERTIFIKASI_UPDATED',
    entityType: 'skema_sertifikasis',
    entityId: updated.id,
    ipAddress: ip,
  });

  return updated;
}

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

export async function listCertificatesForAdmin(query: ListCertificatesManageQuery) {
  return prisma.certificate.findMany({
    where: {
      ...(query.skema_id ? { skemaId: query.skema_id } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            OR: [
              { nomorSertifikat: { contains: query.search, mode: 'insensitive' } },
              { user: { namaLengkap: { contains: query.search, mode: 'insensitive' } } },
              { user: { email: { contains: query.search, mode: 'insensitive' } } },
              {
                user: {
                  mahasiswaProfile: { nim: { contains: query.search, mode: 'insensitive' } },
                },
              },
            ],
          }
        : {}),
    },
    include: {
      user: {
        select: {
          id: true,
          namaLengkap: true,
          email: true,
          mahasiswaProfile: { select: { nim: true } },
        },
      },
      skema: { select: { id: true, kodeSkema: true, namaSkema: true, programKind: true } },
    },
    orderBy: { issuedAt: 'desc' },
    take: 100,
  });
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

export async function recordTrainingAttendance(
  enrollmentId: string,
  actorUserId: string,
  actorRole: string,
  input: RecordTrainingAttendanceInput,
  ip?: string
) {
  const enrollment = await prisma.sertifikasiEnrollment.findUnique({
    where: { id: enrollmentId },
    include: { skema: true },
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
        const nomorSertifikat = `TRN-${enrollment.skema.kodeSkema}-${new Date().getFullYear()}-${crypto
          .randomUUID()
          .slice(0, 6)
          .toUpperCase()}`;
        issuedCertificate = await tx.certificate.create({
          data: {
            userId: enrollment.userId,
            skemaId: enrollment.skemaId,
            examAttemptId: null,
            nomorSertifikat,
            certificateType: 'COURSE_COMPLETION',
            issuerName: enrollment.skema.issuerName,
            status: 'active',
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

export async function syncExternalCertificate(
  input: ExternalSyncCertificateInput,
  signatureHeader: string | undefined,
  ip?: string
) {
  const secret = process.env.EXTERNAL_SYNC_SECRET || env.EXTERNAL_SYNC_SECRET;
  if (!secret) {
    throw new AppError(
      503,
      ERROR_CODES.INTERNAL_ERROR,
      'EXTERNAL_SYNC_SECRET belum dikonfigurasi pada server'
    );
  }
  if (!signatureHeader) {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Header x-external-signature wajib disertakan');
  }

  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(`${input.identifier}:${input.kode_skema}:${input.nomor_sertifikat}`)
    .digest('hex');

  const sigBuf = Buffer.from(signatureHeader);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Signature sinkronisasi eksternal tidak valid');
  }

  const mhs = await prisma.mahasiswaProfile.findUnique({
    where: { nim: input.identifier },
    select: { userId: true },
  });
  const user = mhs
    ? await prisma.user.findUnique({ where: { id: mhs.userId }, select: { id: true } })
    : await prisma.user.findUnique({
        where: { email: input.identifier.toLowerCase() },
        select: { id: true },
      });

  if (!user) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'User / Mahasiswa tidak ditemukan');
  }

  const skema = await prisma.skemaSertifikasi.findUnique({
    where: { kodeSkema: input.kode_skema },
    select: { id: true, certificateType: true },
  });
  if (!skema) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Kode skema tidak ditemukan di MySTIEPI');
  }

  const existing = await prisma.certificate.findUnique({
    where: { nomorSertifikat: input.nomor_sertifikat },
  });
  if (existing) {
    return { idempotent: true, certificate: existing };
  }

  const certificate = await prisma.certificate.create({
    data: {
      userId: user.id,
      skemaId: skema.id,
      examAttemptId: null,
      nomorSertifikat: input.nomor_sertifikat,
      certificateType: skema.certificateType,
      issuerName: input.issuer_name,
      issuedAt: input.issued_at ?? new Date(),
      pdfUrl: input.pdf_url ?? null,
      status: 'active',
    },
  });

  await recordActivityLog({
    userId: user.id,
    action: 'EXTERNAL_CERTIFICATE_SYNCED',
    entityType: 'certificates',
    entityId: certificate.id,
    metadata: { nomorSertifikat: certificate.nomorSertifikat, issuer: input.issuer_name },
    ipAddress: ip,
  });

  return { idempotent: false, certificate };
}
