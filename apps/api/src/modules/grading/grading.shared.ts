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

export const DEFAULT_SCALE: GradeScaleEntry[] = [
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

export function calculateUtTutonBreakdown(params: {
  presensi: number;
  diskusi: number;
  tugas: number;
  uas: number;
  bobotPresensi?: number;
  bobotDiskusi?: number;
  bobotTugas?: number;
  tutonContributionPercent?: number;
  minUasForTuton?: number;
}): {
  skorTuton: number;
  uasThresholdMet: boolean;
  effectiveTutonWeight: number;
  skorTotal: number;
} {
  const contribPct = params.tutonContributionPercent ?? 30;
  const minUas = params.minUasForTuton ?? 30;
  const hasCustomTutonWeights =
    (params.bobotDiskusi ?? 0) > 0 &&
    (params.bobotPresensi ?? 0) + (params.bobotDiskusi ?? 0) + (params.bobotTugas ?? 0) === 100;
  const wPresensi = hasCustomTutonWeights ? (params.bobotPresensi ?? 20) / 100 : 0.2;
  const wDiskusi = hasCustomTutonWeights ? (params.bobotDiskusi ?? 30) / 100 : 0.3;
  const wTugas = hasCustomTutonWeights ? (params.bobotTugas ?? 50) / 100 : 0.5;
  const skorTuton = Number(
    (params.presensi * wPresensi + params.diskusi * wDiskusi + params.tugas * wTugas).toFixed(2)
  );
  const uasThresholdMet = params.uas >= minUas;
  const effectiveTutonWeight = uasThresholdMet ? contribPct : 0;
  const uasWeight = 100 - effectiveTutonWeight;
  const skorTotal = Number(
    ((skorTuton * effectiveTutonWeight + params.uas * uasWeight) / 100).toFixed(2)
  );
  return { skorTuton, uasThresholdMet, effectiveTutonWeight, skorTotal };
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
): {
  ipk: number;
  total_sks_diambil: number;
  total_sks_lulus: number;
  total_mutu: number;
  total_mk_diambil: number;
} {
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
    total_mutu: Number(totalMutuKaliSks.toFixed(2)),
    total_mk_diambil: items.length,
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

  const skorDiskusi = input.skor_diskusi ?? 0;
  const skorUts = enrollment.kelas.gradingMode === 'UT_TUTON' ? 0 : (input.skor_uts ?? null);
  let skorTuton = 0;
  let skorTotal = 0;

  if (enrollment.kelas.gradingMode === 'UT_TUTON') {
    const utCalc = calculateUtTutonBreakdown({
      presensi: input.skor_presensi,
      diskusi: skorDiskusi,
      tugas: input.skor_tugas,
      uas: input.skor_uas,
      bobotPresensi: enrollment.kelas.bobotPresensi,
      bobotDiskusi: enrollment.kelas.bobotDiskusi,
      bobotTugas: enrollment.kelas.bobotTugas,
      tutonContributionPercent: enrollment.kelas.tutonContributionPercent,
      minUasForTuton: enrollment.kelas.minUasForTuton,
    });
    skorTuton = utCalc.skorTuton;
    skorTotal = utCalc.skorTotal;
  } else {
    if (skorUts === null) {
      throw new AppError(
        400,
        ERROR_CODES.VALIDATION_ERROR,
        'skor_uts wajib diisi pada mode penilaian reguler (CAMPUS_HYBRID)'
      );
    }
    skorTotal = calculateWeightedScore(
      {
        presensi: input.skor_presensi,
        tugas: input.skor_tugas,
        uts: skorUts,
        uas: input.skor_uas,
      },
      {
        bobotPresensi: enrollment.kelas.bobotPresensi,
        bobotTugas: enrollment.kelas.bobotTugas,
        bobotUts: enrollment.kelas.bobotUts,
        bobotUas: enrollment.kelas.bobotUas,
      }
    );
  }

  const mapped = mapScoreToGrade(skorTotal, scale);
  const storedSkorUts = skorUts ?? 0;

  const nilai = await prisma.nilaiAkhir.upsert({
    where: { enrollmentId: enrollment.id },
    update: {
      skorPresensi: input.skor_presensi,
      skorDiskusi,
      skorTugas: input.skor_tugas,
      skorTuton,
      skorUts: storedSkorUts,
      skorUas: input.skor_uas,
      skorTotal,
      nilaiHuruf: mapped.nilaiHuruf,
      bobotMutu: mapped.bobotMutu,
      isLulus: mapped.isLulus,
    },
    create: {
      enrollmentId: enrollment.id,
      skorPresensi: input.skor_presensi,
      skorDiskusi,
      skorTugas: input.skor_tugas,
      skorTuton,
      skorUts: storedSkorUts,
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

