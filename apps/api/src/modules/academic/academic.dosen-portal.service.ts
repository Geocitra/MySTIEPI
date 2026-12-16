import { ERROR_CODES } from '@mystiepi/shared';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../shared/errors/AppError.js';

export async function listDosenAdvisees(actorUserId: string) {
  const dosen = await prisma.dosenProfile.findUnique({
    where: { userId: actorUserId },
    select: { id: true },
  });
  if (!dosen) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil dosen tidak ditemukan');
  }

  const advisees = await prisma.mahasiswaProfile.findMany({
    where: { dosenPaId: dosen.id },
    select: {
      id: true,
      userId: true,
      nim: true,
      angkatan: true,
      statusAkademik: true,
      user: { select: { namaLengkap: true, email: true } },
      prodi: { select: { kodeProdi: true, namaProdi: true, jenjang: true } },
      enrollments: {
        select: {
          id: true,
          status: true,
          enrolledAt: true,
          kelas: {
            select: {
              id: true,
              namaKelas: true,
              mataKuliah: { select: { kodeMk: true, namaMk: true, sks: true } },
              tahunAkademik: { select: { kode: true, nama: true, isActive: true } },
            },
          },
        },
        orderBy: { enrolledAt: 'desc' },
      },
    },
    orderBy: { nim: 'asc' },
  });

  const adviseeUserIds = advisees.map((a) => a.userId);
  const pendingTuitionBills =
    adviseeUserIds.length > 0
      ? await prisma.transaction.findMany({
          where: {
            userId: { in: adviseeUserIds },
            itemType: 'TUITION',
            status: 'pending',
          },
          select: { userId: true, amount: true, dueDate: true },
          orderBy: { dueDate: 'asc' },
        })
      : [];

  const now = new Date();
  const summaryMap = new Map<
    string,
    {
      pending_count: number;
      overdue_count: number;
      total_pending_amount: number;
      next_due_date: string | null;
    }
  >();

  for (const bill of pendingTuitionBills) {
    if (!bill.userId) continue;
    const prev = summaryMap.get(bill.userId) ?? {
      pending_count: 0,
      overdue_count: 0,
      total_pending_amount: 0,
      next_due_date: null,
    };
    const isOverdue = Boolean(bill.dueDate && bill.dueDate < now);
    const dueIso = bill.dueDate ? bill.dueDate.toISOString() : null;
    summaryMap.set(bill.userId, {
      pending_count: prev.pending_count + 1,
      overdue_count: prev.overdue_count + (isOverdue ? 1 : 0),
      total_pending_amount: prev.total_pending_amount + Number(bill.amount),
      next_due_date: prev.next_due_date ?? dueIso,
    });
  }

  const adviseeIds = advisees.map((a) => a.id);
  const finalizedGrades =
    adviseeIds.length > 0
      ? await prisma.nilaiAkhir.findMany({
          where: {
            isFinalized: true,
            enrollment: { mahasiswaId: { in: adviseeIds } },
          },
          select: {
            bobotMutu: true,
            isLulus: true,
            enrollment: {
              select: {
                mahasiswaId: true,
                kelas: { select: { mataKuliah: { select: { sks: true } } } },
              },
            },
          },
        })
      : [];

  const academicMap = new Map<string, { sksLulus: number; totalSks: number; totalBobotSks: number }>();
  for (const g of finalizedGrades) {
    const mhsId = g.enrollment.mahasiswaId;
    const sks = g.enrollment.kelas.mataKuliah.sks;
    const prev = academicMap.get(mhsId) ?? { sksLulus: 0, totalSks: 0, totalBobotSks: 0 };
    academicMap.set(mhsId, {
      sksLulus: prev.sksLulus + (g.isLulus ? sks : 0),
      totalSks: prev.totalSks + sks,
      totalBobotSks: prev.totalBobotSks + Number(g.bobotMutu) * sks,
    });
  }

  return advisees.map(({ userId, ...rest }) => {
    const acad = academicMap.get(rest.id);
    return {
      ...rest,
      academic_summary: {
        total_sks_lulus: acad?.sksLulus ?? 0,
        ipk: acad && acad.totalSks > 0 ? Number((acad.totalBobotSks / acad.totalSks).toFixed(2)) : 0,
      },
      tuition_summary: summaryMap.get(userId) ?? {
        pending_count: 0,
        overdue_count: 0,
        total_pending_amount: 0,
        next_due_date: null,
      },
    };
  });
}


export async function getDosenOverview(actorUserId: string) {
  const dosen = await prisma.dosenProfile.findUnique({
    where: { userId: actorUserId },
    select: { id: true, nidn: true },
  });
  if (!dosen) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Profil dosen tidak ditemukan');
  }

  const [
    draftKrsAdviseesCount,
    submittedTugasCount,
    pendingDispensasiCount,
    sesiWithoutBapCount,
    activeClasses,
    pendingSubmissions,
    pendingDispensations,
  ] = await Promise.all([
    prisma.enrollment.count({
      where: { status: 'draft', mahasiswa: { dosenPaId: dosen.id } },
    }),
    prisma.tugasSubmission.count({
      where: { status: 'submitted', tugas: { kelas: { dosenId: dosen.id } } },
    }),
    prisma.izinDispensasi.count({
      where: { status: 'pending', kelas: { dosenId: dosen.id } },
    }),
    prisma.sesiKuliah.count({
      where: {
        bapRecordedAt: null,
        pertemuanKe: { gte: 1 },
        kelas: { dosenId: dosen.id, isActive: true },
      },
    }),
    prisma.kelasKuliah.findMany({
      where: { dosenId: dosen.id, isActive: true },
      select: {
        id: true,
        namaKelas: true,
        hari: true,
        jamMulai: true,
        jamSelesai: true,
        lokasi: true,
        metodePembelajaran: true,
        mataKuliah: { select: { kodeMk: true, namaMk: true, sks: true } },
        tahunAkademik: { select: { kode: true, nama: true } },
        _count: { select: { enrollments: { where: { status: 'approved' } } } },
        sesiKuliahs: { select: { id: true, pertemuanKe: true, bapRecordedAt: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.tugasSubmission.findMany({
      where: { status: 'submitted', tugas: { kelas: { dosenId: dosen.id } } },
      select: {
        id: true,
        submittedAt: true,
        mahasiswa: { select: { nim: true, user: { select: { namaLengkap: true } } } },
        tugas: {
          select: {
            id: true,
            judul: true,
            kelasId: true,
            kelas: { select: { mataKuliah: { select: { kodeMk: true } } } },
          },
        },
      },
      orderBy: { submittedAt: 'asc' },
      take: 5,
    }),
    prisma.izinDispensasi.findMany({
      where: { status: 'pending', kelas: { dosenId: dosen.id } },
      select: {
        id: true,
        jenis: true,
        targetType: true,
        createdAt: true,
        kelasId: true,
        mahasiswa: { select: { nim: true, user: { select: { namaLengkap: true } } } },
        kelas: { select: { mataKuliah: { select: { kodeMk: true, namaMk: true } } } },
      },
      orderBy: { createdAt: 'asc' },
      take: 5,
    }),
  ]);

  return {
    draft_krs_advisees_count: draftKrsAdviseesCount,
    submitted_tugas_count: submittedTugasCount,
    pending_dispensasi_count: pendingDispensasiCount,
    sesi_without_bap_count: sesiWithoutBapCount,
    active_classes: activeClasses.map((c) => {
      const mandatorySesis = c.sesiKuliahs.filter((s) => s.pertemuanKe >= 1);
      const bapFilledCount = mandatorySesis.filter((s) => Boolean(s.bapRecordedAt)).length;
      return {
        id: c.id,
        nama_kelas: c.namaKelas,
        kode_mk: c.mataKuliah.kodeMk,
        nama_mk: c.mataKuliah.namaMk,
        sks: c.mataKuliah.sks,
        tahun_akademik: c.tahunAkademik.nama,
        hari: c.hari,
        jam: c.jamMulai && c.jamSelesai ? `${c.jamMulai} - ${c.jamSelesai}` : null,
        lokasi: c.lokasi,
        metode: c.metodePembelajaran,
        enrolled_count: c._count.enrollments,
        total_sesi: c.sesiKuliahs.length,
        bap_filled_count: bapFilledCount,
        mandatory_sesi_count: mandatorySesis.length,
      };
    }),
    pending_submissions: pendingSubmissions.map((s) => ({
      id: s.id,
      kelas_id: s.tugas.kelasId,
      kode_mk: s.tugas.kelas.mataKuliah.kodeMk,
      tugas_judul: s.tugas.judul,
      nim: s.mahasiswa.nim,
      nama_mahasiswa: s.mahasiswa.user.namaLengkap,
      submitted_at: s.submittedAt,
    })),
    pending_dispensations: pendingDispensations.map((d) => ({
      id: d.id,
      kelas_id: d.kelasId,
      kode_mk: d.kelas.mataKuliah.kodeMk,
      jenis: d.jenis,
      target_type: d.targetType,
      nim: d.mahasiswa.nim,
      nama_mahasiswa: d.mahasiswa.user.namaLengkap,
      created_at: d.createdAt,
    })),
  };
}

