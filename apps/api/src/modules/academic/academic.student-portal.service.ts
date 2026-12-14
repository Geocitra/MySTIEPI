import { ERROR_CODES } from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { generateKtpuPdfBuffer } from '../../shared/utils/pdf.service.js';

export async function getStudentAcademicOverview(actorUserId: string) {
  const [mhs, policy] = await Promise.all([
    prisma.mahasiswaProfile.findUnique({
      where: { userId: actorUserId },
      select: { id: true },
    }),
    prisma.academicPolicy.findFirst({
      where: { isDefault: true },
      select: { minAttendancePercent: true },
    }),
  ]);

  if (!mhs) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil mahasiswa tidak ditemukan');
  }

  const minAttendancePercent = policy?.minAttendancePercent ?? 75;

  const [enrollments, draftKrsCount, pendingTuitionCount] = await Promise.all([
    prisma.enrollment.findMany({
      where: { mahasiswaId: mhs.id, status: 'approved' },
      select: {
        kelas: {
          select: {
            id: true,
            namaKelas: true,
            mataKuliah: { select: { kodeMk: true, namaMk: true, sks: true } },
          },
        },
      },
    }),
    prisma.enrollment.count({
      where: { mahasiswaId: mhs.id, status: 'draft' },
    }),
    prisma.transaction.count({
      where: { userId: actorUserId, itemType: 'TUITION', status: 'pending' },
    }),
  ]);

  const kelasIds = enrollments.map((e) => e.kelas.id);
  const kelasMap = new Map(enrollments.map((e) => [e.kelas.id, e.kelas]));

  if (kelasIds.length === 0) {
    return {
      min_attendance_percent: minAttendancePercent,
      draft_krs_count: draftKrsCount,
      pending_tuition_count: pendingTuitionCount,
      upcoming_tasks: [],
      upcoming_sessions: [],
      exams: [],
    };
  }

  const [sesis, presensis, tugasList, examList] = await Promise.all([
    prisma.sesiKuliah.findMany({
      where: { kelasId: { in: kelasIds } },
      select: {
        id: true,
        kelasId: true,
        pertemuanKe: true,
        judul: true,
        deliveryMode: true,
        unlockAt: true,
        lockAt: true,
      },
      orderBy: [{ unlockAt: 'asc' }, { pertemuanKe: 'asc' }],
    }),
    prisma.presensi.findMany({
      where: {
        mahasiswaId: mhs.id,
        sesi: { kelasId: { in: kelasIds } },
        status: { in: ['hadir', 'terlambat', 'izin', 'sakit'] },
      },
      select: { sesiId: true, sesi: { select: { kelasId: true, pertemuanKe: true } } },
    }),
    prisma.tugas.findMany({
      where: { kelasId: { in: kelasIds } },
      include: {
        kelas: {
          select: {
            id: true,
            namaKelas: true,
            mataKuliah: { select: { kodeMk: true, namaMk: true } },
          },
        },
        submissions: {
          where: { mahasiswaId: mhs.id },
          select: { id: true, status: true, nilai: true, submittedAt: true },
        },
      },
      orderBy: { deadlineAt: 'asc' },
    }),
    prisma.exam.findMany({
      where: { kelasId: { in: kelasIds } },
      include: {
        attempts: {
          where: { userId: actorUserId },
          select: { id: true, status: true, skorAkhir: true },
          orderBy: { startedAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { windowStart: 'asc' },
    }),
  ]);

  const nowMs = Date.now();
  const totalSesiByKelas = new Map<string, number>();
  const runningSesiByKelas = new Map<string, number>();
  const runningSesiIdSet = new Set<string>();

  for (const s of sesis) {
    if (s.pertemuanKe >= 1) {
      totalSesiByKelas.set(s.kelasId, (totalSesiByKelas.get(s.kelasId) ?? 0) + 1);
      if (!s.unlockAt || s.unlockAt.getTime() <= nowMs) {
        runningSesiByKelas.set(s.kelasId, (runningSesiByKelas.get(s.kelasId) ?? 0) + 1);
        runningSesiIdSet.add(s.id);
      }
    }
  }
  const attendedRunningByKelas = new Map<string, number>();
  const attendedSesiSet = new Set<string>();
  for (const p of presensis) {
    attendedSesiSet.add(p.sesiId);
    if (p.sesi.pertemuanKe >= 1 && runningSesiIdSet.has(p.sesiId)) {
      attendedRunningByKelas.set(
        p.sesi.kelasId,
        (attendedRunningByKelas.get(p.sesi.kelasId) ?? 0) + 1
      );
    }
  }

  const attendancePercentByKelas = new Map<string, number>();
  for (const kId of kelasIds) {
    const runningTotal = runningSesiByKelas.get(kId) ?? 0;
    const attended = attendedRunningByKelas.get(kId) ?? 0;
    attendancePercentByKelas.set(
      kId,
      runningTotal > 0 ? Number(((attended / runningTotal) * 100).toFixed(2)) : 100
    );
  }

  const upcomingTasks = tugasList
    .filter((t) => t.submissions.length === 0)
    .map((t) => ({
      id: t.id,
      kelas_id: t.kelasId,
      kode_mk: t.kelas.mataKuliah.kodeMk,
      nama_mk: t.kelas.mataKuliah.namaMk,
      judul: t.judul,
      deadline_at: t.deadlineAt,
      allow_late: t.allowLate,
    }));

  const upcomingSessions = sesis
    .filter((s) => !s.lockAt || s.lockAt.getTime() >= nowMs)
    .slice(0, 12)
    .map((s) => {
      const kelas = kelasMap.get(s.kelasId);
      return {
        id: s.id,
        kelas_id: s.kelasId,
        kode_mk: kelas?.mataKuliah.kodeMk ?? '',
        nama_mk: kelas?.mataKuliah.namaMk ?? '',
        pertemuan_ke: s.pertemuanKe,
        judul: s.judul,
        delivery_mode: s.deliveryMode,
        unlock_at: s.unlockAt,
        lock_at: s.lockAt,
        attended: attendedSesiSet.has(s.id),
      };
    });

  const exams = examList.map((ex) => {
    const kId = ex.kelasId ?? '';
    const kelas = kelasMap.get(kId);
    const totalSesi = totalSesiByKelas.get(kId) ?? 0;
    const runningSesi = runningSesiByKelas.get(kId) ?? 0;
    const attPct = attendancePercentByKelas.get(kId) ?? 100;
    const attempt = ex.attempts[0] ?? null;
    return {
      id: ex.id,
      kelas_id: kId,
      kode_mk: kelas?.mataKuliah.kodeMk ?? '',
      nama_mk: kelas?.mataKuliah.namaMk ?? '',
      sks: kelas?.mataKuliah.sks ?? 0,
      nama_kelas: kelas?.namaKelas ?? '',
      judul: ex.judul,
      tipe: ex.jenis,
      window_start: ex.windowStart,
      window_end: ex.windowEnd,
      durasi_menit: ex.durasiMenit,
      attendance_percent: attPct,
      running_sessions_count: runningSesi,
      total_sessions_count: totalSesi,
      eligible_by_attendance: runningSesi === 0 || attPct >= minAttendancePercent,
      attempt: attempt
        ? {
            id: attempt.id,
            status: attempt.status,
            skor_akhir: attempt.skorAkhir ? String(attempt.skorAkhir) : null,
          }
        : null,
    };
  });

  return {
    min_attendance_percent: minAttendancePercent,
    draft_krs_count: draftKrsCount,
    pending_tuition_count: pendingTuitionCount,
    upcoming_tasks: upcomingTasks,
    upcoming_sessions: upcomingSessions,
    exams,
  };
}


export async function getStudentSchedule(actorUserId: string, tahunAkademikId?: string) {
  const mhs = await prisma.mahasiswaProfile.findUnique({
    where: { userId: actorUserId },
    select: {
      id: true,
      nim: true,
      unitKampus: true,
      user: { select: { namaLengkap: true } },
    },
  });
  if (!mhs) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil mahasiswa tidak ditemukan');
  }

  const periods = await prisma.tahunAkademik.findMany({
    orderBy: { kode: 'desc' },
    select: { id: true, kode: true, nama: true, isActive: true },
  });

  const targetPeriod =
    (tahunAkademikId ? periods.find((p) => p.id === tahunAkademikId) : undefined) ??
    periods.find((p) => p.isActive) ??
    periods[0] ??
    null;

  if (!targetPeriod) {
    return {
      mahasiswa: { nim: mhs.nim, nama_lengkap: mhs.user.namaLengkap, unit_kampus: mhs.unitKampus },
      periods: [],
      selected_period_id: null,
      draft_krs_count: 0,
      schedules: [],
    };
  }

  const [enrollments, draftKrsCount] = await Promise.all([
    prisma.enrollment.findMany({
      where: {
        mahasiswaId: mhs.id,
        status: 'approved',
        kelas: { tahunAkademikId: targetPeriod.id },
      },
      include: {
        kelas: {
          include: {
            mataKuliah: {
              select: { id: true, kodeMk: true, namaMk: true, sks: true, semesterPaket: true },
            },
            tahunAkademik: { select: { id: true, kode: true, nama: true } },
            dosen: {
              select: {
                nidn: true,
                user: { select: { namaLengkap: true, email: true } },
              },
            },
            liveSessions: {
              where: { status: { in: ['scheduled', 'live'] } },
              orderBy: { scheduledAt: 'asc' },
              take: 1,
              select: { id: true, judul: true, roomName: true, scheduledAt: true, status: true },
            },
          },
        },
      },
      orderBy: { enrolledAt: 'asc' },
    }),
    prisma.enrollment.count({
      where: {
        mahasiswaId: mhs.id,
        status: 'draft',
        kelas: { tahunAkademikId: targetPeriod.id },
      },
    }),
  ]);

  const schedules = enrollments.map((enr) => {
    const k = enr.kelas;
    const nextLive = k.liveSessions[0] ?? null;
    return {
      enrollment_id: enr.id,
      kelas_id: k.id,
      nama_kelas: k.namaKelas,
      semester_paket: k.mataKuliah.semesterPaket,
      masa: `${k.tahunAkademik.kode} - ${k.tahunAkademik.nama}`,
      kode_tutor: k.dosen.nidn,
      nama_tutor: k.dosen.user.namaLengkap,
      email_tutor: k.dosen.user.email,
      kode_mk: k.mataKuliah.kodeMk,
      nama_mk: k.mataKuliah.namaMk,
      sks: k.mataKuliah.sks,
      metode: k.metodePembelajaran || 'Tuweb / Tuton',
      lokasi: k.lokasi || 'LMS MySTIEPI (Online)',
      unit_kampus: mhs.unitKampus || 'STIEPI Padang',
      tanggal_mulai: k.tanggalMulai,
      hari: k.hari || '-',
      jam: k.jamMulai && k.jamSelesai ? `${k.jamMulai} - ${k.jamSelesai}` : '-',
      next_live_session: nextLive,
      nim: mhs.nim,
      nama_mahasiswa: mhs.user.namaLengkap,
    };
  });

  return {
    mahasiswa: { nim: mhs.nim, nama_lengkap: mhs.user.namaLengkap, unit_kampus: mhs.unitKampus },
    periods,
    selected_period_id: targetPeriod.id,
    draft_krs_count: draftKrsCount,
    schedules,
  };
}

export async function getStudentKtpuPdfBuffer(
  actorUserId: string
): Promise<{ filename: string; buffer: Buffer }> {
  const [mhs, overview] = await Promise.all([
    prisma.mahasiswaProfile.findUnique({
      where: { userId: actorUserId },
      include: {
        user: { select: { namaLengkap: true } },
        prodi: { select: { namaProdi: true, jenjang: true } },
      },
    }),
    getStudentAcademicOverview(actorUserId),
  ]);

  if (!mhs) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil mahasiswa tidak ditemukan');
  }

  const buffer = await generateKtpuPdfBuffer({
    nim: mhs.nim,
    namaLengkap: mhs.user.namaLengkap,
    prodi: `${mhs.prodi.jenjang} ${mhs.prodi.namaProdi}`,
    angkatan: mhs.angkatan,
    statusAkademik: mhs.statusAkademik,
    minAttendancePercent: overview.min_attendance_percent,
    exams: overview.exams.map((ex) => ({
      kodeMk: ex.kode_mk,
      namaMk: ex.nama_mk,
      namaKelas: ex.nama_kelas,
      judul: ex.judul,
      tipe: ex.tipe,
      windowStart: ex.window_start,
      windowEnd: ex.window_end,
      durasiMenit: ex.durasi_menit,
      eligibleByAttendance: ex.eligible_by_attendance,
    })),
  });

  return {
    filename: `KTPU-${mhs.nim}.pdf`,
    buffer,
  };
}

