import {
  ERROR_CODES,
  type ReopenNilaiInput,
  type UpsertNilaiAkhirInput,
  type UserRole,
} from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { recordActivityLog } from '../../shared/utils/audit.js';

export interface GradeScaleEntry {
  huruf: string;
  min: number;
  max: number;
  mutu: number;
  lulus: boolean;
}

const DEFAULT_SCALE: GradeScaleEntry[] = [
  { huruf: 'A', min: 85, max: 100, mutu: 4.0, lulus: true },
  { huruf: 'A-', min: 80, max: 84.99, mutu: 3.7, lulus: true },
  { huruf: 'B+', min: 75, max: 79.99, mutu: 3.3, lulus: true },
  { huruf: 'B', min: 70, max: 74.99, mutu: 3.0, lulus: true },
  { huruf: 'B-', min: 65, max: 69.99, mutu: 2.7, lulus: true },
  { huruf: 'C+', min: 60, max: 64.99, mutu: 2.3, lulus: true },
  { huruf: 'C', min: 55, max: 59.99, mutu: 2.0, lulus: true },
  { huruf: 'D', min: 45, max: 54.99, mutu: 1.0, lulus: false },
  { huruf: 'E', min: 0, max: 44.99, mutu: 0.0, lulus: false },
];

export function calculateWeightedScore(
  scores: { presensi: number; tugas: number; uts: number; uas: number },
  weights: {
    bobotPresensi: number;
    bobotTugas: number;
    bobotUts: number;
    bobotUas: number;
  }
): number {
  const total =
    (scores.presensi * weights.bobotPresensi +
      scores.tugas * weights.bobotTugas +
      scores.uts * weights.bobotUts +
      scores.uas * weights.bobotUas) /
    100;
  return Number(total.toFixed(2));
}

export function mapScoreToGrade(
  skorTotal: number,
  scale: GradeScaleEntry[] = DEFAULT_SCALE
): { nilaiHuruf: string; bobotMutu: number; isLulus: boolean } {
  const sorted = [...scale].sort((a, b) => b.min - a.min);
  const matched = sorted.find((entry) => skorTotal >= entry.min && skorTotal <= entry.max);
  if (matched) {
    return {
      nilaiHuruf: matched.huruf,
      bobotMutu: matched.mutu,
      isLulus: matched.lulus,
    };
  }
  const fallback = sorted[sorted.length - 1];
  return {
    nilaiHuruf: fallback?.huruf ?? 'E',
    bobotMutu: fallback?.mutu ?? 0,
    isLulus: fallback?.lulus ?? false,
  };
}

export function computeGpaSummary(
  items: Array<{ sks: number; bobotMutu: number; isLulus: boolean }>
): { ipk: number; total_sks_diambil: number; total_sks_lulus: number } {
  let totalSksDiambil = 0;
  let totalSksLulus = 0;
  let totalMutuKaliSks = 0;

  for (const item of items) {
    totalSksDiambil += item.sks;
    totalMutuKaliSks += item.sks * item.bobotMutu;
    if (item.isLulus) {
      totalSksLulus += item.sks;
    }
  }

  const ipk =
    totalSksDiambil > 0 ? Number((totalMutuKaliSks / totalSksDiambil).toFixed(2)) : 0;

  return {
    ipk,
    total_sks_diambil: totalSksDiambil,
    total_sks_lulus: totalSksLulus,
  };
}

export async function upsertNilaiAkhir(
  enrollmentId: string,
  actorUserId: string,
  actorRole: UserRole,
  input: UpsertNilaiAkhirInput,
  ip?: string
) {
  const enrollment = await prisma.enrollment.findUnique({
    where: { id: enrollmentId },
    include: {
      kelas: {
        include: {
          dosen: { select: { userId: true } },
          mataKuliah: { select: { kodeMk: true, namaMk: true, sks: true } },
        },
      },
      nilaiAkhir: true,
    },
  });

  if (!enrollment || enrollment.status !== 'approved') {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Enrollment aktif tidak ditemukan');
  }

  if (actorRole === 'dosen' && enrollment.kelas.dosen.userId !== actorUserId) {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda bukan dosen pengampu kelas ini');
  }

  if (enrollment.nilaiAkhir?.isFinalized) {
    throw new AppError(
      409,
      ERROR_CODES.INVALID_STATE_TRANSITION,
      'Nilai sudah difinalisasi. Hubungi Biro Akademik untuk membuka kunci nilai.'
    );
  }

  const policy = await prisma.academicPolicy.findFirst({ where: { isDefault: true } });
  const scale = (policy?.gradingScaleJson as unknown as GradeScaleEntry[]) ?? DEFAULT_SCALE;

  const skorTotal = calculateWeightedScore(
    {
      presensi: input.skor_presensi,
      tugas: input.skor_tugas,
      uts: input.skor_uts,
      uas: input.skor_uas,
    },
    {
      bobotPresensi: enrollment.kelas.bobotPresensi,
      bobotTugas: enrollment.kelas.bobotTugas,
      bobotUts: enrollment.kelas.bobotUts,
      bobotUas: enrollment.kelas.bobotUas,
    }
  );

  const mapped = mapScoreToGrade(skorTotal, scale);

  const nilai = await prisma.nilaiAkhir.upsert({
    where: { enrollmentId: enrollment.id },
    update: {
      skorPresensi: input.skor_presensi,
      skorTugas: input.skor_tugas,
      skorUts: input.skor_uts,
      skorUas: input.skor_uas,
      skorTotal,
      nilaiHuruf: mapped.nilaiHuruf,
      bobotMutu: mapped.bobotMutu,
      isLulus: mapped.isLulus,
    },
    create: {
      enrollmentId: enrollment.id,
      skorPresensi: input.skor_presensi,
      skorTugas: input.skor_tugas,
      skorUts: input.skor_uts,
      skorUas: input.skor_uas,
      skorTotal,
      nilaiHuruf: mapped.nilaiHuruf,
      bobotMutu: mapped.bobotMutu,
      isLulus: mapped.isLulus,
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'NILAI_UPDATED',
    entityType: 'nilai_akhirs',
    entityId: nilai.id,
    metadata: { skorTotal, nilaiHuruf: mapped.nilaiHuruf },
    ipAddress: ip,
  });

  return nilai;
}

export async function finalizeNilaiAkhir(
  nilaiId: string,
  actorUserId: string,
  actorRole: UserRole,
  ip?: string
) {
  const nilai = await prisma.nilaiAkhir.findUnique({
    where: { id: nilaiId },
    include: {
      enrollment: {
        include: {
          kelas: {
            include: {
              dosen: { select: { userId: true } },
              mataKuliah: { select: { kodeMk: true, namaMk: true, sks: true } },
            },
          },
        },
      },
    },
  });

  if (!nilai) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Data nilai tidak ditemukan');
  }

  if (actorRole === 'dosen' && nilai.enrollment.kelas.dosen.userId !== actorUserId) {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda bukan dosen pengampu kelas ini');
  }

  if (nilai.isFinalized) {
    throw new AppError(409, ERROR_CODES.INVALID_STATE_TRANSITION, 'Nilai sudah difinalisasi');
  }

  const mk = nilai.enrollment.kelas.mataKuliah;
  const finalized = await prisma.nilaiAkhir.update({
    where: { id: nilai.id },
    data: {
      isFinalized: true,
      finalizedById: actorUserId,
      finalizedAt: new Date(),
      snapshotKodeMk: mk.kodeMk,
      snapshotNamaMk: mk.namaMk,
      snapshotSks: mk.sks,
    },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'NILAI_FINALIZED',
    entityType: 'nilai_akhirs',
    entityId: finalized.id,
    ipAddress: ip,
  });

  return finalized;
}

export async function reopenNilaiAkhir(
  nilaiId: string,
  actorUserId: string,
  input: ReopenNilaiInput,
  ip?: string
) {
  const nilai = await prisma.nilaiAkhir.findUnique({ where: { id: nilaiId } });
  if (!nilai) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Data nilai tidak ditemukan');
  }
  if (!nilai.isFinalized) {
    throw new AppError(409, ERROR_CODES.INVALID_STATE_TRANSITION, 'Nilai belum difinalisasi');
  }

  const reopened = await prisma.nilaiAkhir.update({
    where: { id: nilaiId },
    data: { isFinalized: false },
  });

  await recordActivityLog({
    userId: actorUserId,
    action: 'NILAI_REOPENED',
    entityType: 'nilai_akhirs',
    entityId: reopened.id,
    metadata: { reason: input.reason },
    ipAddress: ip,
  });

  return reopened;
}

export async function getMyLkam(userId: string) {
  const mhs = await prisma.mahasiswaProfile.findUnique({
    where: { userId },
    include: {
      prodi: { select: { kodeProdi: true, namaProdi: true, jenjang: true } },
      user: { select: { namaLengkap: true, email: true } },
    },
  });

  if (!mhs) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil mahasiswa tidak ditemukan');
  }

  const finalizedList = await prisma.nilaiAkhir.findMany({
    where: {
      isFinalized: true,
      enrollment: { mahasiswaId: mhs.id },
    },
    include: {
      enrollment: {
        include: {
          kelas: {
            include: {
              tahunAkademik: { select: { id: true, kode: true, nama: true } },
            },
          },
        },
      },
    },
    orderBy: { finalizedAt: 'asc' },
  });

  const summary = computeGpaSummary(
    finalizedList.map((n) => ({
      sks: n.snapshotSks ?? 0,
      bobotMutu: Number(n.bobotMutu),
      isLulus: n.isLulus,
    }))
  );

  return {
    mahasiswa: {
      nim: mhs.nim,
      nama_lengkap: mhs.user.namaLengkap,
      prodi: mhs.prodi,
      angkatan: mhs.angkatan,
      status_akademik: mhs.statusAkademik,
    },
    summary,
    transkrip: finalizedList.map((n) => ({
      kode_mk: n.snapshotKodeMk,
      nama_mk: n.snapshotNamaMk,
      sks: n.snapshotSks,
      tahun_akademik_id: n.enrollment.kelas.tahunAkademik.id,
      tahun_akademik_kode: n.enrollment.kelas.tahunAkademik.kode,
      tahun_akademik: n.enrollment.kelas.tahunAkademik.nama,
      skor_total: Number(n.skorTotal),
      nilai_huruf: n.nilaiHuruf,
      bobot_mutu: Number(n.bobotMutu),
      is_lulus: n.isLulus,
    })),
  };
}

export async function getMyIps(userId: string, tahunAkademikId?: string) {
  const lkam = await getMyLkam(userId);

  const periodMap = new Map<string, { id: string; kode: string; nama: string }>();
  for (const row of lkam.transkrip) {
    if (!periodMap.has(row.tahun_akademik_id)) {
      periodMap.set(row.tahun_akademik_id, {
        id: row.tahun_akademik_id,
        kode: row.tahun_akademik_kode,
        nama: row.tahun_akademik,
      });
    }
  }

  const periods = Array.from(periodMap.values()).sort((a, b) =>
    b.kode.localeCompare(a.kode)
  );
  const selectedPeriodId =
    tahunAkademikId && periodMap.has(tahunAkademikId)
      ? tahunAkademikId
      : (periods[0]?.id ?? null);

  const grades = selectedPeriodId
    ? lkam.transkrip.filter((row) => row.tahun_akademik_id === selectedPeriodId)
    : [];

  const totalSksDiambil = grades.reduce((sum, g) => sum + (g.sks ?? 0), 0);
  const totalMutu = grades.reduce(
    (sum, g) => sum + (g.is_lulus ? (g.sks ?? 0) * g.bobot_mutu : 0),
    0
  );
  const gpa = computeGpaSummary(
    grades.map((g) => ({
      sks: g.sks ?? 0,
      bobotMutu: g.bobot_mutu,
      isLulus: g.is_lulus,
    }))
  );

  return {
    mahasiswa: lkam.mahasiswa,
    periods,
    selected_period_id: selectedPeriodId,
    summary: {
      ips: gpa.ipk,
      total_sks_diambil: totalSksDiambil,
      total_sks_lulus: gpa.total_sks_lulus,
      total_mutu: Number(totalMutu.toFixed(2)),
      total_mk_diambil: grades.length,
    },
    grades,
  };
}

export async function computeSuggestedGrades(
  enrollmentId: string,
  actorUserId: string,
  actorRole: UserRole
) {
  const enrollment = await prisma.enrollment.findUnique({
    where: { id: enrollmentId },
    include: {
      mahasiswa: { select: { id: true, userId: true } },
      kelas: { select: { id: true, dosen: { select: { userId: true } } } },
    },
  });
  if (!enrollment) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Enrollment tidak ditemukan');
  }
  if (actorRole === 'dosen' && enrollment.kelas.dosen.userId !== actorUserId) {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda bukan dosen pengampu kelas ini');
  }

  const [totalSesi, attendedSesi, tugasSubmissions, utsAttempt, uasAttempt] = await Promise.all([
    prisma.sesiKuliah.count({ where: { kelasId: enrollment.kelas.id } }),
    prisma.presensi.count({
      where: {
        mahasiswaId: enrollment.mahasiswa.id,
        sesi: { kelasId: enrollment.kelas.id },
        status: { in: ['hadir', 'terlambat', 'izin', 'sakit'] },
      },
    }),
    prisma.tugasSubmission.findMany({
      where: {
        mahasiswaId: enrollment.mahasiswa.id,
        status: 'graded',
        tugas: { kelasId: enrollment.kelas.id },
      },
      select: { nilai: true },
    }),
    prisma.examAttempt.findFirst({
      where: {
        userId: enrollment.mahasiswa.userId,
        exam: { kelasId: enrollment.kelas.id, jenis: 'uts' },
        status: { in: ['submitted', 'auto_submitted', 'graded'] },
      },
      orderBy: { skorAkhir: 'desc' },
      select: { skorAkhir: true },
    }),
    prisma.examAttempt.findFirst({
      where: {
        userId: enrollment.mahasiswa.userId,
        exam: { kelasId: enrollment.kelas.id, jenis: 'uas' },
        status: { in: ['submitted', 'auto_submitted', 'graded'] },
      },
      orderBy: { skorAkhir: 'desc' },
      select: { skorAkhir: true },
    }),
  ]);

  const skorPresensi = totalSesi > 0 ? Number(((attendedSesi / totalSesi) * 100).toFixed(2)) : 0;
  const skorTugas =
    tugasSubmissions.length > 0
      ? Number(
          (
            tugasSubmissions.reduce((acc, item) => acc + Number(item.nilai ?? 0), 0) /
            tugasSubmissions.length
          ).toFixed(2)
        )
      : 0;

  return {
    skor_presensi: skorPresensi,
    skor_tugas: skorTugas,
    skor_uts: Number(utsAttempt?.skorAkhir ?? 0),
    skor_uas: Number(uasAttempt?.skorAkhir ?? 0),
  };
}
