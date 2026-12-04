import type { Prisma } from '@prisma/client';
import {
  ERROR_CODES,
  type CreateDispensasiInput,
  type DispensationStatus,
  type ReviewDispensasiInput,
  type UserRole,
} from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';

const VALID_DISPENSATION_TRANSITIONS: Record<
  DispensationStatus,
  readonly DispensationStatus[]
> = {
  pending: ['approved', 'rejected'],
  approved: [],
  rejected: [],
};

export function assertValidDispensationTransition(
  from: DispensationStatus,
  to: DispensationStatus
): void {
  const allowed = VALID_DISPENSATION_TRANSITIONS[from];
  if (!allowed.includes(to)) {
    throw new AppError(
      409,
      ERROR_CODES.INVALID_STATE_TRANSITION,
      `Transisi status dispensasi dari '${from}' ke '${to}' tidak diizinkan`
    );
  }
}

export async function createDispensasi(
  actorUserId: string,
  input: CreateDispensasiInput,
  ip?: string
) {
  const mhs = await prisma.mahasiswaProfile.findUnique({
    where: { userId: actorUserId },
    select: { id: true },
  });
  if (!mhs) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil mahasiswa tidak ditemukan');
  }

  const enrollment = await prisma.enrollment.findUnique({
    where: {
      mahasiswaId_kelasId: { mahasiswaId: mhs.id, kelasId: input.kelas_id },
    },
    select: { status: true },
  });
  if (!enrollment || enrollment.status !== 'approved') {
    throw new AppError(
      403,
      ERROR_CODES.ENROLLMENT_REQUIRED,
      'Anda tidak terdaftar aktif pada kelas ini'
    );
  }

  if (input.target_type === 'sesi') {
    const sesi = await prisma.sesiKuliah.findFirst({
      where: { id: input.target_id, kelasId: input.kelas_id },
      select: { id: true },
    });
    if (!sesi) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Sesi kuliah tidak ditemukan di kelas ini');
    }
  } else if (input.target_type === 'tugas') {
    const tugas = await prisma.tugas.findFirst({
      where: { id: input.target_id, kelasId: input.kelas_id },
      select: { id: true },
    });
    if (!tugas) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Tugas tidak ditemukan di kelas ini');
    }
  }

  const existingPending = await prisma.izinDispensasi.findFirst({
    where: {
      mahasiswaId: mhs.id,
      targetType: input.target_type,
      targetId: input.target_id,
      status: 'pending',
    },
    select: { id: true },
  });
  if (existingPending) {
    throw new AppError(
      409,
      ERROR_CODES.CONFLICT,
      'Pengajuan izin/dispensasi untuk target ini masih menunggu persetujuan'
    );
  }

  const dispensasi = await prisma.izinDispensasi.create({
    data: {
      mahasiswaId: mhs.id,
      kelasId: input.kelas_id,
      targetType: input.target_type,
      targetId: input.target_id,
      jenis: input.jenis,
      alasan: input.alasan,
      buktiUrl: input.bukti_url,
      status: 'pending',
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'DISPENSASI_SUBMITTED',
    entityType: 'izin_dispensasis',
    entityId: dispensasi.id,
    ipAddress: ip,
  });

  return dispensasi;
}

export async function reviewDispensasi(
  dispensasiId: string,
  actorUserId: string,
  actorRole: UserRole,
  input: ReviewDispensasiInput,
  ip?: string
) {
  const existing = await prisma.izinDispensasi.findUnique({
    where: { id: dispensasiId },
    include: {
      kelas: { select: { dosen: { select: { userId: true } } } },
    },
  });

  if (!existing) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Pengajuan dispensasi tidak ditemukan');
  }

  if (existing.targetType === 'exam' && actorRole !== 'admin_akademik') {
    throw new AppError(
      403,
      ERROR_CODES.FORBIDDEN,
      'Dispensasi ujian resmi hanya dapat disetujui oleh Admin Biro Akademik'
    );
  }

  if (actorRole === 'dosen' && existing.kelas.dosen.userId !== actorUserId) {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda bukan dosen pengampu kelas ini');
  }

  assertValidDispensationTransition(existing.status as DispensationStatus, input.status);

  const updated = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const rev = await tx.izinDispensasi.update({
      where: { id: dispensasiId },
      data: {
        status: input.status,
        extendedDeadlineAt:
          input.status === 'approved' ? (input.extended_deadline_at ?? null) : null,
        catatanReviewer: input.catatan_reviewer ?? null,
        reviewedById: actorUserId,
        reviewedAt: new Date(),
      },
    });

    if (input.status === 'approved' && existing.targetType === 'sesi') {
      const presensiStatus = existing.jenis === 'sakit' ? 'sakit' : 'izin';
      await tx.presensi.upsert({
        where: {
          sesiId_mahasiswaId: {
            sesiId: existing.targetId,
            mahasiswaId: existing.mahasiswaId,
          },
        },
        update: {
          status: presensiStatus,
          sumber: 'dispensasi',
        },
        create: {
          sesiId: existing.targetId,
          mahasiswaId: existing.mahasiswaId,
          status: presensiStatus,
          sumber: 'dispensasi',
        },
      });
    }

    return rev;
  });

  await recordActivityLog({
    userId: actorUserId,
    action: `DISPENSASI_${input.status.toUpperCase()}`,
    entityType: 'izin_dispensasis',
    entityId: updated.id,
    ipAddress: ip,
  });

  return updated;
}

export async function listMyDispensations(actorUserId: string) {
  const mhs = await prisma.mahasiswaProfile.findUnique({
    where: { userId: actorUserId },
    select: { id: true },
  });
  if (!mhs) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil mahasiswa tidak ditemukan');
  }
  return prisma.izinDispensasi.findMany({
    where: { mahasiswaId: mhs.id },
    orderBy: { createdAt: 'desc' },
  });
}

export async function listDispensationsByKelas(kelasId: string) {
  return prisma.izinDispensasi.findMany({
    where: { kelasId },
    include: {
      mahasiswa: { select: { id: true, nim: true, user: { select: { namaLengkap: true } } } },
    },
    orderBy: { createdAt: 'desc' },
  });
}
