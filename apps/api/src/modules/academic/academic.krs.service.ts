import type { Prisma } from '@prisma/client';
import {
  ERROR_CODES,
  hasAnyRole,
  ROLE_GROUPS,
  type EnrollmentStatus,
  type EnrollKrsInput,
  type UserRole,
} from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';
import {
  assertValidEnrollmentTransition,
  hasExamSlotConflict,
  isScheduleOverlapping,
  MAX_SKS_PER_SEMESTER,
} from './academic.helpers.js';

export async function enrollKrs(
  actorUserId: string,
  actorRole: UserRole,
  input: EnrollKrsInput,
  ip?: string
) {
  let targetMahasiswaId = input.mahasiswa_id;
  let studentProdiId: string | null = null;
  let studentSkemaLayanan: string | null = null;
  let effectiveMaxSks = MAX_SKS_PER_SEMESTER;

  if (actorRole === 'mahasiswa') {
    const mhs = await prisma.mahasiswaProfile.findUnique({
      where: { userId: actorUserId },
      select: {
        id: true,
        statusAkademik: true,
        prodiId: true,
        sksMaksimal: true,
        skemaLayanan: true,
      },
    });
    if (!mhs) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil mahasiswa tidak ditemukan');
    }
    if (mhs.statusAkademik !== 'aktif') {
      throw new AppError(
        403,
        ERROR_CODES.FORBIDDEN,
        `Mahasiswa berstatus '${mhs.statusAkademik}' tidak dapat melakukan KRS`
      );
    }
    targetMahasiswaId = mhs.id;
    studentProdiId = mhs.prodiId;
    studentSkemaLayanan = mhs.skemaLayanan;
    effectiveMaxSks = mhs.sksMaksimal ?? MAX_SKS_PER_SEMESTER;
  } else if (!targetMahasiswaId) {
    throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'mahasiswa_id wajib diisi oleh admin');
  } else {
    const mhsTarget = await prisma.mahasiswaProfile.findUnique({
      where: { id: targetMahasiswaId },
      select: { sksMaksimal: true, skemaLayanan: true },
    });
    if (mhsTarget?.sksMaksimal) {
      effectiveMaxSks = mhsTarget.sksMaksimal;
    }
    studentSkemaLayanan = mhsTarget?.skemaLayanan ?? null;
  }

  const enrollment = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const lockedRows = await tx.$queryRaw<
      Array<{
        id: string;
        kuota: number;
        mata_kuliah_id: string;
        tahun_akademik_id: string;
        is_active: boolean;
        hari: string | null;
        jam_mulai: string | null;
        jam_selesai: string | null;
      }>
    >`SELECT id, kuota, mata_kuliah_id, tahun_akademik_id, is_active, hari, jam_mulai, jam_selesai FROM kelas_kuliahs WHERE id = ${input.kelas_id}::uuid FOR UPDATE`;

    const kelas = lockedRows[0];
    if (!kelas || !kelas.is_active) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Kelas kuliah tidak ditemukan atau non-aktif');
    }

    const mk = await tx.mataKuliah.findUnique({
      where: { id: kelas.mata_kuliah_id },
      select: { prodiId: true, sks: true, kodeMk: true, namaMk: true, kodeWaktuUjian: true },
    });
    if (!mk) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Mata kuliah kelas ini tidak ditemukan');
    }

    if (actorRole === 'mahasiswa' && studentProdiId && mk.prodiId !== studentProdiId) {
      throw new AppError(
        403,
        ERROR_CODES.FORBIDDEN,
        'Kelas ini bukan bagian dari Program Studi Anda'
      );
    }

    if (!hasAnyRole(actorRole, ROLE_GROUPS.ACADEMIC_ADMIN)) {
      const ta = await tx.tahunAkademik.findUnique({
        where: { id: kelas.tahun_akademik_id },
      });
      const now = new Date();
      if (!ta || !ta.isActive || now < ta.krsStartAt || now > ta.krsEndAt) {
        throw new AppError(409, ERROR_CODES.KRS_CLOSED, 'Periode pengisian KRS sedang tutup');
      }
    }

    const activeCount = await tx.enrollment.count({
      where: {
        kelasId: kelas.id,
        status: { in: ['draft', 'approved'] },
      },
    });
    if (activeCount >= kelas.kuota) {
      throw new AppError(409, ERROR_CODES.CLASS_QUOTA_FULL, 'Kuota kelas sudah penuh');
    }

    const semesterEnrollments = await tx.enrollment.findMany({
      where: {
        mahasiswaId: targetMahasiswaId,
        status: { in: ['draft', 'approved'] },
        kelas: { tahunAkademikId: kelas.tahun_akademik_id },
      },
      select: {
        id: true,
        kelas: {
          select: {
            id: true,
            mataKuliahId: true,
            hari: true,
            jamMulai: true,
            jamSelesai: true,
            mataKuliah: {
              select: { sks: true, kodeMk: true, namaMk: true, kodeWaktuUjian: true },
            },
          },
        },
      },
    });

    if (semesterEnrollments.some((e) => e.kelas.mataKuliahId === kelas.mata_kuliah_id)) {
      throw new AppError(
        409,
        ERROR_CODES.CONFLICT,
        'Mahasiswa sudah terdaftar pada mata kuliah ini di semester yang sama'
      );
    }

    const currentSemesterSks = semesterEnrollments.reduce(
      (sum, e) => sum + (e.kelas.mataKuliah.sks ?? 0),
      0
    );
    if (currentSemesterSks + mk.sks > effectiveMaxSks) {
      throw new AppError(
        409,
        ERROR_CODES.CONFLICT,
        `Batas maksimal ${effectiveMaxSks} SKS per semester terlampaui (saat ini ${currentSemesterSks} SKS, menambah ${mk.sks} SKS)`
      );
    }

    if (actorRole === 'mahasiswa') {
      const clashed = semesterEnrollments.find((e) =>
        isScheduleOverlapping(
          { hari: kelas.hari, jamMulai: kelas.jam_mulai, jamSelesai: kelas.jam_selesai },
          { hari: e.kelas.hari, jamMulai: e.kelas.jamMulai, jamSelesai: e.kelas.jamSelesai }
        )
      );
      if (clashed) {
        throw new AppError(
          409,
          ERROR_CODES.CONFLICT,
          `Jadwal kuliah bentrok dengan ${clashed.kelas.mataKuliah.kodeMk} (${clashed.kelas.hari} ${clashed.kelas.jamMulai}-${clashed.kelas.jamSelesai})`
        );
      }

      const slotClashed = semesterEnrollments.find((e) =>
        hasExamSlotConflict(mk.kodeWaktuUjian, e.kelas.mataKuliah.kodeWaktuUjian)
      );
      if (slotClashed) {
        throw new AppError(
          409,
          ERROR_CODES.CONFLICT,
          `Kode waktu ujian (${mk.kodeWaktuUjian}) bentrok dengan ${slotClashed.kelas.mataKuliah.kodeMk} (${slotClashed.kelas.mataKuliah.namaMk})`
        );
      }
    }

    const priorFail = await tx.enrollment.findFirst({
      where: {
        mahasiswaId: targetMahasiswaId!,
        kelas: { mataKuliahId: kelas.mata_kuliah_id },
        nilaiAkhir: { is: { isFinalized: true, isLulus: false } },
      },
      select: { id: true },
    });
    const resolvedJenis = priorFail
      ? 'ULANG'
      : studentSkemaLayanan?.startsWith('SIPAS')
        ? 'PAKET'
        : input.jenis_pengambilan === 'PAKET'
          ? 'REGULER'
          : (input.jenis_pengambilan ?? 'REGULER');

    const isAutoApproved = hasAnyRole(actorRole, ROLE_GROUPS.ACADEMIC_ADMIN);

    return tx.enrollment.upsert({
      where: {
        mahasiswaId_kelasId: {
          mahasiswaId: targetMahasiswaId!,
          kelasId: kelas.id,
        },
      },
      update: {
        status: isAutoApproved ? 'approved' : 'draft',
        jenisPengambilan: resolvedJenis,
        approvedAt: isAutoApproved ? new Date() : null,
        droppedAt: null,
      },
      create: {
        mahasiswaId: targetMahasiswaId!,
        kelasId: kelas.id,
        status: isAutoApproved ? 'approved' : 'draft',
        jenisPengambilan: resolvedJenis,
        approvedAt: isAutoApproved ? new Date() : null,
      },
    });
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'KRS_ENROLLED',
    entityType: 'enrollments',
    entityId: enrollment.id,
    metadata: { status: enrollment.status },
    ipAddress: ip,
  });

  return enrollment;
}

export async function updateEnrollmentStatus(
  enrollmentId: string,
  newStatus: EnrollmentStatus,
  actorUserId: string,
  actorRole: UserRole,
  ip?: string
) {
  const existing = await prisma.enrollment.findUnique({
    where: { id: enrollmentId },
    include: {
      mahasiswa: { select: { userId: true, skemaLayanan: true, dosenPa: { select: { userId: true } } } },
      kelas: { select: { tahunAkademikId: true, dosen: { select: { userId: true } } } },
    },
  });
  if (!existing) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Data enrollment tidak ditemukan');
  }

  if (actorRole === 'mahasiswa') {
    if (existing.mahasiswa.userId !== actorUserId) {
      throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda tidak berhak mengubah KRS mahasiswa lain');
    }
    if (
      existing.jenisPengambilan === 'PAKET' &&
      existing.mahasiswa.skemaLayanan !== 'REGULER_NON_PAKET' &&
      newStatus === 'dropped'
    ) {
      throw new AppError(
        403,
        ERROR_CODES.FORBIDDEN,
        'Mata kuliah Paket SIPAS tidak dapat dibatalkan secara parsial oleh mahasiswa'
      );
    }
    if (existing.status !== 'draft' || newStatus !== 'dropped') {
      throw new AppError(
        403,
        ERROR_CODES.FORBIDDEN,
        'Mahasiswa hanya dapat membatalkan KRS yang masih berstatus draft'
      );
    }
  } else if (actorRole === 'dosen') {
    const isPa = existing.mahasiswa.dosenPa?.userId === actorUserId;
    if (!isPa) {
      throw new AppError(
        403,
        ERROR_CODES.FORBIDDEN,
        'Hanya Dosen PA mahasiswa yang bersangkutan yang dapat menyetujui atau membatalkan KRS'
      );
    }
  }

  assertValidEnrollmentTransition(existing.status as EnrollmentStatus, newStatus);

  if (newStatus === 'approved') {
    const overdueTuition = await prisma.transaction.findFirst({
      where: {
        userId: existing.mahasiswa.userId,
        itemType: 'TUITION',
        status: 'pending',
        dueDate: { lt: new Date() },
        OR: [{ tahunAkademikId: existing.kelas.tahunAkademikId }, { tahunAkademikId: null }],
      },
      select: { id: true, orderId: true, billingTitle: true },
    });
    if (overdueTuition) {
      throw new AppError(
        409,
        ERROR_CODES.TUITION_UNPAID,
        `KRS tidak dapat disetujui sebelum tagihan SPP "${overdueTuition.billingTitle || overdueTuition.orderId}" yang telah jatuh tempo dilunasi.`
      );
    }
  }

  const updated = await prisma.enrollment.update({
    where: { id: enrollmentId },
    data: {
      status: newStatus,
      ...(newStatus === 'approved' ? { approvedAt: new Date() } : {}),
      ...(newStatus === 'dropped' ? { droppedAt: new Date() } : {}),
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'KRS_STATUS_UPDATED',
    entityType: 'enrollments',
    entityId: updated.id,
    metadata: { from: existing.status, to: newStatus },
    ipAddress: ip,
  });

  return updated;
}

export async function activateTutonForEnrollment(
  enrollmentId: string,
  actorUserId: string,
  ip?: string
) {
  const existing = await prisma.enrollment.findUnique({
    where: { id: enrollmentId },
    include: {
      mahasiswa: { select: { userId: true } },
    },
  });
  if (!existing) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Data enrollment KRS tidak ditemukan');
  }
  if (existing.mahasiswa.userId !== actorUserId) {
    throw new AppError(
      403,
      ERROR_CODES.FORBIDDEN,
      'Anda tidak berhak mengaktivasi Tuton untuk enrollment mahasiswa lain'
    );
  }
  if (existing.status !== 'approved') {
    throw new AppError(
      409,
      ERROR_CODES.INVALID_STATE_TRANSITION,
      'Aktivasi Tuton hanya dapat dilakukan untuk KRS berstatus approved'
    );
  }

  const updated = await prisma.enrollment.update({
    where: { id: enrollmentId },
    data: {
      ikutTuton: true,
      tutonActivatedAt: existing.tutonActivatedAt ?? new Date(),
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'STUDENT_TUTON_ACTIVATED',
    entityType: 'enrollments',
    entityId: updated.id,
    metadata: { kelasId: updated.kelasId, tutonActivatedAt: updated.tutonActivatedAt },
    ipAddress: ip,
  });

  return updated;
}


export { getMyKrs, listEnrollmentsByKelas } from './academic.krs-query.service.js';

