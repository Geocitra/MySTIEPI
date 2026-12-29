import type { Prisma } from '@prisma/client';
import {
  ERROR_CODES,
  type CreateKelasKuliahInput,
  type UpdateAcademicPolicyInput,
  type UpdateKelasKuliahInput,
  type UserRole,
} from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';
import { getStudentCourseHistoryMap } from './academic.helpers.js';

export async function getDefaultAcademicPolicy() {
  const policy = await prisma.academicPolicy.findFirst({ where: { isDefault: true } });
  if (!policy) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Kebijakan akademik default tidak ditemukan');
  }
  return policy;
}

export async function updateDefaultAcademicPolicy(
  input: UpdateAcademicPolicyInput,
  actorUserId: string,
  ip?: string
) {
  const existing = await getDefaultAcademicPolicy();
  const updated = await prisma.academicPolicy.update({
    where: { id: existing.id },
    data: {
      ...(input.nama !== undefined ? { nama: input.nama } : {}),
      ...(input.min_attendance_percent !== undefined
        ? { minAttendancePercent: input.min_attendance_percent }
        : {}),
      ...(input.attendance_enforcement !== undefined
        ? { attendanceEnforcement: input.attendance_enforcement }
        : {}),
      ...(input.attendance_open_before_min !== undefined
        ? { attendanceOpenBeforeMin: input.attendance_open_before_min }
        : {}),
      ...(input.attendance_tolerance_min !== undefined
        ? { attendanceToleranceMin: input.attendance_tolerance_min }
        : {}),
      ...(input.late_submission_mode !== undefined
        ? { lateSubmissionMode: input.late_submission_mode }
        : {}),
      ...(input.late_penalty_per_day !== undefined
        ? { latePenaltyPerDay: input.late_penalty_per_day }
        : {}),
      ...(input.exam_grace_period_sec !== undefined
        ? { examGracePeriodSec: input.exam_grace_period_sec }
        : {}),
      ...(input.require_tuton_activation !== undefined
        ? { requireTutonActivation: input.require_tuton_activation }
        : {}),
      ...(input.enforce_session_attendance_gate !== undefined
        ? { enforceSessionAttendanceGate: input.enforce_session_attendance_gate }
        : {}),
      ...(input.require_attendance_selfie !== undefined
        ? { requireAttendanceSelfie: input.require_attendance_selfie }
        : {}),
      ...(input.require_attendance_location !== undefined
        ? { requireAttendanceLocation: input.require_attendance_location }
        : {}),
      ...(input.campus_latitude !== undefined
        ? { campusLatitude: input.campus_latitude }
        : {}),
      ...(input.campus_longitude !== undefined
        ? { campusLongitude: input.campus_longitude }
        : {}),
      ...(input.campus_radius_m !== undefined
        ? { campusRadiusM: input.campus_radius_m }
        : {}),
      ...(input.enforce_session_attendance_gate !== undefined
        ? { enforceSessionAttendanceGate: input.enforce_session_attendance_gate }
        : {}),
      ...(input.late_to_alpha_ratio !== undefined
        ? { lateToAlphaRatio: input.late_to_alpha_ratio }
        : {}),
    },
  });
  await recordActivityLog({
    userId: actorUserId,
    action: 'ACADEMIC_POLICY_UPDATED',
    entityType: 'academic_policies',
    entityId: updated.id,
    metadata: input,
    ipAddress: ip,
  });
  return updated;
}

export async function listKelasKuliahs(options?: {
  tahunAkademikId?: string;
  prodiId?: string;
  includeInactive?: boolean;
  actorUserId?: string;
  actorRole?: UserRole;
}) {
  let effectiveProdiId = options?.prodiId;
  let onlyActive = !options?.includeInactive;
  let studentIdForHistory: string | null = null;
  let dosenUserIdFilter: string | undefined;

  if (options?.actorRole === 'mahasiswa' && options.actorUserId) {
    const mhs = await prisma.mahasiswaProfile.findUnique({
      where: { userId: options.actorUserId },
      select: { id: true, prodiId: true },
    });
    if (mhs?.prodiId) {
      effectiveProdiId = mhs.prodiId;
    }
    studentIdForHistory = mhs?.id ?? null;
    onlyActive = true;
  } else if (options?.actorRole === 'dosen' && options.actorUserId) {
    dosenUserIdFilter = options.actorUserId;
  }

  const kelasList = await prisma.kelasKuliah.findMany({
    where: {
      ...(options?.tahunAkademikId ? { tahunAkademikId: options.tahunAkademikId } : {}),
      ...(onlyActive ? { isActive: true } : {}),
      ...(effectiveProdiId ? { mataKuliah: { prodiId: effectiveProdiId } } : {}),
      ...(dosenUserIdFilter ? { dosen: { userId: dosenUserIdFilter } } : {}),
    },
    include: {
      mataKuliah: {
        select: {
          id: true,
          kodeMk: true,
          namaMk: true,
          sks: true,
          semesterPaket: true,
          kodeWaktuUjian: true,
          prodi: { select: { id: true, kodeProdi: true, namaProdi: true, jenjang: true } },
        },
      },
      tahunAkademik: { select: { id: true, kode: true, nama: true } },
      dosen: {
        select: {
          id: true,
          nidn: true,
          user: { select: { namaLengkap: true } },
        },
      },
      _count: {
        select: { enrollments: { where: { status: { in: ['draft', 'approved'] } } } },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  if (!studentIdForHistory) {
    return kelasList;
  }

  const historyMap = await getStudentCourseHistoryMap(studentIdForHistory);
  return kelasList.map((kelas) => ({
    ...kelas,
    riwayat_nilai_mk: historyMap.get(kelas.mataKuliah.id) ?? {
      status: 'BELUM_DITEMPUH' as const,
      nilai_huruf: null,
    },
  }));
}

function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((n) => Number(n));
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
}

async function assertNoKelasScheduleConflict(params: {
  excludeKelasId?: string;
  tahunAkademikId: string;
  dosenId: string;
  hari?: string | null;
  jamMulai?: string | null;
  jamSelesai?: string | null;
  lokasi?: string | null;
}) {
  const { excludeKelasId, tahunAkademikId, dosenId, hari, jamMulai, jamSelesai, lokasi } = params;
  if (!hari || !jamMulai || !jamSelesai) return;

  const startMin = timeToMinutes(jamMulai);
  const endMin = timeToMinutes(jamSelesai);
  if (endMin <= startMin) return;

  const normalizedRoom = lokasi?.trim().toLowerCase() ?? '';
  const checkRoom =
    Boolean(normalizedRoom) &&
    !['online', 'daring', 'tuton', 'elearning'].includes(normalizedRoom);

  const candidates = await prisma.kelasKuliah.findMany({
    where: {
      tahunAkademikId,
      isActive: true,
      hari,
      ...(excludeKelasId ? { id: { not: excludeKelasId } } : {}),
      jamMulai: { not: null },
      jamSelesai: { not: null },
      OR: [
        { dosenId },
        ...(checkRoom && lokasi ? [{ lokasi: { equals: lokasi.trim(), mode: 'insensitive' as const } }] : []),
      ],
    },
    select: {
      id: true,
      namaKelas: true,
      dosenId: true,
      lokasi: true,
      jamMulai: true,
      jamSelesai: true,
      mataKuliah: { select: { kodeMk: true, namaMk: true } },
    },
  });

  for (const c of candidates) {
    if (!c.jamMulai || !c.jamSelesai) continue;
    const cStart = timeToMinutes(c.jamMulai);
    const cEnd = timeToMinutes(c.jamSelesai);
    if (startMin < cEnd && endMin > cStart) {
      const reason =
        c.dosenId === dosenId
          ? `Dosen sudah terjadwal mengajar ${c.mataKuliah.kodeMk} (${c.namaKelas})`
          : `Ruang ${c.lokasi ?? lokasi} sudah digunakan oleh ${c.mataKuliah.kodeMk} (${c.namaKelas})`;
      throw new AppError(
        409,
        ERROR_CODES.CONFLICT,
        `Bentrok jadwal hari ${hari} (${c.jamMulai}-${c.jamSelesai}): ${reason}`
      );
    }
  }
}

export async function createKelasKuliah(
  input: CreateKelasKuliahInput,
  actorUserId: string,
  ip?: string
) {
  const mode = input.grading_mode ?? 'CAMPUS_HYBRID';
  if (mode === 'CAMPUS_HYBRID') {
    const totalBobot =
      input.bobot_presensi + input.bobot_tugas + input.bobot_uts + input.bobot_uas;
    if (totalBobot !== 100) {
      throw new AppError(
        400,
        ERROR_CODES.VALIDATION_ERROR,
        'Total bobot penilaian harus tepat 100%'
      );
    }
  }

  const [mk, ta, dosen] = await Promise.all([
    prisma.mataKuliah.findUnique({
      where: { id: input.mata_kuliah_id },
      select: { id: true, kodeMk: true, isActive: true, prodi: { select: { isActive: true } } },
    }),
    prisma.tahunAkademik.findUnique({
      where: { id: input.tahun_akademik_id },
      select: { id: true, isActive: true },
    }),
    prisma.dosenProfile.findUnique({
      where: { id: input.dosen_id },
      select: { id: true, user: { select: { isActive: true } } },
    }),
  ]);

  if (!mk) throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Mata kuliah tidak ditemukan');
  if (!mk.isActive || !mk.prodi.isActive) {
    throw new AppError(409, ERROR_CODES.CONFLICT, 'Mata kuliah atau Program Studi berstatus non-aktif');
  }
  if (!ta) throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Tahun akademik tidak ditemukan');
  if (!dosen) throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Dosen tidak ditemukan');
  if (!dosen.user.isActive) {
    throw new AppError(409, ERROR_CODES.CONFLICT, 'Akun dosen pengampu berstatus non-aktif');
  }

  await assertNoKelasScheduleConflict({
    tahunAkademikId: input.tahun_akademik_id,
    dosenId: input.dosen_id,
    hari: input.hari,
    jamMulai: input.jam_mulai,
    jamSelesai: input.jam_selesai,
    lokasi: input.lokasi,
  });

  const kelas = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const createdKelas = await tx.kelasKuliah.create({
      data: {
        mataKuliahId: input.mata_kuliah_id,
        tahunAkademikId: input.tahun_akademik_id,
        dosenId: input.dosen_id,
        namaKelas: input.nama_kelas,
        kuota: input.kuota,
        bobotPresensi: input.bobot_presensi,
        bobotTugas: input.bobot_tugas,
        bobotUts: input.bobot_uts,
        bobotUas: input.bobot_uas,
        gradingMode: mode,
        bobotDiskusi: input.bobot_diskusi ?? (mode === 'UT_TUTON' ? 30 : 0),
        tutonContributionPercent: input.tuton_contribution_percent ?? 30,
        minUasForTuton: input.min_uas_for_tuton ?? 30,
        ...(input.metode_pembelajaran !== undefined
          ? { metodePembelajaran: input.metode_pembelajaran }
          : {}),
        ...(input.hari !== undefined ? { hari: input.hari } : {}),
        ...(input.jam_mulai !== undefined ? { jamMulai: input.jam_mulai } : {}),
        ...(input.jam_selesai !== undefined ? { jamSelesai: input.jam_selesai } : {}),
        ...(input.lokasi !== undefined ? { lokasi: input.lokasi } : {}),
        ...(input.tanggal_mulai !== undefined
          ? { tanggalMulai: input.tanggal_mulai ? new Date(input.tanggal_mulai) : null }
          : {}),
      },
    });

    await tx.discussion.create({
      data: {
        kelasId: createdKelas.id,
        nama: `Grup Kelas ${mk.kodeMk} (${input.nama_kelas})`,
        tipe: 'grup_kelas',
      },
    });

    return createdKelas;
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'KELAS_KULIAH_CREATED',
    entityType: 'kelas_kuliahs',
    entityId: kelas.id,
    ipAddress: ip,
  });

  return kelas;
}

export async function updateKelasKuliah(
  kelasId: string,
  input: UpdateKelasKuliahInput,
  actorUserId: string,
  ip?: string
) {
  const existing = await prisma.kelasKuliah.findUnique({
    where: { id: kelasId },
    include: {
      _count: { select: { enrollments: { where: { status: { in: ['draft', 'approved'] } } } } },
    },
  });
  if (!existing) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Kelas kuliah tidak ditemukan');
  }

  const nextMode = input.grading_mode ?? existing.gradingMode;
  const nextPresensi = input.bobot_presensi ?? existing.bobotPresensi;
  const nextTugas = input.bobot_tugas ?? existing.bobotTugas;
  const nextUts = input.bobot_uts ?? existing.bobotUts;
  const nextUas = input.bobot_uas ?? existing.bobotUas;
  if (nextMode === 'CAMPUS_HYBRID' && nextPresensi + nextTugas + nextUts + nextUas !== 100) {
    throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Total bobot penilaian harus tepat 100%');
  }

  if (input.kuota !== undefined && input.kuota < existing._count.enrollments) {
    throw new AppError(
      409,
      ERROR_CODES.CONFLICT,
      `Kuota tidak boleh lebih kecil dari jumlah peserta aktif (${existing._count.enrollments})`
    );
  }

  if (input.dosen_id) {
    const dosen = await prisma.dosenProfile.findUnique({
      where: { id: input.dosen_id },
      select: { id: true },
    });
    if (!dosen) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Dosen tidak ditemukan');
    }
  }

  const nextIsActive = input.is_active ?? existing.isActive;
  if (nextIsActive) {
    await assertNoKelasScheduleConflict({
      excludeKelasId: kelasId,
      tahunAkademikId: existing.tahunAkademikId,
      dosenId: input.dosen_id ?? existing.dosenId,
      hari: input.hari !== undefined ? input.hari : existing.hari,
      jamMulai: input.jam_mulai !== undefined ? input.jam_mulai : existing.jamMulai,
      jamSelesai: input.jam_selesai !== undefined ? input.jam_selesai : existing.jamSelesai,
      lokasi: input.lokasi !== undefined ? input.lokasi : existing.lokasi,
    });
  }

  const updated = await prisma.kelasKuliah.update({
    where: { id: kelasId },
    data: {
      ...(input.dosen_id !== undefined ? { dosenId: input.dosen_id } : {}),
      ...(input.nama_kelas !== undefined ? { namaKelas: input.nama_kelas } : {}),
      ...(input.kuota !== undefined ? { kuota: input.kuota } : {}),
      ...(input.bobot_presensi !== undefined ? { bobotPresensi: input.bobot_presensi } : {}),
      ...(input.bobot_tugas !== undefined ? { bobotTugas: input.bobot_tugas } : {}),
      ...(input.bobot_uts !== undefined ? { bobotUts: input.bobot_uts } : {}),
      ...(input.bobot_uas !== undefined ? { bobotUas: input.bobot_uas } : {}),
      ...(input.grading_mode !== undefined ? { gradingMode: input.grading_mode } : {}),
      ...(input.bobot_diskusi !== undefined ? { bobotDiskusi: input.bobot_diskusi } : {}),
      ...(input.tuton_contribution_percent !== undefined
        ? { tutonContributionPercent: input.tuton_contribution_percent }
        : {}),
      ...(input.min_uas_for_tuton !== undefined
        ? { minUasForTuton: input.min_uas_for_tuton }
        : {}),
      ...(input.metode_pembelajaran !== undefined
        ? { metodePembelajaran: input.metode_pembelajaran }
        : {}),
      ...(input.hari !== undefined ? { hari: input.hari } : {}),
      ...(input.jam_mulai !== undefined ? { jamMulai: input.jam_mulai } : {}),
      ...(input.jam_selesai !== undefined ? { jamSelesai: input.jam_selesai } : {}),
      ...(input.lokasi !== undefined ? { lokasi: input.lokasi } : {}),
      ...(input.tanggal_mulai !== undefined
        ? { tanggalMulai: input.tanggal_mulai ? new Date(input.tanggal_mulai) : null }
        : {}),
      ...(input.is_active !== undefined ? { isActive: input.is_active } : {}),
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'KELAS_KULIAH_UPDATED',
    entityType: 'kelas_kuliahs',
    entityId: updated.id,
    ipAddress: ip,
  });

  return updated;
}
