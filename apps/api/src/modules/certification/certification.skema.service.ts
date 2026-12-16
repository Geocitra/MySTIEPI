import {
  ERROR_CODES,
  hasAnyRole,
  ROLE_GROUPS,
  type CreateSkemaSertifikasiInput,
  type ProgramKind,
  type TrainingDeliveryMode,
  type UpdateSkemaSertifikasiInput,
} from '@mystiepi/shared';
import { env } from '../../config/env.js';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';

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
  if (hasAnyRole(actorRole, ROLE_GROUPS.LSP_ADMIN)) {
    return;
  }
  const assigned = await prisma.skemaAssessor.findFirst({
    where: { skemaId, userId: actorUserId },
    select: { id: true },
  });
  if (!assigned) {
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

export {
  listSkemaAssessors,
  assignSkemaAssessor,
  removeSkemaAssessor,
  getAcademyOverview,
} from './certification.assessor.service.js';

