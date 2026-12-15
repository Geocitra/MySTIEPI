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
  const { demoPassHash, mhs1UserId, mhs1Id, dosen1UserId } = params;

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

  // 3. Sample LibraryAnnotation (Bookmark & Note) for mhs1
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
}
