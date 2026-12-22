import type { Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import {
  ERROR_CODES,
  ROLE_GROUPS,
  hasAnyRole,
  type AssignDosenPaInput,
  type CreateDosenInput,
  type CreateInstrukturAsesorInput,
  type CreateMahasiswaInput,
  type ListActivityLogsQuery,
  type ListUsersQuery,
  type UpdateMahasiswaAcademicInput,
  type UpdateUserStatusInput,
  type UserRole,
} from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';
import { generateNextNim } from '../academic/academic.codegen.service.js';

export async function listUsers(query: ListUsersQuery) {
  const page = Math.max(1, Number(query.page ?? 1));
  const limit = Math.min(100, Math.max(1, Number(query.limit ?? 20)));
  const { search, role } = query;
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
        mahasiswaProfile: {
          select: { id: true, nim: true, angkatan: true, statusAkademik: true, dosenPaId: true },
        },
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
    select: { id: true, isActive: true },
  });
  if (!prodi || !prodi.isActive) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Program studi tidak ditemukan atau non-aktif');
  }
  if (input.dosen_pa_id) {
    const dosenPa = await prisma.dosenProfile.findUnique({
      where: { id: input.dosen_pa_id },
      select: { id: true },
    });
    if (!dosenPa) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Dosen PA tidak ditemukan');
    }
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

    const resolvedNim =
      input.nim.trim().toUpperCase() === 'AUTO'
        ? (await generateNextNim(tx, input.prodi_id, input.angkatan)).nim
        : input.nim;

    const profile = await tx.mahasiswaProfile.create({
      data: {
        userId: user.id,
        nim: resolvedNim,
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
    select: { id: true, isActive: true },
  });
  if (!prodi || !prodi.isActive) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Program studi tidak ditemukan atau non-aktif');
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
  actorRole: UserRole,
  ip?: string
) {
  if (targetUserId === actorUserId && input.is_active === false) {
    throw new AppError(
      409,
      ERROR_CODES.CONFLICT,
      'Anda tidak dapat menonaktifkan akun Anda sendiri'
    );
  }

  const targetUser = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: { id: true, primaryRole: true },
  });
  if (!targetUser) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Pengguna tidak ditemukan');
  }

  if (
    hasAnyRole(targetUser.primaryRole, ROLE_GROUPS.STAFF_ANY_ADMIN) &&
    actorRole !== 'super_admin'
  ) {
    throw new AppError(
      403,
      ERROR_CODES.FORBIDDEN,
      'Hanya Super Admin yang dapat mengubah status akun admin lain'
    );
  }

  const updated = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const user = await tx.user.update({
      where: { id: targetUserId },
      data: {
        ...(input.is_active !== undefined ? { isActive: input.is_active } : {}),
      },
      select: { id: true, email: true, namaLengkap: true, primaryRole: true, isActive: true },
    });

    if (input.is_active === false) {
      await tx.refreshToken.updateMany({
        where: { userId: targetUserId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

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

export async function updateMahasiswaAcademic(
  mahasiswaId: string,
  input: UpdateMahasiswaAcademicInput,
  actorUserId: string,
  ip?: string
) {
  const mhs = await prisma.mahasiswaProfile.findUnique({
    where: { id: mahasiswaId },
    select: { id: true, userId: true },
  });
  if (!mhs) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil mahasiswa tidak ditemukan');
  }
  if (input.prodi_id) {
    const prodi = await prisma.programStudi.findUnique({ where: { id: input.prodi_id }, select: { id: true } });
    if (!prodi) throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Program studi tidak ditemukan');
  }
  const updated = await prisma.mahasiswaProfile.update({
    where: { id: mahasiswaId },
    data: {
      ...(input.prodi_id !== undefined ? { prodiId: input.prodi_id } : {}),
      ...(input.sks_maksimal !== undefined ? { sksMaksimal: input.sks_maksimal } : {}),
      ...(input.sks_alih_kredit !== undefined ? { sksAlihKredit: input.sks_alih_kredit } : {}),
      ...(input.layanan_studi !== undefined ? { layananStudi: input.layanan_studi } : {}),
      ...(input.skema_layanan !== undefined ? { skemaLayanan: input.skema_layanan } : {}),
      ...(input.status_akademik !== undefined ? { statusAkademik: input.status_akademik } : {}),
    },
    include: {
      prodi: { select: { id: true, kodeProdi: true, namaProdi: true } },
    },
  });
  await recordActivityLog({
    userId: actorUserId,
    action: 'MAHASISWA_ACADEMIC_UPDATED',
    entityType: 'mahasiswa_profiles',
    entityId: updated.id,
    metadata: input,
    ipAddress: ip,
  });
  return updated;
}

export async function listActivityLogs(query: ListActivityLogsQuery) {
  const page = Math.max(1, Number(query.page ?? 1) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit ?? 20) || 20));
  const where: Prisma.ActivityLogWhereInput = {
    ...(query.action ? { action: { contains: query.action, mode: 'insensitive' } } : {}),
    ...(query.entity_type ? { entityType: { contains: query.entity_type, mode: 'insensitive' } } : {}),
    ...(query.user_id ? { userId: query.user_id } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.activityLog.findMany({
      where,
      include: {
        user: { select: { id: true, namaLengkap: true, email: true, primaryRole: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.activityLog.count({ where }),
  ]);

  return { items, total, page, limit };
}
