import type { Prisma } from '@prisma/client';
import {
  ERROR_CODES,
  type CreateDataChangeRequestInput,
  type DataChangeStatus,
  type ReviewDataChangeRequestInput,
} from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';

export async function createDataChangeRequest(
  actorUserId: string,
  input: CreateDataChangeRequestInput,
  ip?: string
) {
  const mhs = await prisma.mahasiswaProfile.findUnique({
    where: { userId: actorUserId },
    select: { id: true },
  });
  if (!mhs) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil mahasiswa tidak ditemukan');
  }

  const reqRecord = await prisma.dataChangeRequest.create({
    data: {
      mahasiswaId: mhs.id,
      fieldChangesJson: input.field_changes as Prisma.InputJsonValue,
      reason: input.reason,
      buktiUrl: input.bukti_url,
      status: 'pending',
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'DATA_CHANGE_REQUESTED',
    entityType: 'data_change_requests',
    entityId: reqRecord.id,
    ipAddress: ip,
  });

  return reqRecord;
}

export async function listMyDataChangeRequests(actorUserId: string) {
  const mhs = await prisma.mahasiswaProfile.findUnique({
    where: { userId: actorUserId },
    select: { id: true },
  });
  if (!mhs) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil mahasiswa tidak ditemukan');
  }
  return prisma.dataChangeRequest.findMany({
    where: { mahasiswaId: mhs.id },
    orderBy: { createdAt: 'desc' },
  });
}

export async function reviewDataChangeRequest(
  requestId: string,
  input: ReviewDataChangeRequestInput,
  actorUserId: string,
  ip?: string
) {
  const existing = await prisma.dataChangeRequest.findUnique({
    where: { id: requestId },
    include: { mahasiswa: { select: { userId: true } } },
  });
  if (!existing) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Pengajuan perubahan data tidak ditemukan');
  }
  if ((existing.status as DataChangeStatus) !== 'pending') {
    throw new AppError(
      409,
      ERROR_CODES.INVALID_STATE_TRANSITION,
      'Pengajuan perubahan data sudah diproses sebelumnya'
    );
  }

  const changes = existing.fieldChangesJson as {
    nama_lengkap?: string;
    no_hp?: string;
    avatar_url?: string;
    nik?: string;
    tempat_lahir?: string;
    tanggal_lahir?: string;
    agama?: string;
    jenis_kelamin?: string;
    kewarganegaraan?: string;
    nama_ibu?: string;
    jenjang_pendidikan_terakhir?: string;
    nomor_ijazah?: string;
  };

  const updated = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const rev = await tx.dataChangeRequest.update({
      where: { id: requestId },
      data: {
        status: input.status,
        catatanReviewer: input.catatan_reviewer ?? null,
        reviewedById: actorUserId,
        reviewedAt: new Date(),
      },
    });

    if (input.status === 'approved') {
      const hasUserUpdates =
        changes.nama_lengkap !== undefined ||
        changes.no_hp !== undefined ||
        changes.avatar_url !== undefined;

      if (hasUserUpdates) {
        await tx.user.update({
          where: { id: existing.mahasiswa.userId },
          data: {
            ...(changes.nama_lengkap !== undefined ? { namaLengkap: changes.nama_lengkap } : {}),
            ...(changes.no_hp !== undefined ? { noHp: changes.no_hp } : {}),
            ...(changes.avatar_url !== undefined ? { avatarUrl: changes.avatar_url } : {}),
          },
        });
      }

      const parsedBirthDate =
        changes.tanggal_lahir !== undefined ? new Date(changes.tanggal_lahir) : undefined;
      const biodataUpdates: Prisma.MahasiswaBiodataUncheckedUpdateInput = {
        ...(changes.nik !== undefined ? { nik: changes.nik } : {}),
        ...(changes.tempat_lahir !== undefined ? { tempatLahir: changes.tempat_lahir } : {}),
        ...(parsedBirthDate && !Number.isNaN(parsedBirthDate.getTime())
          ? { tanggalLahir: parsedBirthDate }
          : {}),
        ...(changes.agama !== undefined ? { agama: changes.agama } : {}),
        ...(changes.jenis_kelamin !== undefined ? { jenisKelamin: changes.jenis_kelamin } : {}),
        ...(changes.kewarganegaraan !== undefined
          ? { kewarganegaraan: changes.kewarganegaraan }
          : {}),
        ...(changes.nama_ibu !== undefined ? { namaIbu: changes.nama_ibu } : {}),
        ...(changes.jenjang_pendidikan_terakhir !== undefined
          ? { jenjangPendidikanTerakhir: changes.jenjang_pendidikan_terakhir }
          : {}),
        ...(changes.nomor_ijazah !== undefined ? { nomorIjazah: changes.nomor_ijazah } : {}),
      };

      if (Object.keys(biodataUpdates).length > 0) {
        await tx.mahasiswaBiodata.upsert({
          where: { mahasiswaId: existing.mahasiswaId },
          update: biodataUpdates,
          create: {
            mahasiswaId: existing.mahasiswaId,
            ...(biodataUpdates as Omit<Prisma.MahasiswaBiodataUncheckedCreateInput, 'mahasiswaId'>),
          },
        });
      }
    }

    return rev;
  });

  await recordActivityLog({
    userId: actorUserId,
    action: `DATA_CHANGE_${input.status.toUpperCase()}`,
    entityType: 'data_change_requests',
    entityId: updated.id,
    metadata: changes,
    ipAddress: ip,
  });

  return updated;
}

export async function listAllDataChangeRequests(status?: DataChangeStatus) {
  return prisma.dataChangeRequest.findMany({
    where: status ? { status } : undefined,
    include: {
      mahasiswa: {
        select: {
          id: true,
          nim: true,
          user: { select: { namaLengkap: true, email: true } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}
