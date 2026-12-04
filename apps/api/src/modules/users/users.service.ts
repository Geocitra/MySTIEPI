import type { Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import {
  ERROR_CODES,
  type AssignDosenPaInput,
  type CreateDosenInput,
  type CreateInstrukturAsesorInput,
  type CreateMahasiswaInput,
  type ListUsersQuery,
  type UpdateUserStatusInput,
} from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';

export async function listUsers(query: ListUsersQuery) {
  const { page, limit, search, role } = query;
  const skip = (page - 1) * limit;

  const where: Prisma.UserWhereInput = {
    ...(role ? { primaryRole: role } : {}),
    ...(search
      ? {
          OR: [
            { namaLengkap: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
            { mahasiswaProfile: { nim: { contains: search, mode: 'insensitive' } } },
            { dosenProfile: { nidn: { contains: search, mode: 'insensitive' } } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.user.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        namaLengkap: true,
        noHp: true,
        primaryRole: true,
        isActive: true,
        createdAt: true,
        mahasiswaProfile: { select: { id: true, nim: true, angkatan: true, statusAkademik: true } },
        dosenProfile: { select: { id: true, nidn: true, isAsesor: true } },
        publicParticipantProfile: { select: { id: true, instansi: true } },
      },
    }),
    prisma.user.count({ where }),
  ]);

  return {
    items,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function createMahasiswa(
  input: CreateMahasiswaInput,
  actorUserId: string,
  ip?: string
) {
  const prodi = await prisma.programStudi.findUnique({
    where: { id: input.prodi_id },
    select: { id: true },
  });
  if (!prodi) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Program studi tidak ditemukan');
  }

  const passwordHash = await bcrypt.hash(input.password, 12);

  const created = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const user = await tx.user.create({
      data: {
        email: input.email,
        passwordHash,
        namaLengkap: input.nama_lengkap,
        noHp: input.no_hp ?? null,
        primaryRole: 'mahasiswa',
        isActive: true,
      },
      select: { id: true, email: true, namaLengkap: true, primaryRole: true, isActive: true },
    });

    const profile = await tx.mahasiswaProfile.create({
      data: {
        userId: user.id,
        nim: input.nim,
        prodiId: input.prodi_id,
        angkatan: input.angkatan,
        dosenPaId: input.dosen_pa_id ?? null,
      },
    });

    return { user, profile };
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'USER_MAHASISWA_CREATED',
    entityType: 'users',
    entityId: created.user.id,
    ipAddress: ip,
  });

  return created;
}

export async function createDosen(
  input: CreateDosenInput,
  actorUserId: string,
  ip?: string
) {
  const prodi = await prisma.programStudi.findUnique({
    where: { id: input.prodi_id },
    select: { id: true },
  });
  if (!prodi) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Program studi tidak ditemukan');
  }

  const passwordHash = await bcrypt.hash(input.password, 12);

  const created = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const user = await tx.user.create({
      data: {
        email: input.email,
        passwordHash,
        namaLengkap: input.nama_lengkap,
        noHp: input.no_hp ?? null,
        primaryRole: input.primary_role,
        isActive: true,
      },
      select: { id: true, email: true, namaLengkap: true, primaryRole: true, isActive: true },
    });

    const profile = await tx.dosenProfile.create({
      data: {
        userId: user.id,
        nidn: input.nidn,
        prodiId: input.prodi_id,
        jabatanAkademik: input.jabatan_akademik ?? null,
        spesialisasi: input.spesialisasi ?? null,
        isAsesor: input.is_asesor,
      },
    });

    return { user, profile };
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'USER_DOSEN_CREATED',
    entityType: 'users',
    entityId: created.user.id,
    ipAddress: ip,
  });

  return created;
}

export async function updateUserStatus(
  targetUserId: string,
  input: UpdateUserStatusInput,
  actorUserId: string,
  ip?: string
) {
  const updated = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const user = await tx.user.update({
      where: { id: targetUserId },
      data: {
        ...(input.is_active !== undefined ? { isActive: input.is_active } : {}),
      },
      select: { id: true, email: true, namaLengkap: true, primaryRole: true, isActive: true },
    });

    if (input.status_akademik !== undefined) {
      await tx.mahasiswaProfile.updateMany({
        where: { userId: targetUserId },
        data: { statusAkademik: input.status_akademik },
      });
    }

    return user;
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'USER_STATUS_UPDATED',
    entityType: 'users',
    entityId: targetUserId,
    metadata: input,
    ipAddress: ip,
  });

  return updated;
}

export async function assignDosenPa(
  targetUserId: string,
  input: AssignDosenPaInput,
  actorUserId: string,
  ip?: string
) {
  const mhs = await prisma.mahasiswaProfile.findUnique({
    where: { userId: targetUserId },
    select: { id: true, nim: true },
  });
  if (!mhs) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil mahasiswa tidak ditemukan');
  }

  if (input.dosen_pa_id) {
    const dosen = await prisma.dosenProfile.findUnique({
      where: { id: input.dosen_pa_id },
      select: { id: true },
    });
    if (!dosen) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil Dosen PA tidak ditemukan');
    }
  }

  const updated = await prisma.mahasiswaProfile.update({
    where: { id: mhs.id },
    data: { dosenPaId: input.dosen_pa_id },
    select: {
      id: true,
      nim: true,
      dosenPaId: true,
      dosenPa: { select: { id: true, nidn: true, user: { select: { namaLengkap: true } } } },
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'USER_DOSEN_PA_ASSIGNED',
    entityType: 'mahasiswa_profiles',
    entityId: mhs.id,
    metadata: { dosenPaId: input.dosen_pa_id },
    ipAddress: ip,
  });

  return updated;
}

export async function createInstrukturAsesor(
  input: CreateInstrukturAsesorInput,
  actorUserId: string,
  ip?: string
) {
  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await prisma.user.create({
    data: {
      email: input.email,
      passwordHash,
      namaLengkap: input.nama_lengkap,
      noHp: input.no_hp ?? null,
      primaryRole: 'instruktur_asesor',
      isActive: true,
    },
    select: { id: true, email: true, namaLengkap: true, primaryRole: true, isActive: true },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'USER_INSTRUKTUR_ASESOR_CREATED',
    entityType: 'users',
    entityId: user.id,
    ipAddress: ip,
  });

  return user;
}
