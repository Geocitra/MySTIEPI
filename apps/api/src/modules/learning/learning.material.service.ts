import { ERROR_CODES, type CreateBahanAjarInput, type UserRole } from '@mystiepi/shared';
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

  const bahan = await prisma.bahanAjar.create({
    data: {
      mataKuliahId: input.mata_kuliah_id,
      sesiId: input.sesi_id ?? null,
      judul: input.judul,
      tipe: input.tipe,
      fileUrl: input.file_url,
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
