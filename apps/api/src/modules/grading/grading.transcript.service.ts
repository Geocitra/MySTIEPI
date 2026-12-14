import { ERROR_CODES } from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';
import { generateLkamPdfBuffer } from '../../shared/utils/pdf.service.js';
import { computeGpaSummary } from './grading.shared.js';

const KATEGORI_CODE_MAP: Record<string, 'I' | 'N' | 'PI'> = {
  INTI: 'I',
  NON_INTI: 'N',
  PILIHAN: 'PI',
};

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

  const [finalizedList, prodiCourses, approvedEnrollments] = await Promise.all([
    prisma.nilaiAkhir.findMany({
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
    }),
    prisma.mataKuliah.findMany({
      where: { prodiId: mhs.prodiId, isActive: true },
      orderBy: [{ semesterPaket: 'asc' }, { kodeMk: 'asc' }],
    }),
    prisma.enrollment.findMany({
      where: { mahasiswaId: mhs.id, status: 'approved' },
      select: {
        id: true,
        kelas: {
          select: {
            mataKuliahId: true,
            tahunAkademik: { select: { kode: true, nama: true } },
          },
        },
        nilaiAkhir: {
          select: {
            isFinalized: true,
            skorTotal: true,
            nilaiHuruf: true,
            bobotMutu: true,
            isLulus: true,
          },
        },
      },
    }),
  ]);

  const uniqueFinalizedByMk = new Map<
    string,
    { sks: number; bobotMutu: number; isLulus: boolean }
  >();
  for (const n of finalizedList) {
    const mkId = n.enrollment.kelas.mataKuliahId;
    const candidate = {
      sks: n.snapshotSks ?? 0,
      bobotMutu: Number(n.bobotMutu),
      isLulus: n.isLulus,
    };
    const prev = uniqueFinalizedByMk.get(mkId);
    if (
      !prev ||
      (!prev.isLulus && candidate.isLulus) ||
      (prev.isLulus === candidate.isLulus && candidate.bobotMutu >= prev.bobotMutu)
    ) {
      uniqueFinalizedByMk.set(mkId, candidate);
    }
  }
  const summary = computeGpaSummary(Array.from(uniqueFinalizedByMk.values()));

  // Best finalized & in-progress resolution per MataKuliah in curriculum
  type ResolvedCourseGrade = {
    nilai_huruf: string;
    bobot_mutu: number;
    skor_total: number;
    is_lulus: boolean;
    tahun_akademik: string;
  };
  const bestGradeByMk = new Map<string, ResolvedCourseGrade>();
  const ongoingByMk = new Set<string>();

  for (const enr of approvedEnrollments) {
    const mkId = enr.kelas.mataKuliahId;
    if (!enr.nilaiAkhir || !enr.nilaiAkhir.isFinalized) {
      ongoingByMk.add(mkId);
      continue;
    }
    const candidate: ResolvedCourseGrade = {
      nilai_huruf: enr.nilaiAkhir.nilaiHuruf,
      bobot_mutu: Number(enr.nilaiAkhir.bobotMutu),
      skor_total: Number(enr.nilaiAkhir.skorTotal),
      is_lulus: enr.nilaiAkhir.isLulus,
      tahun_akademik: enr.kelas.tahunAkademik.nama,
    };
    const prev = bestGradeByMk.get(mkId);
    if (
      !prev ||
      (!prev.is_lulus && candidate.is_lulus) ||
      (prev.is_lulus === candidate.is_lulus && candidate.bobot_mutu >= prev.bobot_mutu)
    ) {
      bestGradeByMk.set(mkId, candidate);
    }
  }

  const semesters = Array.from({ length: 8 }, (_, idx) => {
    const semNo = idx + 1;
    const semCourses = prodiCourses
      .filter((mk) => mk.semesterPaket === semNo)
      .map((mk) => {
        const grade = bestGradeByMk.get(mk.id) ?? null;
        const mutu = grade ? Number((mk.sks * grade.bobot_mutu).toFixed(2)) : 0;
        return {
          mata_kuliah_id: mk.id,
          kode_mk: mk.kodeMk,
          nama_mk: mk.namaMk,
          sks: mk.sks,
          kategori_mk: mk.kategoriMk,
          status_mk: KATEGORI_CODE_MAP[mk.kategoriMk] ?? 'I',
          has_double_star: Boolean(mk.kodeSetaraLama),
          kode_setara_lama: mk.kodeSetaraLama,
          nilai_huruf: grade?.nilai_huruf ?? null,
          bobot_mutu: grade?.bobot_mutu ?? null,
          mutu,
          ket: (grade?.is_lulus ? 'LL' : 'BL') as 'LL' | 'BL',
          masa_ujian: grade?.tahun_akademik ?? null,
          in_progress: ongoingByMk.has(mk.id) && !grade,
        };
      });

    return {
      semester: semNo,
      total_sks: semCourses.reduce((s, c) => s + c.sks, 0),
      sks_lulus: semCourses.reduce((s, c) => s + (c.ket === 'LL' ? c.sks : 0), 0),
      total_mutu: Number(semCourses.reduce((s, c) => s + c.mutu, 0).toFixed(2)),
      courses: semCourses,
    };
  });

  const uniqueFinalizedCourses = Array.from(bestGradeByMk.entries());
  const sksByUniqueMk = new Map(prodiCourses.map((m) => [m.id, m.sks]));
  const sksLulusUnik = uniqueFinalizedCourses.reduce(
    (s, [mkId, g]) => s + (g.is_lulus ? (sksByUniqueMk.get(mkId) ?? 0) : 0),
    0
  );
  const sksBelumLulusKurikulum = prodiCourses.reduce(
    (s, mk) => s + (bestGradeByMk.get(mk.id)?.is_lulus ? 0 : mk.sks),
    0
  );
  const curriculumTotalSks = prodiCourses.reduce((s, mk) => s + mk.sks, 0);
  const minSksTarget =
    mhs.prodi.jenjang === 'D3' ? 110 : mhs.prodi.jenjang === 'S2' ? 36 : 144;
  const effectiveTargetSks = Math.max(minSksTarget, curriculumTotalSks);
  const sksSisaDitempuh = Math.max(0, effectiveTargetSks - sksLulusUnik - mhs.sksAlihKredit);

  const seven_row_summary = [
    { no: 1, label: 'Jumlah SKS yang diambil / terdaftar (Tempuh)', value: summary.total_sks_diambil },
    { no: 2, label: 'Jumlah SKS yang telah lulus (LL)', value: summary.total_sks_lulus },
    {
      no: 3,
      label: 'Jumlah SKS belum lulus pada kurikulum (BL)',
      value: curriculumTotalSks > 0 ? sksBelumLulusKurikulum : summary.total_sks_diambil - summary.total_sks_lulus,
    },
    { no: 4, label: 'Jumlah SKS alih kredit / RPL diakui', value: mhs.sksAlihKredit },
    { no: 5, label: 'Sisa SKS menuju target kelulusan', value: sksSisaDitempuh },
    { no: 6, label: 'Total nilai mutu (∑ SKS × Bobot)', value: summary.total_mutu.toFixed(2) },
    {
      no: 7,
      label: 'Indeks Prestasi Kumulatif (IPK)',
      value: summary.ipk.toFixed(2),
      note: `${summary.total_mutu.toFixed(2)} ÷ ${summary.total_sks_diambil || 1} = ${summary.ipk.toFixed(2)}`,
    },
  ];

  return {
    mahasiswa: {
      nim: mhs.nim,
      nama_lengkap: mhs.user.namaLengkap,
      prodi: mhs.prodi,
      angkatan: mhs.angkatan,
      status_akademik: mhs.statusAkademik,
      sks_alih_kredit: mhs.sksAlihKredit,
    },
    summary,
    semesters,
    seven_row_summary,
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
      total_mutu: gpa.total_mutu,
      total_mk_diambil: grades.length,
    },
    grades,
  };
}


export async function getGraduationReadiness(userId: string) {
  const [lkam, activeCertificates, pendingTuition] = await Promise.all([
    getMyLkam(userId),
    prisma.certificate.findMany({
      where: {
        userId,
        status: 'active',
        skema: { isCountedForGraduation: true },
      },
      select: {
        nomorSertifikat: true,
        certificateType: true,
        skema: { select: { namaSkema: true } },
      },
    }),
    prisma.transaction.findMany({
      where: { userId, itemType: 'TUITION', status: 'pending' },
      select: { id: true, orderId: true, billingTitle: true, amount: true, dueDate: true },
    }),
  ]);

  const jenjang = lkam.mahasiswa?.prodi?.jenjang ?? 'S1';
  const minSksRequired = jenjang === 'D3' ? 110 : jenjang === 'S2' ? 36 : 144;
  const minIpkRequired = 2.0;
  const minCertificatesRequired = 2;

  // Determine unresolved failing courses & deduplicate passed SKS across retakes + Alih Kredit
  const coursePassedMap = new Map<
    string,
    { passed: boolean; latestLetter: string; namaMk: string; sks: number }
  >();
  for (const row of lkam.transkrip) {
    const courseKey = row.kode_mk ?? row.nama_mk ?? 'UNKNOWN';
    const prev = coursePassedMap.get(courseKey);
    coursePassedMap.set(courseKey, {
      passed: Boolean(prev?.passed || row.is_lulus),
      latestLetter: row.nilai_huruf,
      namaMk: row.nama_mk ?? courseKey,
      sks: Math.max(prev?.sks ?? 0, row.sks ?? 0),
    });
  }
  const unresolvedFailingCourses = Array.from(coursePassedMap.entries())
    .filter(([, info]) => !info.passed)
    .map(([kode_mk, info]) => ({
      kode_mk,
      nama_mk: info.namaMk,
      nilai_huruf: info.latestLetter,
    }));

  const uniquePassedSks = Array.from(coursePassedMap.values())
    .filter((info) => info.passed)
    .reduce((sum, info) => sum + info.sks, 0);
  const alihKreditSks = lkam.mahasiswa?.sks_alih_kredit ?? 0;
  const effectiveSksCompleted = uniquePassedSks + alihKreditSks;

  const sksMet = effectiveSksCompleted >= minSksRequired;
  const ipkMet = lkam.summary.ipk >= minIpkRequired;
  const noFailingGrades = unresolvedFailingCourses.length === 0;
  const fourAssetsMet = activeCertificates.length >= minCertificatesRequired;
  const tuitionClear = pendingTuition.length === 0;

  const blockingReasons: string[] = [];
  if (!sksMet) {
    blockingReasons.push(
      alihKreditSks > 0
        ? `Total SKS lulus (${uniquePassedSks} MK + ${alihKreditSks} Alih Kredit = ${effectiveSksCompleted}) di bawah syarat minimal ${minSksRequired} SKS (${jenjang}).`
        : `Total SKS lulus baru ${effectiveSksCompleted} dari syarat minimal ${minSksRequired} SKS (${jenjang}).`
    );
  }
  if (!ipkMet) {
    blockingReasons.push(
      `IPK saat ini ${lkam.summary.ipk.toFixed(2)} masih di bawah batas minimal ${minIpkRequired.toFixed(2)}.`
    );
  }
  if (!noFailingGrades) {
    blockingReasons.push(
      `Terdapat ${unresolvedFailingCourses.length} mata kuliah belum lulus (${unresolvedFailingCourses.map((c) => `${c.kode_mk}: ${c.nilai_huruf}`).join(', ')}).`
    );
  }
  if (!fourAssetsMet) {
    blockingReasons.push(
      `Sertifikat wajib Four Assets terkumpul ${activeCertificates.length}/${minCertificatesRequired} sertifikat.`
    );
  }
  if (!tuitionClear) {
    blockingReasons.push(
      `Masih terdapat ${pendingTuition.length} tagihan SPP/UKT (TUITION) berstatus pending.`
    );
  }

  return {
    eligible_for_graduation:
      sksMet && ipkMet && noFailingGrades && fourAssetsMet && tuitionClear,
    mahasiswa: lkam.mahasiswa,
    criteria: {
      sks: {
        met: sksMet,
        current: effectiveSksCompleted,
        required: minSksRequired,
      },
      ipk: {
        met: ipkMet,
        current: lkam.summary.ipk,
        required: minIpkRequired,
      },
      no_failing_grades: {
        met: noFailingGrades,
        unresolved_courses: unresolvedFailingCourses,
      },
      four_assets_certificates: {
        met: fourAssetsMet,
        current: activeCertificates.length,
        required: minCertificatesRequired,
        certificates: activeCertificates.map((c) => ({
          nomor_sertifikat: c.nomorSertifikat,
          nama_skema: c.skema.namaSkema,
          certificate_type: c.certificateType,
        })),
      },
      tuition_clear: {
        met: tuitionClear,
        pending_count: pendingTuition.length,
      },
    },
    blocking_reasons: blockingReasons,
  };
}

export async function getMyLkamPdfBuffer(
  userId: string
): Promise<{ filename: string; buffer: Buffer }> {
  const [lkam, readiness] = await Promise.all([
    getMyLkam(userId),
    getGraduationReadiness(userId),
  ]);

  const rows = lkam.transkrip.map((r) => ({
    kode_mk: r.kode_mk ?? '-',
    nama_mk: r.nama_mk ?? '-',
    sks: r.sks ?? 0,
    tahun_akademik: r.tahun_akademik,
    skor_total: r.skor_total,
    nilai_huruf: r.nilai_huruf,
    bobot_mutu: r.bobot_mutu,
    is_lulus: r.is_lulus,
  }));
  const totalMutu = rows.reduce((sum, r) => sum + r.sks * r.bobot_mutu, 0);
  const buffer = await generateLkamPdfBuffer({
    nim: lkam.mahasiswa.nim,
    namaLengkap: lkam.mahasiswa.nama_lengkap,
    prodi: `${lkam.mahasiswa.prodi.jenjang} ${lkam.mahasiswa.prodi.namaProdi}`,
    angkatan: lkam.mahasiswa.angkatan,
    statusAkademik: lkam.mahasiswa.status_akademik,
    sksAlihKredit: lkam.mahasiswa.sks_alih_kredit,
    ipk: lkam.summary.ipk,
    totalSksLulus: lkam.summary.total_sks_lulus,
    totalSksDiambil: lkam.summary.total_sks_diambil,
    totalMutu: Number(totalMutu.toFixed(2)),
    graduationEligible: readiness.eligible_for_graduation,
    transkrip: rows,
    semesters: lkam.semesters.filter((s) => s.courses.length > 0),
    sevenRowSummary: lkam.seven_row_summary,
  });

  return {
    filename: `LKAM-${lkam.mahasiswa.nim}.pdf`,
    buffer,
  };
}
