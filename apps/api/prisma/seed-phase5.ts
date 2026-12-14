import fs from 'node:fs/promises';
import path from 'node:path';
import type { MataKuliahCategory, PrismaClient } from '@prisma/client';

export interface SeedPhase5Context {
  prodiMnjId: string;
  prodiAktId: string;
  prodiPkdId: string;
  tahunAkademikId: string;
  adminAkademikId: string;
  mhs2UserId: string;
  publicDocsDir: string;
  buildMinimalPdf: (title: string) => Buffer;
}

interface CurriculumCourseSeed {
  kodeMk: string;
  namaMk: string;
  sks: number;
  semesterPaket: number;
  prodiId: string;
  kategoriMk: MataKuliahCategory;
  kodeSetaraLama: string | null;
  kodeWaktuUjian: string;
}

interface BmpBookSeed {
  kodeBahanAjar: string;
  judul: string;
  deskripsi: string;
  edisi: string;
  jumlahModul: number;
  isbn: string;
  filename: string;
  tinjauanUrl: string;
  daftarIsiUrl: string;
  mataKuliahCodes: string[];
}

export async function seedPhase5UtCurriculum(
  prisma: PrismaClient,
  ctx: SeedPhase5Context
): Promise<{ coursesUpserted: number; bmpLinked: number }> {
  // 1. Enrich existing seeded courses + populate full 8-semester curriculum for S1 Manajemen & S1 Akuntansi
  const courses: CurriculumCourseSeed[] = [
    // --- Existing 6 core courses (enrichment only: preserve sks/semesterPaket) ---
    {
      kodeMk: 'MNJ101',
      namaMk: 'Manajemen Keuangan & Perbankan',
      sks: 3,
      semesterPaket: 1,
      prodiId: ctx.prodiMnjId,
      kategoriMk: 'INTI',
      kodeSetaraLama: 'EKMA4116',
      kodeWaktuUjian: 'I.1',
    },
    {
      kodeMk: 'MNJ102',
      namaMk: 'Manajemen Pemasaran Digital',
      sks: 3,
      semesterPaket: 1,
      prodiId: ctx.prodiMnjId,
      kategoriMk: 'INTI',
      kodeSetaraLama: 'EKMA4216',
      kodeWaktuUjian: 'I.2',
    },
    {
      kodeMk: 'MNJ201',
      namaMk: 'Kewirausahaan & Business Sandbox',
      sks: 3,
      semesterPaket: 3,
      prodiId: ctx.prodiMnjId,
      kategoriMk: 'INTI',
      kodeSetaraLama: 'EKMA4370',
      kodeWaktuUjian: 'I.3',
    },
    {
      kodeMk: 'AKT101',
      namaMk: 'Pengantar Akuntansi Keuangan',
      sks: 3,
      semesterPaket: 1,
      prodiId: ctx.prodiAktId,
      kategoriMk: 'INTI',
      kodeSetaraLama: 'EKMA4115',
      kodeWaktuUjian: 'II.1',
    },
    {
      kodeMk: 'AKT201',
      namaMk: 'Akuntansi Perbankan & Audit',
      sks: 3,
      semesterPaket: 3,
      prodiId: ctx.prodiAktId,
      kategoriMk: 'INTI',
      kodeSetaraLama: 'EKSI4204',
      kodeWaktuUjian: 'II.2',
    },
    {
      kodeMk: 'PKD101',
      namaMk: 'Operasional Bank, Teller & CS',
      sks: 3,
      semesterPaket: 1,
      prodiId: ctx.prodiPkdId,
      kategoriMk: 'INTI',
      kodeSetaraLama: 'EKMA4215',
      kodeWaktuUjian: 'III.1',
    },

    // --- Full 8-Semester S1 Manajemen ---
    {
      kodeMk: 'MNJ103',
      namaMk: 'Pendidikan Kewarganegaraan & Etika Profesi',
      sks: 2,
      semesterPaket: 1,
      prodiId: ctx.prodiMnjId,
      kategoriMk: 'NON_INTI',
      kodeSetaraLama: 'MKDU4111',
      kodeWaktuUjian: 'I.4',
    },
    {
      kodeMk: 'MNJ202',
      namaMk: 'Pengantar Ekonomi Mikro & Makro',
      sks: 3,
      semesterPaket: 2,
      prodiId: ctx.prodiMnjId,
      kategoriMk: 'INTI',
      kodeSetaraLama: 'ESPA4111',
      kodeWaktuUjian: 'II.3',
    },
    {
      kodeMk: 'MNJ203',
      namaMk: 'Matematika Ekonomi & Bisnis',
      sks: 3,
      semesterPaket: 2,
      prodiId: ctx.prodiMnjId,
      kategoriMk: 'INTI',
      kodeSetaraLama: 'ESPA4122',
      kodeWaktuUjian: 'II.4',
    },
    {
      kodeMk: 'MNJ204',
      namaMk: 'Bahasa Inggris Niaga & Korespondensi',
      sks: 2,
      semesterPaket: 2,
      prodiId: ctx.prodiMnjId,
      kategoriMk: 'NON_INTI',
      kodeSetaraLama: null,
      kodeWaktuUjian: 'II.5',
    },
    {
      kodeMk: 'MNJ302',
      namaMk: 'Statistika Ekonomi & Analisis Data',
      sks: 3,
      semesterPaket: 3,
      prodiId: ctx.prodiMnjId,
      kategoriMk: 'INTI',
      kodeSetaraLama: 'ESPA4123',
      kodeWaktuUjian: 'III.2',
    },
    {
      kodeMk: 'MNJ303',
      namaMk: 'Perilaku Organisasi & Kepemimpinan',
      sks: 3,
      semesterPaket: 3,
      prodiId: ctx.prodiMnjId,
      kategoriMk: 'PILIHAN',
      kodeSetaraLama: null,
      kodeWaktuUjian: 'III.3',
    },
    {
      kodeMk: 'MNJ401',
      namaMk: 'Manajemen Risiko Perbankan & Kepatuhan',
      sks: 3,
      semesterPaket: 4,
      prodiId: ctx.prodiMnjId,
      kategoriMk: 'INTI',
      kodeSetaraLama: 'EMBS4401',
      kodeWaktuUjian: 'III.4',
    },
    {
      kodeMk: 'MNJ402',
      namaMk: 'Manajemen Sumber Daya Manusia',
      sks: 3,
      semesterPaket: 4,
      prodiId: ctx.prodiMnjId,
      kategoriMk: 'INTI',
      kodeSetaraLama: 'EKMA4214',
      kodeWaktuUjian: 'IV.1',
    },
    {
      kodeMk: 'MNJ501',
      namaMk: 'Manajemen Operasional & Layanan Keuangan',
      sks: 3,
      semesterPaket: 5,
      prodiId: ctx.prodiMnjId,
      kategoriMk: 'INTI',
      kodeSetaraLama: null,
      kodeWaktuUjian: 'IV.2',
    },
    {
      kodeMk: 'MNJ502',
      namaMk: 'Sistem Informasi Manajemen & Fintech',
      sks: 3,
      semesterPaket: 5,
      prodiId: ctx.prodiMnjId,
      kategoriMk: 'PILIHAN',
      kodeSetaraLama: null,
      kodeWaktuUjian: 'IV.3',
    },
    {
      kodeMk: 'MNJ601',
      namaMk: 'Manajemen Investasi & Pasar Modal',
      sks: 3,
      semesterPaket: 6,
      prodiId: ctx.prodiMnjId,
      kategoriMk: 'INTI',
      kodeSetaraLama: 'EKSI4203',
      kodeWaktuUjian: 'IV.4',
    },
    {
      kodeMk: 'MNJ602',
      namaMk: 'Studi Kelayakan Bisnis & UMKM',
      sks: 3,
      semesterPaket: 6,
      prodiId: ctx.prodiMnjId,
      kategoriMk: 'PILIHAN',
      kodeSetaraLama: null,
      kodeWaktuUjian: 'I.5',
    },
    {
      kodeMk: 'MNJ701',
      namaMk: 'Manajemen Strategik Perusahaan',
      sks: 3,
      semesterPaket: 7,
      prodiId: ctx.prodiMnjId,
      kategoriMk: 'INTI',
      kodeSetaraLama: 'EKMA4414',
      kodeWaktuUjian: 'II.6',
    },
    {
      kodeMk: 'MNJ702',
      namaMk: 'Metodologi Penelitian Bisnis',
      sks: 3,
      semesterPaket: 7,
      prodiId: ctx.prodiMnjId,
      kategoriMk: 'INTI',
      kodeSetaraLama: null,
      kodeWaktuUjian: 'III.5',
    },
    {
      kodeMk: 'MNJ801',
      namaMk: 'Tugas Akhir Program (TAP) & Magang Perbankan',
      sks: 4,
      semesterPaket: 8,
      prodiId: ctx.prodiMnjId,
      kategoriMk: 'INTI',
      kodeSetaraLama: 'EKMA4500',
      kodeWaktuUjian: 'IV.5',
    },
    {
      kodeMk: 'MNJ802',
      namaMk: 'Karya Ilmiah & Skripsi Manajemen',
      sks: 6,
      semesterPaket: 8,
      prodiId: ctx.prodiMnjId,
      kategoriMk: 'INTI',
      kodeSetaraLama: null,
      kodeWaktuUjian: 'IV.6',
    },

    // --- Full 8-Semester S1 Akuntansi ---
    {
      kodeMk: 'AKT202',
      namaMk: 'Akuntansi Keuangan Menengah I',
      sks: 3,
      semesterPaket: 2,
      prodiId: ctx.prodiAktId,
      kategoriMk: 'INTI',
      kodeSetaraLama: 'EKMA4210',
      kodeWaktuUjian: 'I.6',
    },
    {
      kodeMk: 'AKT401',
      namaMk: 'Akuntansi Biaya & Penganggaran',
      sks: 3,
      semesterPaket: 4,
      prodiId: ctx.prodiAktId,
      kategoriMk: 'INTI',
      kodeSetaraLama: 'EKMA4315',
      kodeWaktuUjian: 'II.7',
    },
    {
      kodeMk: 'AKT501',
      namaMk: 'Perpajakan Lanjutan & Kepatuhan',
      sks: 3,
      semesterPaket: 5,
      prodiId: ctx.prodiAktId,
      kategoriMk: 'INTI',
      kodeSetaraLama: null,
      kodeWaktuUjian: 'III.6',
    },
    {
      kodeMk: 'AKT601',
      namaMk: 'Sistem Informasi Akuntansi Perbankan',
      sks: 3,
      semesterPaket: 6,
      prodiId: ctx.prodiAktId,
      kategoriMk: 'PILIHAN',
      kodeSetaraLama: 'EKSI4312',
      kodeWaktuUjian: 'IV.7',
    },
    {
      kodeMk: 'AKT701',
      namaMk: 'Auditing II & Pemeriksaan Forensik',
      sks: 3,
      semesterPaket: 7,
      prodiId: ctx.prodiAktId,
      kategoriMk: 'INTI',
      kodeSetaraLama: null,
      kodeWaktuUjian: 'I.7',
    },
    {
      kodeMk: 'AKT801',
      namaMk: 'Karya Ilmiah & Skripsi Akuntansi',
      sks: 6,
      semesterPaket: 8,
      prodiId: ctx.prodiAktId,
      kategoriMk: 'INTI',
      kodeSetaraLama: 'EKSI4500',
      kodeWaktuUjian: 'IV.8',
    },
  ];

  const mkByCode = new Map<string, string>();
  for (const c of courses) {
    const mk = await prisma.mataKuliah.upsert({
      where: { kodeMk: c.kodeMk },
      update: {
        kategoriMk: c.kategoriMk,
        kodeSetaraLama: c.kodeSetaraLama,
        kodeWaktuUjian: c.kodeWaktuUjian,
      },
      create: {
        prodiId: c.prodiId,
        kodeMk: c.kodeMk,
        namaMk: c.namaMk,
        sks: c.sks,
        semesterPaket: c.semesterPaket,
        kategoriMk: c.kategoriMk,
        kodeSetaraLama: c.kodeSetaraLama,
        kodeWaktuUjian: c.kodeWaktuUjian,
        deskripsi: `Kurikulum STIEPI — ${c.namaMk} (Semester ${c.semesterPaket}).`,
        isActive: true,
      },
    });
    mkByCode.set(c.kodeMk, mk.id);
  }

  // 2. Configure MNJ102 (Kelas A Semester Aktif) as UT_TUTON (20/30/50 + threshold UAS >= 30)
  // Sesi 0..8, forum_sesi 1,2,4,6,8, Tugas 3,5,7, and approved Enrollment for mhs1 already seeded!
  const mnj102Id = mkByCode.get('MNJ102');
  if (mnj102Id) {
    await prisma.kelasKuliah.updateMany({
      where: {
        mataKuliahId: mnj102Id,
        tahunAkademikId: ctx.tahunAkademikId,
        namaKelas: 'A',
      },
      data: {
        gradingMode: 'UT_TUTON',
        tutonContributionPercent: 30,
        minUasForTuton: 30,
        bobotPresensi: 20,
        bobotDiskusi: 30,
        bobotTugas: 50,
        metodePembelajaran: 'Tutorial Online (UT_TUTON)',
      },
    });
  }

  // 3. Demonstrate alih kredit on mhs2 profile cleanly
  await prisma.mahasiswaProfile.updateMany({
    where: { userId: ctx.mhs2UserId },
    data: { sksAlihKredit: 6 },
  });

  // 4. Seed BMP Digital Library Catalog + MataKuliahDocument links (for RBV & "Rak Saya (KRS)")
  await fs.mkdir(ctx.publicDocsDir, { recursive: true });

  const bmpCatalog: BmpBookSeed[] = [
    {
      kodeBahanAjar: 'EKMA4116',
      judul: 'BMP Manajemen Keuangan & Perbankan (EKMA4116)',
      deskripsi: 'Buku Materi Pokok resmi tata kelola keuangan, rasio likuiditas bank, dan manajemen kas.',
      edisi: '3',
      jumlahModul: 9,
      isbn: '978-602-392-116-4',
      filename: 'bmp-ekma4116-manajemen-keuangan.pdf',
      tinjauanUrl: 'https://pustaka.ut.ac.id/lib/2016/08/08/ekma4116-manajemen-edisi-2/',
      daftarIsiUrl: 'https://pustaka.ut.ac.id/lib/wp-content/uploads/2017/01/EKMA411602.pdf',
      mataKuliahCodes: ['MNJ101'],
    },
    {
      kodeBahanAjar: 'EKMA4216',
      judul: 'BMP Manajemen Pemasaran Digital (EKMA4216)',
      deskripsi: 'Modul strategis riset pasar, segmentasi digital, dan strategi merek perbankan & UMKM.',
      edisi: '2',
      jumlahModul: 9,
      isbn: '978-602-392-216-1',
      filename: 'bmp-ekma4216-pemasaran-digital.pdf',
      tinjauanUrl: 'https://pustaka.ut.ac.id/lib/2016/08/08/ekma4216-manajemen-pemasaran/',
      daftarIsiUrl: 'https://pustaka.ut.ac.id/lib/wp-content/uploads/2017/01/EKMA4216.pdf',
      mataKuliahCodes: ['MNJ102'],
    },
    {
      kodeBahanAjar: 'EKMA4115',
      judul: 'BMP Pengantar Akuntansi Keuangan (EKMA4115)',
      deskripsi: 'Buku Materi Pokok siklus akuntansi, jurnal penyesuaian, hingga penyusunan laporan laba rugi.',
      edisi: '3',
      jumlahModul: 12,
      isbn: '978-602-392-115-7',
      filename: 'bmp-ekma4115-pengantar-akuntansi.pdf',
      tinjauanUrl: 'https://pustaka.ut.ac.id/lib/2016/08/08/ekma4115-pengantar-akuntansi/',
      daftarIsiUrl: 'https://pustaka.ut.ac.id/lib/wp-content/uploads/2017/01/EKMA4115.pdf',
      mataKuliahCodes: ['AKT101'],
    },
    {
      kodeBahanAjar: 'EKMA4370',
      judul: 'BMP Kewirausahaan & Business Sandbox (EKMA4370)',
      deskripsi: 'Panduan perancangan model bisnis, validasi pasar UMKM, dan proyeksi arus kas startup.',
      edisi: '2',
      jumlahModul: 9,
      isbn: '978-602-392-370-0',
      filename: 'bmp-ekma4370-kewirausahaan.pdf',
      tinjauanUrl: 'https://pustaka.ut.ac.id/lib/2016/08/08/ekma4370-kewirausahaan/',
      daftarIsiUrl: 'https://pustaka.ut.ac.id/lib/wp-content/uploads/2017/01/EKMA4370.pdf',
      mataKuliahCodes: ['MNJ201'],
    },
    {
      kodeBahanAjar: 'EMBS4401',
      judul: 'BMP Manajemen Risiko Perbankan & Kepatuhan (EMBS4401)',
      deskripsi: 'Kerangka manajemen risiko kredit, pasar, operasional, dan kepatuhan OJK.',
      edisi: '1',
      jumlahModul: 9,
      isbn: '978-623-411-401-9',
      filename: 'bmp-embs4401-manajemen-risiko.pdf',
      tinjauanUrl: 'https://pustaka.ut.ac.id/lib/ruangbaca/',
      daftarIsiUrl: 'https://pustaka.ut.ac.id/lib/e-resources/',
      mataKuliahCodes: ['MNJ401', 'PKD101'],
    },
  ];

  let bmpLinked = 0;
  for (const bmp of bmpCatalog) {
    const filePath = path.join(ctx.publicDocsDir, bmp.filename);
    await fs.writeFile(filePath, ctx.buildMinimalPdf(bmp.judul));
    const fileUrl = `/api/v1/storage/files/public-docs/${bmp.filename}`;

    const doc = await prisma.publicDocument.upsert({
      where: { kodeBahanAjar: bmp.kodeBahanAjar },
      update: {
        kategori: 'PANDUAN',
        judul: bmp.judul,
        deskripsi: bmp.deskripsi,
        edisi: bmp.edisi,
        jumlahModul: bmp.jumlahModul,
        isbn: bmp.isbn,
        tinjauanUrl: bmp.tinjauanUrl,
        daftarIsiUrl: bmp.daftarIsiUrl,
        isPublished: true,
      },
      create: {
        kategori: 'PANDUAN',
        judul: bmp.judul,
        deskripsi: bmp.deskripsi,
        fileUrl,
        isPublished: true,
        kodeBahanAjar: bmp.kodeBahanAjar,
        edisi: bmp.edisi,
        jumlahModul: bmp.jumlahModul,
        isbn: bmp.isbn,
        tinjauanUrl: bmp.tinjauanUrl,
        daftarIsiUrl: bmp.daftarIsiUrl,
        createdById: ctx.adminAkademikId,
      },
    });

    for (const mkCode of bmp.mataKuliahCodes) {
      const mkId = mkByCode.get(mkCode);
      if (!mkId) continue;
      await prisma.mataKuliahDocument.upsert({
        where: {
          mataKuliahId_publicDocumentId: {
            mataKuliahId: mkId,
            publicDocumentId: doc.id,
          },
        },
        update: { isPrimary: true },
        create: {
          mataKuliahId: mkId,
          publicDocumentId: doc.id,
          isPrimary: true,
        },
      });
      bmpLinked += 1;
    }
  }

  return { coursesUpserted: courses.length, bmpLinked };
}
