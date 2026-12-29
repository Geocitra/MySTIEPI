import path from 'node:path';
import { ERROR_CODES, hasAnyRole, ROLE_GROUPS, type UserRole } from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { canAccessDiscussion } from '../communication/communication.service.js';
import type { StorageCategory } from './storage.service.js';

async function isUploaderOfFile(
  category: StorageCategory,
  filename: string,
  userId: string
): Promise<boolean> {
  const uploadLog = await prisma.activityLog.findFirst({
    where: {
      action: 'STORAGE_FILE_UPLOADED',
      entityType: 'storage',
      entityId: `${category}/${filename}`,
    },
    orderBy: { createdAt: 'desc' },
    select: { userId: true },
  });
  return uploadLog?.userId === userId;
}

const BMP_PUBLIC_DOC_ROLES: readonly UserRole[] = [
  ...ROLE_GROUPS.LIBRARY_PRIVILEGED,
  'admin_academy',
];

export async function assertPublicDocsDownloadAccess(
  rawFilename: string,
  user?: { id: string; role: UserRole }
): Promise<void> {
  const safeFilename = path.basename(rawFilename);
  if (!safeFilename || safeFilename !== rawFilename || rawFilename.includes('..')) {
    throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Nama file tidak valid');
  }
  const fileUrl = `/api/v1/storage/files/public-docs/${safeFilename}`;
  const doc = await prisma.publicDocument.findFirst({
    where: { fileUrl },
    select: {
      kodeBahanAjar: true,
      mataKuliahs: {
        select: {
          mataKuliahId: true,
          mataKuliah: { select: { prodiId: true } },
        },
      },
    },
  });
  const isProtectedBmp = Boolean(doc && (doc.kodeBahanAjar || doc.mataKuliahs.length > 0));
  if (!isProtectedBmp) {
    return;
  }
  if (!user) {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Login diperlukan untuk mengakses bahan ajar BMP');
  }
  if (!BMP_PUBLIC_DOC_ROLES.includes(user.role)) {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Koleksi BMP khusus untuk sivitas dan mahasiswa STIEPI');
  }
  if (user.role === 'mahasiswa' && doc && doc.mataKuliahs.length > 0) {
    const profile = await prisma.mahasiswaProfile.findUnique({
      where: { userId: user.id },
      select: { id: true, prodiId: true },
    });
    const allowedProdi = Boolean(
      profile?.prodiId && doc.mataKuliahs.some((m) => m.mataKuliah.prodiId === profile.prodiId)
    );
    if (!allowedProdi && profile) {
      const enrolled = await prisma.enrollment.findFirst({
        where: {
          mahasiswaId: profile.id,
          status: 'approved',
          ikutTuton: true,
          kelas: { mataKuliahId: { in: doc.mataKuliahs.map((m) => m.mataKuliahId) } },
        },
        select: { id: true },
      });
      if (!enrolled) {
        throw new AppError(
          403,
          ERROR_CODES.FORBIDDEN,
          'Bahan ajar BMP ini khusus untuk mahasiswa Program Studi terkait'
        );
      }
    }
  }
}

export async function assertStorageDownloadAccess(
  category: StorageCategory,
  rawFilename: string,
  userId: string,
  userRole: UserRole
): Promise<void> {
  const safeFilename = path.basename(rawFilename);
  if (!safeFilename || safeFilename !== rawFilename || rawFilename.includes('..')) {
    throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Nama file tidak valid');
  }

  if (hasAnyRole(userRole, ROLE_GROUPS.ACADEMIC_AND_STUDENT_ADMIN)) {
    return;
  }

  const fileUrl = `/api/v1/storage/files/${category}/${safeFilename}`;

  if (category === 'tugas') {
    const [submission, tugas] = await Promise.all([
      prisma.tugasSubmission.findFirst({
        where: { fileUrl },
        select: {
          mahasiswa: { select: { userId: true } },
          tugas: { select: { kelas: { select: { dosen: { select: { userId: true } } } } } },
        },
      }),
      prisma.tugas.findFirst({
        where: { lampiranUrl: fileUrl },
        select: {
          kelasId: true,
          kelas: { select: { dosen: { select: { userId: true } } } },
        },
      }),
    ]);

    if (submission) {
      const isOwner = submission.mahasiswa.userId === userId;
      const isClassLecturer = userRole === 'dosen' && submission.tugas.kelas.dosen.userId === userId;
      if (!isOwner && !isClassLecturer) {
        throw new AppError(
          403,
          ERROR_CODES.FORBIDDEN,
          'Anda tidak memiliki hak mengunduh berkas submission tugas mahasiswa lain'
        );
      }
      return;
    }

    if (tugas) {
      if (userRole === 'dosen' && tugas.kelas.dosen.userId === userId) return;
      if (userRole === 'mahasiswa') {
        const enrolled = await prisma.enrollment.findFirst({
          where: {
            kelasId: tugas.kelasId,
            status: 'approved',
            ikutTuton: true,
            mahasiswa: { userId },
          },
          select: { id: true },
        });
        if (enrolled) return;
      }
      throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda tidak terdaftar pada kelas tugas ini');
    }

    if (await isUploaderOfFile(category, safeFilename, userId)) {
      return;
    }
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Akses berkas tugas ditolak');
  }

  if (category === 'presensi') {
    if (hasAnyRole(userRole, ROLE_GROUPS.ACADEMIC_ADMIN)) {
      return;
    }
    const pres = await prisma.presensi.findFirst({
      where: { selfieUrl: fileUrl },
      select: {
        mahasiswa: { select: { userId: true } },
        sesi: { select: { kelas: { select: { dosen: { select: { userId: true } } } } } },
      },
    });
    if (pres) {
      const isOwner = pres.mahasiswa.userId === userId;
      const isClassLecturer = userRole === 'dosen' && pres.sesi.kelas.dosen.userId === userId;
      if (!isOwner && !isClassLecturer) {
        throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Akses foto presensi ditolak');
      }
      return;
    }
    if (await isUploaderOfFile(category, safeFilename, userId)) {
      return;
    }
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Akses foto presensi ditolak');
  }

  if (category === 'dispensasi') {
    const disp = await prisma.izinDispensasi.findFirst({
      where: { buktiUrl: fileUrl },
      select: {
        mahasiswa: { select: { userId: true } },
        kelas: { select: { dosen: { select: { userId: true } } } },
      },
    });
    if (disp) {
      const isOwner = disp.mahasiswa.userId === userId;
      const isClassLecturer = userRole === 'dosen' && disp.kelas.dosen.userId === userId;
      if (!isOwner && !isClassLecturer) {
        throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Akses bukti dispensasi ditolak');
      }
      return;
    }
    if (await isUploaderOfFile(category, safeFilename, userId)) {
      return;
    }
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Akses bukti dispensasi ditolak');
  }

  if (category === 'chat') {
    const msg = await prisma.chatMessage.findFirst({
      where: { attachmentUrl: fileUrl },
      select: { discussionId: true },
    });
    if (msg) {
      const allowed = await canAccessDiscussion(msg.discussionId, userId, userRole);
      if (!allowed) {
        throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda tidak berhak mengakses lampiran diskusi ini');
      }
      return;
    }
    if (await isUploaderOfFile(category, safeFilename, userId)) {
      return;
    }
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Akses lampiran chat ditolak');
  }

  if (category === 'certificates') {
    if (userRole === 'admin_academy') {
      return;
    }
    const cert = await prisma.certificate.findFirst({
      where: { pdfUrl: fileUrl },
      select: { userId: true, skemaId: true },
    });
    if (cert) {
      if (cert.userId === userId) {
        return;
      }
      if (userRole === 'instruktur_asesor') {
        const assigned = await prisma.skemaAssessor.findFirst({
          where: { skemaId: cert.skemaId, userId },
          select: { id: true },
        });
        if (assigned) return;
      }
      throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda tidak berhak mengunduh sertifikat milik pengguna lain');
    }
    if (await isUploaderOfFile(category, safeFilename, userId)) {
      return;
    }
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Akses berkas sertifikat ditolak');
  }

  if (category === 'mahasiswa-docs') {
    const mhsDoc = await prisma.mahasiswaDocument.findFirst({
      where: { fileUrl },
      select: { mahasiswa: { select: { userId: true } } },
    });
    if (mhsDoc) {
      if (mhsDoc.mahasiswa.userId !== userId) {
        throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda tidak berhak mengunduh berkas mahasiswa lain');
      }
      return;
    }
    if (await isUploaderOfFile(category, safeFilename, userId)) {
      return;
    }
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Akses berkas dokumen mahasiswa ditolak');
  }

  if (category === 'bahan-ajar') {
    const bahan = await prisma.bahanAjar.findFirst({
      where: { fileUrl },
      select: {
        isLibraryMaster: true,
        mataKuliahId: true,
        uploadedById: true,
        sesi: {
          select: {
            id: true,
            pertemuanKe: true,
            deliveryMode: true,
            kelasId: true,
            kelas: { select: { dosen: { select: { userId: true } } } },
          },
        },
      },
    });

    if (!bahan) {
      if (await isUploaderOfFile(category, safeFilename, userId)) {
        return;
      }
      throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Akses berkas bahan ajar ditolak');
    }

    if (bahan.isLibraryMaster) {
      if (!BMP_PUBLIC_DOC_ROLES.includes(userRole)) {
        throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Materi RBV khusus untuk mahasiswa dan sivitas kampus');
      }
      if (userRole === 'mahasiswa') {
        const [profile, mk] = await Promise.all([
          prisma.mahasiswaProfile.findUnique({
            where: { userId },
            select: { id: true, prodiId: true },
          }),
          prisma.mataKuliah.findUnique({
            where: { id: bahan.mataKuliahId },
            select: { prodiId: true },
          }),
        ]);
        const sameProdi = Boolean(profile?.prodiId && mk?.prodiId === profile.prodiId);
        if (!sameProdi) {
          const enrolled = profile
            ? await prisma.enrollment.findFirst({
                where: {
                  mahasiswaId: profile.id,
                  status: 'approved',
                  ikutTuton: true,
                  kelas: { mataKuliahId: bahan.mataKuliahId },
                },
                select: { id: true },
              })
            : null;
          if (!enrolled) {
            throw new AppError(
              403,
              ERROR_CODES.FORBIDDEN,
              'Materi RBV ini khusus untuk mahasiswa Program Studi terkait'
            );
          }
        }
      }
      return;
    }

    if (userRole === 'admin_academy') {
      if (bahan.uploadedById === userId) return;
      throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda tidak memiliki hak mengunduh materi kelas ini');
    }

    if (userRole === 'dosen') {
      const isOwner =
        bahan.uploadedById === userId || bahan.sesi?.kelas.dosen.userId === userId;
      if (!isOwner) {
        throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda bukan pengampu materi kelas ini');
      }
      return;
    }

    if (userRole === 'mahasiswa') {
      const enrolled = await prisma.enrollment.findFirst({
        where: {
          status: 'approved',
          ikutTuton: true,
          mahasiswa: { userId },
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
      });
      if (!enrolled) {
        throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Materi ini khusus peserta kelas aktif');
      }
      const policy = await prisma.academicPolicy.findFirst({
        where: { isDefault: true },
        select: { requireTutonActivation: true, enforceSessionAttendanceGate: true },
      });
      if (
        policy?.requireTutonActivation &&
        bahan.sesi?.deliveryMode === 'ONLINE_ASYNC' &&
        !enrolled.tutonActivatedAt
      ) {
        throw new AppError(
          403,
          ERROR_CODES.TUTON_ACTIVATION_REQUIRED,
          'Aktivasi Tuton diperlukan sebelum mengunduh materi kelas ini'
        );
      }
      if (
        policy?.enforceSessionAttendanceGate &&
        bahan.sesi &&
        bahan.sesi.pertemuanKe >= 1
      ) {
        if (!enrolled.tataTertibAcceptedAt) {
          throw new AppError(
            403,
            ERROR_CODES.PREREQUISITE_NOT_MET,
            'Setujui Tata Tertib pada Sesi Pendahuluan sebelum mengunduh materi'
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
            'Catat kehadiran sesi ini sebelum mengunduh materi'
          );
        }
      }
    }
  }
}
