import type { PrismaClient } from '@prisma/client';

export async function seedTutorialExtras(
  prisma: PrismaClient,
  params: {
    demoPassHash: string;
    mhs1UserId: string;
    mhs1Id: string;
    dosen1UserId: string;
  }
): Promise<void> {
  const { mhs1UserId, mhs1Id, dosen1UserId } = params;

  // 1. Sample Video Pembelajaran (YouTube Embed) & Rescheduled Session + Override Reason
  const firstClass = await prisma.kelasKuliah.findFirst({
    where: { dosen: { userId: dosen1UserId }, isActive: true },
    include: {
      sesiKuliahs: { orderBy: { pertemuanKe: 'asc' } },
    },
  });

  if (firstClass) {
    const sesi1 = firstClass.sesiKuliahs.find((s) => s.pertemuanKe === 1);
    const sesi2 = firstClass.sesiKuliahs.find((s) => s.pertemuanKe === 2);

    if (sesi1) {
      const existingVideo = await prisma.bahanAjar.findFirst({
        where: { sesiId: sesi1.id, tipe: 'video' },
      });
      if (!existingVideo) {
        await prisma.bahanAjar.create({
          data: {
            mataKuliahId: firstClass.mataKuliahId,
            sesiId: sesi1.id,
            judul: 'Video Pembelajaran: Pengantar Manajemen Strategis',
            tipe: 'video',
            fileUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
            isLibraryMaster: false,
            uploadedById: dosen1UserId,
          },
        });
      }

      await prisma.presensi.upsert({
        where: { sesiId_mahasiswaId: { sesiId: sesi1.id, mahasiswaId: mhs1Id } },
        update: {
          status: 'hadir',
          sumber: 'manual_dosen',
          overrideReason: 'Hadir fisik di kelas, kendala sinyal HP saat scan',
          overriddenById: dosen1UserId,
        },
        create: {
          sesiId: sesi1.id,
          mahasiswaId: mhs1Id,
          status: 'hadir',
          sumber: 'manual_dosen',
          lateMinutes: 0,
          overrideReason: 'Hadir fisik di kelas, kendala sinyal HP saat scan',
          overriddenById: dosen1UserId,
        },
      });
    }

    if (sesi2 && !sesi2.isRescheduled) {
      const now = new Date();
      const nextUnlock = new Date(now.getTime() + 2 * 86400_000);
      const nextLock = new Date(nextUnlock.getTime() + 2 * 3600_000);
      await prisma.sesiKuliah.update({
        where: { id: sesi2.id },
        data: {
          originalUnlockAt: sesi2.unlockAt ?? now,
          unlockAt: nextUnlock,
          lockAt: nextLock,
          isRescheduled: true,
          rescheduledAt: now,
          rescheduleReason: 'Dosen mengikuti rapat akreditasi prodi pukul 08:20 WIB',
          attendanceGateMode: 'lecturer_manual',
        },
      });
    }
  }

  // 2. Sample LibraryAnnotation (Bookmark & Note) for mhs1
  const existingAnnot = await prisma.libraryAnnotation.findFirst({
    where: { userId: mhs1UserId, bookKey: 'geopolitik-global.pdf' },
  });
  if (!existingAnnot) {
    await prisma.libraryAnnotation.createMany({
      data: [
        {
          userId: mhs1UserId,
          bookKey: 'geopolitik-global.pdf',
          pageNumber: 2,
          kind: 'BOOKMARK',
          noteText: 'Bab 1: Konsep Dasar Geopolitik',
        },
        {
          userId: mhs1UserId,
          bookKey: 'geopolitik-global.pdf',
          pageNumber: 3,
          kind: 'NOTE',
          noteText: 'Poin penting untuk bahan diskusi Sesi 2 Tuton.',
        },
      ],
    });
  }

  // 3. Sample PMB Period & 4 Pendaftar Demo untuk Portal Admin Akademik
  const activeTa = await prisma.tahunAkademik.findFirst({
    where: { isActive: true },
    orderBy: { createdAt: 'desc' },
  });
  const prodiList = await prisma.programStudi.findMany({
    where: { isActive: true },
    orderBy: { kodeProdi: 'asc' },
  });

  if (activeTa && prodiList.length > 0) {
    const prodi1 = prodiList[0];
    const prodi2 = prodiList[1] ?? prodiList[0];
    const now = new Date();
    let period = await prisma.pmbPeriod.findFirst({
      where: { tahunAkademikId: activeTa.id, isActive: true },
    });
    if (!period) {
      period = await prisma.pmbPeriod.create({
        data: {
          tahunAkademikId: activeTa.id,
          namaGelombang: 'Gelombang 1 — TA 2026/2027',
          jalur: 'reguler',
          biayaPendaftaran: 250000,
          biayaDaftarUlang: 1500000,
          requiresCbt: true,
          openAt: new Date(now.getTime() - 7 * 86400_000),
          closeAt: new Date(now.getTime() + 60 * 86400_000),
          isActive: true,
        },
      });
    }

    const demoApplicants = [
      {
        noPendaftaran: 'PMB-2026-0001',
        namaLengkap: 'Nadia Safitri',
        email: 'nadia.pmb@example.com',
        noHp: '081270009001',
        nik: '1371015001010001',
        prodiPilihan1Id: prodi1.id,
        prodiPilihan2Id: prodi2.id,
        status: 'selection_test' as const,
        cbtScore: null,
        isRpl: false,
      },
      {
        noPendaftaran: 'PMB-2026-0002',
        namaLengkap: 'Fajar Ramadhan',
        email: 'fajar.pmb@example.com',
        noHp: '081270009002',
        nik: '1371015001010002',
        prodiPilihan1Id: prodi2.id,
        prodiPilihan2Id: prodi1.id,
        status: 'verified' as const,
        cbtScore: 78,
        isRpl: false,
      },
      {
        noPendaftaran: 'PMB-2026-0003',
        namaLengkap: 'Rina Kusuma Dewi',
        email: 'rina.pmb@example.com',
        noHp: '081270009003',
        nik: '1371015001010003',
        prodiPilihan1Id: prodi1.id,
        prodiPilihan2Id: null,
        status: 'passed' as const,
        cbtScore: 86,
        isRpl: true,
      },
      {
        noPendaftaran: 'PMB-2026-0004',
        namaLengkap: 'Dimas Pratama',
        email: 'dimas.pmb@example.com',
        noHp: '081270009004',
        nik: '1371015001010004',
        prodiPilihan1Id: prodi1.id,
        prodiPilihan2Id: prodi2.id,
        status: 're_registered' as const,
        cbtScore: 91,
        isRpl: false,
      },
    ];

    for (const app of demoApplicants) {
      await prisma.pmbApplicant.upsert({
        where: { noPendaftaran: app.noPendaftaran },
        update: {},
        create: {
          ...app,
          periodId: period.id,
          asalSekolah: 'SMA Negeri 1 Padang',
          ktpUrl: '/uploads/demo/ktp-pmb.pdf',
          ijazahUrl: '/uploads/demo/ijazah-pmb.pdf',
          pasFotoUrl: '/uploads/demo/foto-pmb.jpg',
        },
      });
    }
  }
}
