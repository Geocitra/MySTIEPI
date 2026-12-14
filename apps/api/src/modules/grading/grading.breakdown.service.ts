import { ERROR_CODES, type UserRole } from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import {
  calculateUtTutonBreakdown,
  calculateWeightedScore,
  DEFAULT_SCALE,
  type GradeScaleEntry,
  mapScoreToGrade,
} from './grading.shared.js';

async function computeStudentClassBreakdown(
  kelasId: string,
  mahasiswaId: string,
  userId: string,
  enrollmentId: string,
  gradingMode: string
) {
  const [
    totalSesi,
    attendedSesi,
    classTugas,
    allSubmissionsRaw,
    utsAttempt,
    uasAttempt,
    quizCount,
    forumSesis,
    materials,
  ] = await Promise.all([
    prisma.sesiKuliah.count({ where: { kelasId, pertemuanKe: { gte: 1 } } }),
    prisma.presensi.count({
      where: {
        mahasiswaId,
        sesi: { kelasId, pertemuanKe: { gte: 1 } },
        status: { in: ['hadir', 'terlambat', 'izin', 'sakit'] },
      },
    }),
    prisma.tugas.findMany({
      where: { kelasId },
      select: { id: true, sesiId: true },
    }),
    prisma.tugasSubmission.findMany({
      where: {
        mahasiswaId,
        tugas: { kelasId },
      },
      select: { tugasId: true, status: true, nilai: true },
    }),
    prisma.examAttempt.findFirst({
      where: {
        userId,
        exam: { kelasId, jenis: 'uts' },
        status: { in: ['submitted', 'auto_submitted', 'graded'] },
      },
      orderBy: { skorAkhir: 'desc' },
      select: { skorAkhir: true },
    }),
    prisma.examAttempt.findFirst({
      where: {
        userId,
        exam: { kelasId, jenis: 'uas' },
        status: { in: ['submitted', 'auto_submitted', 'graded'] },
      },
      orderBy: { skorAkhir: 'desc' },
      select: { skorAkhir: true },
    }),
    prisma.examAttempt.count({
      where: {
        userId,
        exam: { kelasId, jenis: 'quiz' },
        status: { in: ['submitted', 'auto_submitted', 'graded'] },
      },
    }),
    prisma.discussion.findMany({
      where: { kelasId, tipe: 'forum_sesi' },
      select: { id: true },
    }),
    prisma.bahanAjar.findMany({
      where: { sesi: { kelasId, pertemuanKe: { gte: 1 } } },
      select: { id: true },
    }),
  ]);

  const sesiTugas = gradingMode === 'UT_TUTON' ? classTugas.filter((t) => t.sesiId !== null) : [];
  const countedTugas = sesiTugas.length > 0 ? sesiTugas : classTugas;
  const countedTugasIds = new Set(countedTugas.map((t) => t.id));
  const totalTugas = countedTugas.length;
  const allSubmissions = allSubmissionsRaw.filter((s) => countedTugasIds.has(s.tugasId));

  const forumSesiIds = forumSesis.map((d) => d.id);
  const materialIds = materials.map((m) => m.id);

  const [repliedForums, accessedMaterials, forumScores] = await Promise.all([
    forumSesiIds.length > 0
      ? prisma.chatMessage.findMany({
          where: { senderId: userId, discussionId: { in: forumSesiIds } },
          select: { discussionId: true },
          distinct: ['discussionId'],
        })
      : Promise.resolve([]),
    materialIds.length > 0
      ? prisma.materialAccess.findMany({
          where: { userId, bahanAjarId: { in: materialIds } },
          select: { bahanAjarId: true },
        })
      : Promise.resolve([]),
    prisma.forumScore.findMany({
      where: { kelasId, enrollmentId },
      select: { nilai: true, discussionId: true },
    }),
  ]);

  const gradedSubmissions = allSubmissions.filter((s) => s.status === 'graded');
  const skorPresensi = totalSesi > 0 ? Number(((attendedSesi / totalSesi) * 100).toFixed(2)) : 0;
  const forumDivisor = Math.max(forumSesiIds.length, forumScores.length);
  const skorDiskusi =
    forumDivisor > 0
      ? Number(
          (forumScores.reduce((acc, item) => acc + Number(item.nilai ?? 0), 0) / forumDivisor).toFixed(
            2
          )
        )
      : 0;
  const tugasDivisor = Math.max(totalTugas, gradedSubmissions.length);
  const skorTugas =
    tugasDivisor > 0
      ? Number(
          (
            gradedSubmissions.reduce((acc, item) => acc + Number(item.nilai ?? 0), 0) / tugasDivisor
          ).toFixed(2)
        )
      : 0;
  const skorUts = Number(utsAttempt?.skorAkhir ?? 0);
  const skorUas = Number(uasAttempt?.skorAkhir ?? 0);

  const totalCheckpoints = totalSesi + totalTugas + forumSesiIds.length + materialIds.length;
  const completedCheckpoints =
    attendedSesi + allSubmissions.length + repliedForums.length + accessedMaterials.length;
  const progressPercent =
    totalCheckpoints > 0 ? Math.min(100, Math.round((completedCheckpoints / totalCheckpoints) * 100)) : 0;

  return {
    totalSesi,
    attendedSesi,
    totalTugas,
    submittedTugasCount: allSubmissions.length,
    gradedTugasCount: gradedSubmissions.length,
    forumSesiTotal: forumSesiIds.length,
    forumSesiReplied: repliedForums.length,
    forumGradedCount: forumScores.length,
    materialsTotal: materialIds.length,
    materialsAccessed: accessedMaterials.length,
    quizAttemptedCount: quizCount,
    skorPresensi,
    skorDiskusi,
    skorTugas,
    skorUts,
    skorUas,
    progressPercent,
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
      kelas: {
        select: {
          id: true,
          gradingMode: true,
          bobotPresensi: true,
          bobotDiskusi: true,
          bobotTugas: true,
          tutonContributionPercent: true,
          minUasForTuton: true,
          dosen: { select: { userId: true } },
        },
      },
    },
  });
  if (!enrollment) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Enrollment tidak ditemukan');
  }
  if (actorRole === 'dosen' && enrollment.kelas.dosen.userId !== actorUserId) {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Anda bukan dosen pengampu kelas ini');
  }

  const breakdown = await computeStudentClassBreakdown(
    enrollment.kelas.id,
    enrollment.mahasiswa.id,
    enrollment.mahasiswa.userId,
    enrollment.id,
    enrollment.kelas.gradingMode
  );

  const isUt = enrollment.kelas.gradingMode === 'UT_TUTON';
  const utCalc = isUt
    ? calculateUtTutonBreakdown({
        presensi: breakdown.skorPresensi,
        diskusi: breakdown.skorDiskusi,
        tugas: breakdown.skorTugas,
        uas: breakdown.skorUas,
        bobotPresensi: enrollment.kelas.bobotPresensi,
        bobotDiskusi: enrollment.kelas.bobotDiskusi,
        bobotTugas: enrollment.kelas.bobotTugas,
        tutonContributionPercent: enrollment.kelas.tutonContributionPercent,
        minUasForTuton: enrollment.kelas.minUasForTuton,
      })
    : null;

  return {
    grading_mode: enrollment.kelas.gradingMode,
    skor_presensi: breakdown.skorPresensi,
    skor_diskusi: breakdown.skorDiskusi,
    skor_tugas: breakdown.skorTugas,
    skor_tuton: utCalc?.skorTuton ?? 0,
    skor_uts: breakdown.skorUts,
    skor_uas: breakdown.skorUas,
    uas_threshold_met: utCalc?.uasThresholdMet ?? true,
    effective_tuton_weight: utCalc?.effectiveTutonWeight ?? 0,
    total_tugas: breakdown.totalTugas,
    graded_tugas_count: breakdown.gradedTugasCount,
    forum_graded_count: breakdown.forumGradedCount,
    aktivitas_summary: {
      forum_sesi_replied: breakdown.forumSesiReplied,
      forum_sesi_total: breakdown.forumSesiTotal,
      materials_accessed: breakdown.materialsAccessed,
      materials_total: breakdown.materialsTotal,
    },
  };
}

export async function getStudentClassGradingSummary(kelasId: string, actorUserId: string) {
  const mhs = await prisma.mahasiswaProfile.findUnique({
    where: { userId: actorUserId },
    select: { id: true },
  });
  if (!mhs) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil mahasiswa tidak ditemukan');
  }

  const enrollment = await prisma.enrollment.findUnique({
    where: { mahasiswaId_kelasId: { mahasiswaId: mhs.id, kelasId } },
    include: {
      kelas: {
        select: {
          id: true,
          namaKelas: true,
          gradingMode: true,
          bobotPresensi: true,
          bobotDiskusi: true,
          bobotTugas: true,
          bobotUts: true,
          bobotUas: true,
          tutonContributionPercent: true,
          minUasForTuton: true,
          mataKuliah: { select: { kodeMk: true, namaMk: true, sks: true } },
        },
      },
      nilaiAkhir: true,
    },
  });

  if (!enrollment || enrollment.status !== 'approved') {
    throw new AppError(
      403,
      ERROR_CODES.ENROLLMENT_REQUIRED,
      'Anda tidak terdaftar aktif pada kelas ini'
    );
  }

  const [breakdown, policy] = await Promise.all([
    computeStudentClassBreakdown(
      kelasId,
      mhs.id,
      actorUserId,
      enrollment.id,
      enrollment.kelas.gradingMode
    ),
    prisma.academicPolicy.findFirst({ where: { isDefault: true } }),
  ]);

  const weights = {
    bobotPresensi: enrollment.kelas.bobotPresensi,
    bobotTugas: enrollment.kelas.bobotTugas,
    bobotUts: enrollment.kelas.bobotUts,
    bobotUas: enrollment.kelas.bobotUas,
  };
  const isUt = enrollment.kelas.gradingMode === 'UT_TUTON';
  const utCalc = isUt
    ? calculateUtTutonBreakdown({
        presensi: breakdown.skorPresensi,
        diskusi: breakdown.skorDiskusi,
        tugas: breakdown.skorTugas,
        uas: breakdown.skorUas,
        bobotPresensi: enrollment.kelas.bobotPresensi,
        bobotDiskusi: enrollment.kelas.bobotDiskusi,
        bobotTugas: enrollment.kelas.bobotTugas,
        tutonContributionPercent: enrollment.kelas.tutonContributionPercent,
        minUasForTuton: enrollment.kelas.minUasForTuton,
      })
    : null;

  const estimatedTotal = utCalc
    ? utCalc.skorTotal
    : calculateWeightedScore(
        {
          presensi: breakdown.skorPresensi,
          tugas: breakdown.skorTugas,
          uts: breakdown.skorUts,
          uas: breakdown.skorUas,
        },
        weights
      );
  const scale = (policy?.gradingScaleJson as GradeScaleEntry[] | null) ?? DEFAULT_SCALE;
  const estimatedGrade = mapScoreToGrade(estimatedTotal, scale);

  return {
    grading_mode: enrollment.kelas.gradingMode,
    tuton_contribution_percent: enrollment.kelas.tutonContributionPercent,
    min_uas_for_tuton: enrollment.kelas.minUasForTuton,
    skor_diskusi: breakdown.skorDiskusi,
    skor_tuton: utCalc?.skorTuton ?? 0,
    uas_threshold_met: utCalc?.uasThresholdMet ?? true,
    effective_tuton_weight: utCalc?.effectiveTutonWeight ?? 0,
    kelas: {
      id: enrollment.kelas.id,
      nama_kelas: enrollment.kelas.namaKelas,
      kode_mk: enrollment.kelas.mataKuliah.kodeMk,
      nama_mk: enrollment.kelas.mataKuliah.namaMk,
      sks: enrollment.kelas.mataKuliah.sks,
    },
    weights: {
      presensi:
        isUt &&
        enrollment.kelas.bobotDiskusi > 0 &&
        weights.bobotPresensi + enrollment.kelas.bobotDiskusi + weights.bobotTugas === 100
          ? weights.bobotPresensi
          : isUt
            ? 20
            : weights.bobotPresensi,
      diskusi:
        isUt &&
        enrollment.kelas.bobotDiskusi > 0 &&
        weights.bobotPresensi + enrollment.kelas.bobotDiskusi + weights.bobotTugas === 100
          ? enrollment.kelas.bobotDiskusi
          : isUt
            ? 30
            : enrollment.kelas.bobotDiskusi,
      tugas:
        isUt &&
        enrollment.kelas.bobotDiskusi > 0 &&
        weights.bobotPresensi + enrollment.kelas.bobotDiskusi + weights.bobotTugas === 100
          ? weights.bobotTugas
          : isUt
            ? 50
            : weights.bobotTugas,
      uts: isUt ? 0 : weights.bobotUts,
      uas: isUt ? 100 - (utCalc?.effectiveTutonWeight ?? 30) : weights.bobotUas,
    },
    attendance: {
      hadir_count: breakdown.attendedSesi,
      total_sesi_wajib: breakdown.totalSesi,
      percent: breakdown.skorPresensi,
    },
    materials: {
      accessed_count: breakdown.materialsAccessed,
      total_materials: breakdown.materialsTotal,
    },
    discussions: {
      replied_count: breakdown.forumSesiReplied,
      graded_count: breakdown.forumGradedCount,
      total_forum_sesi: breakdown.forumSesiTotal,
      avg_score: breakdown.skorDiskusi,
    },
    tugas: {
      submitted_count: breakdown.submittedTugasCount,
      graded_count: breakdown.gradedTugasCount,
      total_tugas: breakdown.totalTugas,
      avg_score: breakdown.skorTugas,
    },
    exams: {
      uts_score: breakdown.skorUts,
      uas_score: breakdown.skorUas,
      quiz_attempted_count: breakdown.quizAttemptedCount,
    },
    progress_percent: breakdown.progressPercent,
    progres_sementara: {
      skor_total: estimatedTotal,
      nilai_huruf: estimatedGrade.nilaiHuruf,
      bobot_mutu: estimatedGrade.bobotMutu,
      is_lulus: estimatedGrade.isLulus,
    },
    nilai_akhir: enrollment.nilaiAkhir
      ? {
          id: enrollment.nilaiAkhir.id,
          skor_presensi: Number(enrollment.nilaiAkhir.skorPresensi),
          skor_diskusi: Number(enrollment.nilaiAkhir.skorDiskusi),
          skor_tugas: Number(enrollment.nilaiAkhir.skorTugas),
          skor_tuton: Number(enrollment.nilaiAkhir.skorTuton),
          skor_uts: Number(enrollment.nilaiAkhir.skorUts),
          skor_uas: Number(enrollment.nilaiAkhir.skorUas),
          skor_total: Number(enrollment.nilaiAkhir.skorTotal),
          nilai_huruf: enrollment.nilaiAkhir.nilaiHuruf,
          bobot_mutu: Number(enrollment.nilaiAkhir.bobotMutu),
          is_lulus: enrollment.nilaiAkhir.isLulus,
          is_finalized: enrollment.nilaiAkhir.isFinalized,
          finalized_at: enrollment.nilaiAkhir.finalizedAt,
        }
      : null,
  };
}

