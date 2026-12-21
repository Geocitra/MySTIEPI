import {
  ERROR_CODES,
  isAllowedVideoEmbedUrl,
  type CreateBahanAjarInput,
  type UpdateBahanAjarInput,
  type UserRole,
} from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';

export async function trackBahanAjarAccess(
  bahanAjarId: string,
  actorUserId: string,
  actorRole: UserRole,
  ip?: string
) {
  const bahan = await prisma.bahanAjar.findUnique({
    where: { id: bahanAjarId },
    select: {
      id: true,
      mataKuliahId: true,
      isLibraryMaster: true,
      sesi: { select: { id: true, kelasId: true, pertemuanKe: true, deliveryMode: true } },
    },
  });
  if (!bahan) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Bahan ajar tidak ditemukan');
  }

  if (actorRole === 'mahasiswa' && !bahan.isLibraryMaster) {
    const [enrolled, policy] = await Promise.all([
      prisma.enrollment.findFirst({
        where: {
          status: 'approved',
          ikutTuton: true,
          mahasiswa: { userId: actorUserId },
          ...(bahan.sesi?.kelasId
            ? { kelasId: bahan.sesi.kelasId }
            : { kelas: { mataKuliahId: bahan.mataKuliahId } }),
        },
        select: {
          id: true,
          mahasiswaId: true,
          tutonActivatedAt: true,
          tataTertibAcceptedAt: true,
        },
      }),
      prisma.academicPolicy.findFirst({
        where: { isDefault: true },
        select: { requireTutonActivation: true, enforceSessionAttendanceGate: true },
      }),
    ]);
    if (!enrolled) {
      throw new AppError(
        403,
        ERROR_CODES.ENROLLMENT_REQUIRED,
        'Anda tidak memiliki akses ke materi kelas ini'
      );
    }
    if (
      policy?.requireTutonActivation &&
      bahan.sesi?.deliveryMode === 'ONLINE_ASYNC' &&
      !enrolled.tutonActivatedAt
    ) {
      throw new AppError(
        403,
        ERROR_CODES.TUTON_ACTIVATION_REQUIRED,
        'Anda wajib mengaktivasi Tuton sebelum mengakses materi kelas ini'
      );
    }
    if (policy?.enforceSessionAttendanceGate && bahan.sesi && bahan.sesi.pertemuanKe >= 1) {
      if (!enrolled.tataTertibAcceptedAt) {
        throw new AppError(
          403,
          ERROR_CODES.PREREQUISITE_NOT_MET,
          'Setujui Tata Tertib pada Sesi Pendahuluan sebelum membuka materi inisiasi'
        );
      }
      const attended = await prisma.presensi.findFirst({
        where: {
          sesiId: bahan.sesi.id,
          mahasiswaId: enrolled.mahasiswaId,
          status: { in: ['hadir', 'terlambat', 'izin', 'sakit'] },
        },
        select: { id: true },
      });
      if (!attended) {
        throw new AppError(
          403,
          ERROR_CODES.PREREQUISITE_NOT_MET,
          'Catat kehadiran sesi ini terlebih dahulu sebelum membuka materi inisiasi'
        );
      }
    }
  }

  const tracked = await prisma.materialAccess.upsert({
    where: {
      bahanAjarId_userId: {
        bahanAjarId,
        userId: actorUserId,
      },
    },
    create: {
      bahanAjarId,
      userId: actorUserId,
      accessCount: 1,
    },
    update: {
      accessCount: { increment: 1 },
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'MATERIAL_ACCESSED',
    entityType: 'bahan_ajars',
    entityId: bahanAjarId,
    metadata: { accessCount: tracked.accessCount },
    ipAddress: ip,
  });

  return tracked;
}

export async function listRbvBahanAjar(mataKuliahId?: string) {
  return prisma.bahanAjar.findMany({
    where: {
      isLibraryMaster: true,
      ...(mataKuliahId ? { mataKuliahId } : {}),
    },
    include: {
      mataKuliah: { select: { id: true, kodeMk: true, namaMk: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createBahanAjar(
  input: CreateBahanAjarInput,
  actorUserId: string,
  actorRole: UserRole,
  ip?: string
) {
  const mk = await prisma.mataKuliah.findUnique({
    where: { id: input.mata_kuliah_id },
    select: { id: true },
  });
  if (!mk) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Mata kuliah tidak ditemukan');
  }

  if (input.sesi_id) {
    const sesi = await prisma.sesiKuliah.findUnique({
      where: { id: input.sesi_id },
      select: {
        id: true,
        kelas: { select: { mataKuliahId: true, dosen: { select: { userId: true } } } },
      },
    });
    if (!sesi) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Sesi kuliah tidak ditemukan');
    }
    if (actorRole === 'dosen' && sesi.kelas.dosen.userId !== actorUserId) {
      throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda bukan dosen pengampu sesi kelas ini');
    }
    if (sesi.kelas.mataKuliahId !== input.mata_kuliah_id) {
      throw new AppError(
        400,
        ERROR_CODES.VALIDATION_ERROR,
        'Sesi kuliah tidak sesuai dengan mata kuliah yang dipilih'
      );
    }
  } else if (actorRole === 'dosen') {
    const teachesMk = await prisma.kelasKuliah.findFirst({
      where: { mataKuliahId: input.mata_kuliah_id, dosen: { userId: actorUserId } },
      select: { id: true },
    });
    if (!teachesMk) {
      throw new AppError(
        403,
        ERROR_CODES.FORBIDDEN,
        'Anda bukan dosen pengampu mata kuliah ini'
      );
    }
  }

  if (input.sub_modul_id) {
    if (!input.sesi_id) {
      throw new AppError(
        400,
        ERROR_CODES.VALIDATION_ERROR,
        'Sub-modul hanya dapat ditautkan jika sesi kuliah dipilih'
      );
    }
    const subModul = await prisma.subModulSesi.findUnique({
      where: { id: input.sub_modul_id },
      select: { id: true, sesiId: true },
    });
    if (!subModul || subModul.sesiId !== input.sesi_id) {
      throw new AppError(
        400,
        ERROR_CODES.VALIDATION_ERROR,
        'Sub-modul tidak sesuai dengan sesi kuliah yang dipilih'
      );
    }
  }

  const bahan = await prisma.bahanAjar.create({
    data: {
      mataKuliahId: input.mata_kuliah_id,
      sesiId: input.sesi_id ?? null,
      subModulId: input.sub_modul_id ?? null,
      judul: input.judul,
      tipe: input.tipe,
      fileUrl: input.file_url,
      urutan: input.urutan ?? 0,
      isLibraryMaster: input.is_library_master,
      uploadedById: actorUserId,
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'BAHAN_AJAR_CREATED',
    entityType: 'bahan_ajars',
    entityId: bahan.id,
    ipAddress: ip,
  });

  return bahan;
}

async function assertBahanAjarManageAccess(
  bahanId: string,
  actorUserId: string,
  actorRole: UserRole
) {
  const bahan = await prisma.bahanAjar.findUnique({
    where: { id: bahanId },
    include: { sesi: { select: { kelas: { select: { dosen: { select: { userId: true } } } } } } },
  });
  if (!bahan) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Bahan ajar tidak ditemukan');
  }
  if (actorRole === 'dosen') {
    const isUploader = bahan.uploadedById === actorUserId;
    const isClassLecturer = bahan.sesi?.kelas?.dosen?.userId === actorUserId;
    if (!isUploader && !isClassLecturer) {
      throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda tidak berhak mengubah bahan ajar ini');
    }
  }
  return bahan;
}

export async function updateBahanAjar(
  bahanId: string,
  input: UpdateBahanAjarInput,
  actorUserId: string,
  actorRole: UserRole,
  ip?: string
) {
  const existing = await assertBahanAjarManageAccess(bahanId, actorUserId, actorRole);
  const nextTipe = input.tipe ?? existing.tipe;
  const nextUrl = input.file_url ?? existing.fileUrl;
  if (
    nextTipe === 'video' &&
    !nextUrl.startsWith('/api/v1/storage/files/') &&
    !isAllowedVideoEmbedUrl(nextUrl)
  ) {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      'URL video harus berupa file storage internal atau tautan HTTPS YouTube/Vimeo/Google Drive'
    );
  }

  if (input.sesi_id) {
    const targetSesi = await prisma.sesiKuliah.findUnique({
      where: { id: input.sesi_id },
      include: { kelas: { include: { dosen: { select: { userId: true } } } } },
    });
    if (!targetSesi) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Sesi kuliah tujuan tidak ditemukan');
    }
    if (targetSesi.kelas.mataKuliahId !== existing.mataKuliahId) {
      throw new AppError(
        409,
        ERROR_CODES.CONFLICT,
        'Sesi kuliah tujuan bukan bagian dari mata kuliah bahan ajar ini'
      );
    }
    if (actorRole === 'dosen' && targetSesi.kelas.dosen.userId !== actorUserId) {
      throw new AppError(
        403,
        ERROR_CODES.FORBIDDEN,
        'Anda tidak berhak memindahkan bahan ajar ke kelas dosen lain'
      );
    }
  }

  const effectiveSesiId = input.sesi_id !== undefined ? input.sesi_id : existing.sesiId;
  if (input.sub_modul_id) {
    if (!effectiveSesiId) {
      throw new AppError(
        400,
        ERROR_CODES.VALIDATION_ERROR,
        'Sub-modul hanya dapat ditautkan jika sesi kuliah dipilih'
      );
    }
    const subModul = await prisma.subModulSesi.findUnique({
      where: { id: input.sub_modul_id },
      select: { id: true, sesiId: true },
    });
    if (!subModul || subModul.sesiId !== effectiveSesiId) {
      throw new AppError(
        400,
        ERROR_CODES.VALIDATION_ERROR,
        'Sub-modul tidak sesuai dengan sesi kuliah tujuan'
      );
    }
  }

  const updated = await prisma.bahanAjar.update({
    where: { id: bahanId },
    data: {
      ...(input.judul !== undefined ? { judul: input.judul } : {}),
      ...(input.tipe !== undefined ? { tipe: input.tipe } : {}),
      ...(input.file_url !== undefined ? { fileUrl: input.file_url } : {}),
      ...(input.is_library_master !== undefined
        ? { isLibraryMaster: input.is_library_master }
        : {}),
      ...(input.sesi_id !== undefined ? { sesiId: input.sesi_id } : {}),
      ...(input.sub_modul_id !== undefined ? { subModulId: input.sub_modul_id } : {}),
      ...(input.urutan !== undefined ? { urutan: input.urutan } : {}),
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'BAHAN_AJAR_UPDATED',
    entityType: 'bahan_ajars',
    entityId: bahanId,
    ipAddress: ip,
  });

  return updated;
}

export async function deleteBahanAjar(
  bahanId: string,
  actorUserId: string,
  actorRole: UserRole,
  ip?: string
) {
  await assertBahanAjarManageAccess(bahanId, actorUserId, actorRole);
  await prisma.bahanAjar.delete({ where: { id: bahanId } });

  await recordActivityLog({
    userId: actorUserId,
    action: 'BAHAN_AJAR_DELETED',
    entityType: 'bahan_ajars',
    entityId: bahanId,
    ipAddress: ip,
  });

  return { deleted_id: bahanId };
}
