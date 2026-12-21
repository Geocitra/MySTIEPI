import {
  ERROR_CODES,
  type CreateSubModulInput,
  type UpdateSubModulInput,
  type UserRole,
} from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';
import { assertSesiLecturerOwnership } from './learning.shared.js';

export async function createSubModulSesi(
  sesiId: string,
  input: CreateSubModulInput,
  actorUserId: string,
  actorRole: UserRole,
  ip?: string
) {
  await assertSesiLecturerOwnership(sesiId, actorUserId, actorRole);

  const subModul = await prisma.subModulSesi.create({
    data: {
      sesiId,
      judul: input.judul,
      deskripsi: input.deskripsi ?? null,
      urutan: input.urutan ?? 0,
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'SUB_MODUL_SESI_CREATED',
    entityType: 'sub_modul_sesis',
    entityId: subModul.id,
    ipAddress: ip,
  });

  return subModul;
}

export async function updateSubModulSesi(
  subModulId: string,
  input: UpdateSubModulInput,
  actorUserId: string,
  actorRole: UserRole,
  ip?: string
) {
  const existing = await prisma.subModulSesi.findUnique({
    where: { id: subModulId },
    select: { id: true, sesiId: true },
  });
  if (!existing) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Sub-modul sesi tidak ditemukan');
  }
  await assertSesiLecturerOwnership(existing.sesiId, actorUserId, actorRole);

  const updated = await prisma.subModulSesi.update({
    where: { id: subModulId },
    data: {
      ...(input.judul !== undefined ? { judul: input.judul } : {}),
      ...(input.deskripsi !== undefined ? { deskripsi: input.deskripsi } : {}),
      ...(input.urutan !== undefined ? { urutan: input.urutan } : {}),
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'SUB_MODUL_SESI_UPDATED',
    entityType: 'sub_modul_sesis',
    entityId: subModulId,
    ipAddress: ip,
  });

  return updated;
}

export async function deleteSubModulSesi(
  subModulId: string,
  actorUserId: string,
  actorRole: UserRole,
  ip?: string
) {
  const existing = await prisma.subModulSesi.findUnique({
    where: { id: subModulId },
    select: { id: true, sesiId: true },
  });
  if (!existing) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Sub-modul sesi tidak ditemukan');
  }
  await assertSesiLecturerOwnership(existing.sesiId, actorUserId, actorRole);

  await prisma.subModulSesi.delete({ where: { id: subModulId } });

  await recordActivityLog({
    userId: actorUserId,
    action: 'SUB_MODUL_SESI_DELETED',
    entityType: 'sub_modul_sesis',
    entityId: subModulId,
    ipAddress: ip,
  });

  return { deleted_id: subModulId };
}
