import { ERROR_CODES, type UserRole } from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { getStudentCourseHistoryMap } from './academic.helpers.js';

export async function getMyKrs(actorUserId: string) {
  const mhs = await prisma.mahasiswaProfile.findUnique({
    where: { userId: actorUserId },
    select: { id: true },
  });
  if (!mhs) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil mahasiswa tidak ditemukan');
  }

  const [enrollments, historyMap] = await Promise.all([
    prisma.enrollment.findMany({
      where: { mahasiswaId: mhs.id, status: { in: ['draft', 'approved'] } },
      include: {
        kelas: {
          include: {
            mataKuliah: {
              select: {
                id: true,
                kodeMk: true,
                namaMk: true,
                sks: true,
                semesterPaket: true,
                kodeWaktuUjian: true,
              },
            },
            tahunAkademik: { select: { kode: true, nama: true, isActive: true } },
            dosen: { select: { nidn: true, user: { select: { namaLengkap: true } } } },
          },
        },
        registrationTx: {
          select: { id: true, orderId: true, status: true, amount: true, paidAt: true },
        },
      },
      orderBy: { enrolledAt: 'desc' },
    }),
    getStudentCourseHistoryMap(mhs.id),
  ]);

  return enrollments.map((enrollment) => ({
    ...enrollment,
    riwayat_nilai_mk: historyMap.get(enrollment.kelas.mataKuliahId) ?? {
      status: 'BELUM_DITEMPUH' as const,
      nilai_huruf: null,
    },
  }));
}

export async function listEnrollmentsByKelas(
  kelasId: string,
  actorUserId: string,
  actorRole: UserRole
) {
  if (actorRole === 'dosen') {
    const kelas = await prisma.kelasKuliah.findFirst({
      where: { id: kelasId, dosen: { userId: actorUserId } },
      select: { id: true },
    });
    if (!kelas) {
      throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda bukan dosen pengampu kelas ini');
    }
  }

  return prisma.enrollment.findMany({
    where: { kelasId },
    include: {
      mahasiswa: {
        select: { id: true, nim: true, angkatan: true, user: { select: { namaLengkap: true, email: true } } },
      },
      nilaiAkhir: {
        select: {
          id: true,
          skorPresensi: true,
          skorDiskusi: true,
          skorTugas: true,
          skorTuton: true,
          skorUts: true,
          skorUas: true,
          skorTotal: true,
          nilaiHuruf: true,
          isFinalized: true,
        },
      },
    },
    orderBy: { enrolledAt: 'asc' },
  });
}
