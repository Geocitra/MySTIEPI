import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { PrismaClient, type PublicDocCategory } from '@prisma/client';
import { seedPhase5UtCurriculum } from './seed-phase5';
import { seedTutorialExtras } from './seed-tutorial-extras';

const prisma = new PrismaClient();

function buildMinimalPdf(title: string): Buffer {
  const safe = title.replace(/[()\\]/g, '');
  const content = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj
4 0 obj << /Length ${44 + safe.length} >> stream
BT /F1 16 Tf 72 720 Td (${safe}) Tj ET
endstream endobj
5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000241 00000 n 
0000000335 00000 n 
trailer << /Size 6 /Root 1 0 R >>
startxref
405
%%EOF
`;
  return Buffer.from(content, 'utf8');
}

async function main() {
  // 1. Program Studi STIE Perbankan Indonesia Padang
  await prisma.programStudi.upsert({
    where: { kodeProdi: 'MNJ' },
    update: {},
    create: {
      kodeProdi: 'MNJ',
      namaProdi: 'Manajemen',
      jenjang: 'S1',
      isActive: true,
    },
  });

  await prisma.programStudi.upsert({
    where: { kodeProdi: 'AKT' },
    update: {},
    create: {
      kodeProdi: 'AKT',
      namaProdi: 'Akuntansi',
      jenjang: 'S1',
      isActive: true,
    },
  });

  // 2. Default Academic Policy
  await prisma.academicPolicy.upsert({
    where: { kode: 'POLICY_DEFAULT_2026' },
    update: {},
    create: {
      kode: 'POLICY_DEFAULT_2026',
      nama: 'Kebijakan Akademik Standar STIEPI 2026',
      minAttendancePercent: 75,
      attendanceEnforcement: 'warn',
      lateSubmissionMode: 'require_approval',
      latePenaltyPerDay: 10,
      examGracePeriodSec: 60,
      requireTutonActivation: false,
      isDefault: true,
      gradingScaleJson: [
        { huruf: 'A', min: 85, max: 100, mutu: 4.0, lulus: true },
        { huruf: 'A-', min: 80, max: 84.99, mutu: 3.7, lulus: true },
        { huruf: 'B+', min: 75, max: 79.99, mutu: 3.3, lulus: true },
        { huruf: 'B', min: 70, max: 74.99, mutu: 3.0, lulus: true },
        { huruf: 'B-', min: 65, max: 69.99, mutu: 2.7, lulus: true },
        { huruf: 'C+', min: 60, max: 64.99, mutu: 2.3, lulus: true },
        { huruf: 'C', min: 55, max: 59.99, mutu: 2.0, lulus: true },
        { huruf: 'D', min: 45, max: 54.99, mutu: 1.0, lulus: false },
        { huruf: 'E', min: 0, max: 44.99, mutu: 0.0, lulus: false },
      ],
    },
  });

  // 3. Initial Admin Accounts
  const defaultPasswordHash = await bcrypt.hash('AdminStiepi2026!', 12);

  const adminAkademik = await prisma.user.upsert({
    where: { email: 'biro.akademik@stiepi.ac.id' },
    update: { primaryRole: 'super_admin' },
    create: {
      email: 'biro.akademik@stiepi.ac.id',
      passwordHash: defaultPasswordHash,
      namaLengkap: 'Admin Biro Akademik STIEPI',
      primaryRole: 'super_admin',
      isActive: true,
    },
  });

  await prisma.user.upsert({
    where: { email: 'academy@stiepi.ac.id' },
    update: {},
    create: {
      email: 'academy@stiepi.ac.id',
      passwordHash: defaultPasswordHash,
      namaLengkap: 'Admin STIEPI Professional Academy',
      primaryRole: 'admin_academy',
      isActive: true,
    },
  });

  // 4. Sample Public Documents (Download Center) + real PDFs in storage/public-docs
  const publicDocsDir = path.resolve(process.cwd(), 'storage', 'public-docs');
  await fs.mkdir(publicDocsDir, { recursive: true });

  const sampleDocs: Array<{
    kategori: PublicDocCategory;
    judul: string;
    deskripsi: string;
    filename: string;
  }> = [
    {
      kategori: 'AKREDITASI',
      judul: 'SK Akreditasi Program Studi S1 Manajemen & S1 Akuntansi (LAMEMBA)',
      deskripsi: 'Salinan resmi sertifikat dan SK Akreditasi program studi STIE Perbankan Indonesia.',
      filename: 'sk-akreditasi-stiepi-2026.pdf',
    },
    {
      kategori: 'KALENDER_AKADEMIK',
      judul: 'Kalender Akademik STIEPI Tahun Ajaran 2026/2027',
      deskripsi: 'Jadwal KRS, perkuliahan hybrid, UTS/UAS, dan jadwal Investor Day semester.',
      filename: 'kalender-akademik-2026-2027.pdf',
    },
    {
      kategori: 'PANDUAN',
      judul: 'Buku Panduan Akademik, KRS & Portal MySTIEPI 2026',
      deskripsi: 'Pedoman perkuliahan Digital University, tugas, dispensasi, dan syarat 2 sertifikat LSP.',
      filename: 'buku-panduan-akademik-mystiepi.pdf',
    },
    {
      kategori: 'LAPORAN_AMI',
      judul: 'Ringkasan Laporan Audit Mutu Internal (AMI) LPM 2025',
      deskripsi: 'Laporan evaluasi penjaminan mutu internal oleh LPM STIEPI Padang.',
      filename: 'laporan-ami-lpm-2025.pdf',
    },
    {
      kategori: 'LAPORAN_KEUANGAN',
      judul: 'Ikhtisar Transparansi Pengelolaan Keuangan Publik 2025',
      deskripsi: 'Ringkasan laporan keuangan tahunan sebagai bagian dari keterbukaan informasi PPID.',
      filename: 'laporan-keuangan-publik-2025.pdf',
    },
    {
      kategori: 'EBOOK_UMUM',
      judul: 'Modul Literasi Keuangan & Perbankan Masyarakat STIEPI',
      deskripsi:
        'E-book umum pengenalan manajemen kas rumah tangga, UMKM, dan layanan perbankan digital bagi masyarakat umum.',
      filename: 'literasi-keuangan-umum-stiepi.pdf',
    },
  ];

  for (const doc of sampleDocs) {
    const filePath = path.join(publicDocsDir, doc.filename);
    await fs.writeFile(filePath, buildMinimalPdf(doc.judul));
    const fileUrl = `/api/v1/storage/files/public-docs/${doc.filename}`;
    const existing = await prisma.publicDocument.findFirst({ where: { fileUrl } });
    if (!existing) {
      await prisma.publicDocument.create({
        data: {
          kategori: doc.kategori,
          judul: doc.judul,
          deskripsi: doc.deskripsi,
          fileUrl,
          isPublished: true,
          createdById: adminAkademik.id,
        },
      });
    }
  }

  // 5. Sample Berita & Agenda (CMS Posts)
  const samplePosts: Array<{
    tipe: 'BERITA' | 'AGENDA';
    slug: string;
    judul: string;
    ringkasan: string;
    konten: string;
    thumbnailUrl: string;
    eventDate?: Date;
  }> = [
    {
      tipe: 'AGENDA',
      slug: 'stiepi-investor-day-pitch-clinic-2026',
      judul: 'STIEPI Investor Day & Pitch Clinic Semester Genap 2026',
      ringkasan:
        'Ajang pitching tenant Business Lab STIEPI di hadapan mentor industri, mitra Bank Nagari, dan angel investor.',
      konten:
        'STIEPI Venture Network kembali menggelar Investor Day semesteran sebagai puncak inkubasi STIEPI Business Lab. Mahasiswa mempresentasikan business plan, laporan arus kas riil, serta proyeksi ekspansi usaha di hadapan panel investor dan praktisi perbankan.',
      thumbnailUrl: '/images/banners/investor-day-hero.jpg',
      eventDate: new Date('2026-12-18T09:00:00+07:00'),
    },
    {
      tipe: 'BERITA',
      slug: 'open-lsp-certification-batch-perbankan-umkm',
      judul: 'Pendaftaran Open LSP Certification Terbuka untuk Umum & UMKM',
      ringkasan:
        'STIEPI Professional Academy membuka batch baru sertifikasi kompetensi BNSP Perbankan, Akuntansi, dan Digital Marketing.',
      konten:
        'Program sertifikasi kompetensi di STIEPI Professional Academy kini dapat diikuti oleh mahasiswa maupun masyarakat umum dan pelaku UMKM. Peserta yang lulus asesmen asesor mendapatkan sertifikat resmi dengan verifikasi QR Code online.',
      thumbnailUrl: '/images/saturdays/lsp-card.jpg',
    },
    {
      tipe: 'BERITA',
      slug: 'sosialisasi-keterbukaan-informasi-ppid-lldikti-x',
      judul: 'Penguatan Layanan PPID & Transparansi Informasi Publik STIEPI',
      ringkasan:
        'Portal MySTIEPI kini mengintegrasikan Pusat Unduh Dokumen Resmi dan pelacakan tiket PPID secara online.',
      konten:
        'Sebagai komitmen tata kelola perguruan tinggi yang akuntabel di LLDIKTI Wilayah X, seluruh dokumen akreditasi, laporan AMI, serta permohonan informasi publik kini dapat diakses dan dilacak langsung tanpa link pihak ketiga.',
      thumbnailUrl: '/images/news/news-ppid.jpg',
    },
    {
      tipe: 'AGENDA',
      slug: 'coaching-magang-karir-perbankan-wisuda-2026',
      judul: 'Pembekalan Karir Perbankan & Bursa Kerja Alumni STIEPI',
      ringkasan:
        'Pusat Karir dan Alumni STIEPI menggelar sesi persiapan wawancara kerja dan coaching magang industri keuangan.',
      konten:
        'Kegiatan pembekalan karir ditujukan bagi mahasiswa tingkat akhir untuk mempersiapkan portofolio Four Future Assets sebelum terjun ke industri perbankan, keuangan, maupun wirausaha.',
      thumbnailUrl: '/images/news/news-coaching.jpg',
      eventDate: new Date('2026-12-22T13:30:00+07:00'),
    },
    {
      tipe: 'BERITA',
      slug: 'penyuluhan-laporan-keuangan-umkm-padang',
      judul: 'Penyuluhan Pembuatan Laporan Keuangan Usaha pada UMKM Padang',
      ringkasan:
        'Dosen dan mahasiswa STIE Perbankan Indonesia mendampingi pelaku UMKM menyusun pembukuan arus kas yang rapi.',
      konten:
        'Melalui unit UPPM dan Business Lab, sivitas STIEPI turun langsung membantu pelaku UMKM kuliner dan ritel di Kota Padang dalam menyusun laporan laba rugi, HPP, dan arus kas sederhana.',
      thumbnailUrl: '/images/news/news-umkm.jpg',
    },
    {
      tipe: 'BERITA',
      slug: 'bimtek-akreditasi-program-studi-lamemba',
      judul: 'Bimtek Penyusunan Akreditasi Program Studi oleh LLDIKTI X',
      ringkasan:
        'LPM STIEPI mengikuti bimbingan teknis penguatan standar mutu dan akreditasi LAMEMBA untuk S1 Manajemen & Akuntansi.',
      konten:
        'Komitmen STIEPI menjaga mutu lulusan dan pengakuan akreditasi nasional terus diperkuat melalui Audit Mutu Internal berkala dan pendampingan LLDIKTI Wilayah X.',
      thumbnailUrl: '/images/news/news-akreditasi.jpg',
    },
  ];

  for (const post of samplePosts) {
    await prisma.cmsPost.upsert({
      where: { slug: post.slug },
      update: {
        judul: post.judul,
        ringkasan: post.ringkasan,
        konten: post.konten,
        thumbnailUrl: post.thumbnailUrl,
        eventDate: post.eventDate ?? null,
        isPublished: true,
      },
      create: {
        tipe: post.tipe,
        slug: post.slug,
        judul: post.judul,
        ringkasan: post.ringkasan,
        konten: post.konten,
        thumbnailUrl: post.thumbnailUrl,
        eventDate: post.eventDate ?? null,
        isPublished: true,
        createdById: adminAkademik.id,
      },
    });
  }

  // 6. Sample Lembaga Pelatihan (Online & Offline) + Sertifikasi LSP (dengan prasyarat pelatihan)
  const pelatihanOnline = await prisma.skemaSertifikasi.upsert({
    where: { kodeSkema: 'TRN-BANK-ONL' },
    update: {
      programKind: 'PELATIHAN',
      deliveryMode: 'ONLINE',
      targetAudience: 'MAHASISWA_ONLY',
      isPublished: true,
    },
    create: {
      kodeSkema: 'TRN-BANK-ONL',
      namaSkema: 'Pelatihan Operasional Perbankan Digital (Online)',
      deskripsi:
        'Pelatihan daring khusus mahasiswa STIEPI sebelum mengikuti uji kompetensi layanan perbankan.',
      academyCategory: 'FINANCE_ACCOUNTING',
      certificateType: 'COURSE_COMPLETION',
      programKind: 'PELATIHAN',
      deliveryMode: 'ONLINE',
      targetAudience: 'MAHASISWA_ONLY',
      issuerName: 'STIEPI Professional Academy (LPK)',
      isCountedForGraduation: true,
      biaya: 0,
      durasiMenit: 120,
      passingGrade: 75,
      maxAttempts: 2,
      isPublished: true,
    },
  });

  await prisma.skemaSertifikasi.upsert({
    where: { kodeSkema: 'TRN-ACC-OFF' },
    update: {
      programKind: 'PELATIHAN',
      deliveryMode: 'OFFLINE',
      targetAudience: 'MAHASISWA_ONLY',
      lokasiOffline: 'Lab Akuntansi & Perbankan Lantai 2, Kampus STIEPI Padang',
      isPublished: true,
    },
    create: {
      kodeSkema: 'TRN-ACC-OFF',
      namaSkema: 'Bootcamp Akuntansi & Pembukuan UMKM (Offline)',
      deskripsi:
        'Pelatihan tatap muka langsung di laboratorium kampus bersama praktisi keuangan dan akuntansi.',
      academyCategory: 'FINANCE_ACCOUNTING',
      certificateType: 'COURSE_COMPLETION',
      programKind: 'PELATIHAN',
      deliveryMode: 'OFFLINE',
      targetAudience: 'MAHASISWA_ONLY',
      lokasiOffline: 'Lab Akuntansi & Perbankan Lantai 2, Kampus STIEPI Padang',
      issuerName: 'STIEPI Professional Academy (LPK)',
      isCountedForGraduation: true,
      biaya: 100000,
      durasiMenit: 180,
      passingGrade: 75,
      maxAttempts: 2,
      isPublished: true,
    },
  });

  await prisma.skemaSertifikasi.upsert({
    where: { kodeSkema: 'LSP-BANK-01' },
    update: {
      programKind: 'SERTIFIKASI_LSP',
      deliveryMode: 'ONLINE',
      targetAudience: 'MAHASISWA_ONLY',
      prerequisiteSkemaId: pelatihanOnline.id,
      isPublished: true,
    },
    create: {
      kodeSkema: 'LSP-BANK-01',
      namaSkema: 'Uji Kompetensi Layanan Perbankan (LSP BNSP)',
      deskripsi:
        'Uji sertifikasi kompetensi resmi oleh Asesor LSP. Wajib lulus pelatihan TRN-BANK-ONL terlebih dahulu.',
      academyCategory: 'FINANCE_ACCOUNTING',
      certificateType: 'BNSP_COMPETENCY',
      programKind: 'SERTIFIKASI_LSP',
      deliveryMode: 'ONLINE',
      targetAudience: 'MAHASISWA_ONLY',
      prerequisiteSkemaId: pelatihanOnline.id,
      issuerName: 'LSP Perbankan Indonesia (BNSP)',
      lspSchemeCode: 'SKM-BNSP-BANK-01',
      isCountedForGraduation: true,
      biaya: 250000,
      durasiMenit: 90,
      passingGrade: 80,
      maxAttempts: 1,
      isPublished: true,
    },
  });

  console.log('✅ Seed STIEPI Padang base selesai. Menjalankan demo akademik & LMS...');

  // 7. Comprehensive Demo Data (Semua akun demo memakai password: password123)
  const demoPassHash = await bcrypt.hash('password123', 10);

  const prodiMnj = await prisma.programStudi.update({
    where: { kodeProdi: 'MNJ' },
    data: { fakultas: 'Fakultas Ekonomi & Bisnis' },
  });
  const prodiAkt = await prisma.programStudi.update({
    where: { kodeProdi: 'AKT' },
    data: { fakultas: 'Fakultas Ekonomi & Bisnis' },
  });
  const prodiPkd = await prisma.programStudi.upsert({
    where: { kodeProdi: 'PKD' },
    update: { fakultas: 'Fakultas Ekonomi & Bisnis' },
    create: {
      kodeProdi: 'PKD',
      namaProdi: 'Perbankan & Keuangan',
      jenjang: 'D3',
      fakultas: 'Fakultas Ekonomi & Bisnis',
      isActive: true,
    },
  });

  // Demo Admins
  const demoAdminAkademik = await prisma.user.upsert({
    where: { email: 'admin.akademik@stiepi.ac.id' },
    update: { passwordHash: demoPassHash, isActive: true },
    create: {
      email: 'admin.akademik@stiepi.ac.id',
      passwordHash: demoPassHash,
      namaLengkap: 'Demo Admin Akademik',
      noHp: '081270000001',
      primaryRole: 'admin_akademik',
      isActive: true,
    },
  });

  await prisma.user.upsert({
    where: { email: 'admin.academy@stiepi.ac.id' },
    update: { passwordHash: demoPassHash, isActive: true },
    create: {
      email: 'admin.academy@stiepi.ac.id',
      passwordHash: demoPassHash,
      namaLengkap: 'Demo Admin Academy & LSP',
      noHp: '081270000002',
      primaryRole: 'admin_academy',
      isActive: true,
    },
  });

  await prisma.user.upsert({
    where: { email: 'admin.keuangan@stiepi.ac.id' },
    update: { passwordHash: demoPassHash, isActive: true },
    create: {
      email: 'admin.keuangan@stiepi.ac.id',
      passwordHash: demoPassHash,
      namaLengkap: 'Demo Admin Keuangan (BAUK)',
      noHp: '081270000003',
      primaryRole: 'admin_keuangan',
      isActive: true,
    },
  });

  await prisma.user.upsert({
    where: { email: 'admin.kemahasiswaan@stiepi.ac.id' },
    update: { passwordHash: demoPassHash, isActive: true },
    create: {
      email: 'admin.kemahasiswaan@stiepi.ac.id',
      passwordHash: demoPassHash,
      namaLengkap: 'Demo Admin Kemahasiswaan & PMB',
      noHp: '081270000004',
      primaryRole: 'admin_kemahasiswaan',
      isActive: true,
    },
  });

  await prisma.user.upsert({
    where: { email: 'super.admin@stiepi.ac.id' },
    update: { passwordHash: demoPassHash, isActive: true },
    create: {
      email: 'super.admin@stiepi.ac.id',
      passwordHash: demoPassHash,
      namaLengkap: 'Demo Super Admin Rektorat',
      noHp: '081270000005',
      primaryRole: 'super_admin',
      isActive: true,
    },
  });

  // Demo Dosen & Asesor
  const dosenDefs = [
    {
      email: 'dosen1@stiepi.ac.id',
      nama: 'Dr. Hendra Saputra, S.E., M.M.',
      nidn: '0010018801',
      prodiId: prodiMnj.id,
      jabatan: 'Lektor Kepala',
      spesialisasi: 'Manajemen Keuangan & Perbankan',
      role: 'dosen' as const,
      isAsesor: false,
    },
    {
      email: 'dosen2@stiepi.ac.id',
      nama: 'Rina Marlina, S.E., M.Ak., Ak.',
      nidn: '0010028902',
      prodiId: prodiAkt.id,
      jabatan: 'Lektor',
      spesialisasi: 'Akuntansi Perbankan & Audit',
      role: 'dosen' as const,
      isAsesor: false,
    },
    {
      email: 'dosen3@stiepi.ac.id',
      nama: 'Fajar Ramadhan, S.E., M.B.A.',
      nidn: '0010039003',
      prodiId: prodiPkd.id,
      jabatan: 'Asisten Ahli',
      spesialisasi: 'Digital Marketing & UMKM',
      role: 'dosen' as const,
      isAsesor: false,
    },
    {
      email: 'asesor@stiepi.ac.id',
      nama: 'Ir. Dewi Kartika, M.M., C.P.B.',
      nidn: '0010049104',
      prodiId: prodiMnj.id,
      jabatan: 'Instruktur & Asesor BNSP',
      spesialisasi: 'Asesor Kompetensi Perbankan LSP',
      role: 'instruktur_asesor' as const,
      isAsesor: true,
    },
  ];

  const dosenProfiles = [];
  for (const d of dosenDefs) {
    const u = await prisma.user.upsert({
      where: { email: d.email },
      update: { passwordHash: demoPassHash, isActive: true, primaryRole: d.role },
      create: {
        email: d.email,
        passwordHash: demoPassHash,
        namaLengkap: d.nama,
        noHp: '081270001000',
        primaryRole: d.role,
        isActive: true,
      },
    });
    const prof = await prisma.dosenProfile.upsert({
      where: { userId: u.id },
      update: { nidn: d.nidn, isAsesor: d.isAsesor },
      create: {
        userId: u.id,
        nidn: d.nidn,
        prodiId: d.prodiId,
        jabatanAkademik: d.jabatan,
        spesialisasi: d.spesialisasi,
        isAsesor: d.isAsesor,
      },
    });
    dosenProfiles.push({ user: u, profile: prof });
  }

  // Demo Mahasiswa (4 akun) + Peserta Umum (1 akun)
  const mhsDefs = [
    {
      email: 'mhs1@stiepi.ac.id',
      nama: 'Aulia Putri Rahma',
      nim: '202601001',
      prodiId: prodiMnj.id,
      angkatan: 2026,
    },
    {
      email: 'mhs2@stiepi.ac.id',
      nama: 'Raka Pratama Putra',
      nim: '202601002',
      prodiId: prodiMnj.id,
      angkatan: 2026,
    },
    {
      email: 'mhs3@stiepi.ac.id',
      nama: 'Siti Nurhaliza',
      nim: '202602001',
      prodiId: prodiAkt.id,
      angkatan: 2026,
    },
    {
      email: 'mhs4@stiepi.ac.id',
      nama: 'Bagas Adriansyah',
      nim: '202603001',
      prodiId: prodiPkd.id,
      angkatan: 2026,
    },
  ];

  const mhsProfiles = [];
  for (const m of mhsDefs) {
    const u = await prisma.user.upsert({
      where: { email: m.email },
      update: { passwordHash: demoPassHash, isActive: true },
      create: {
        email: m.email,
        passwordHash: demoPassHash,
        namaLengkap: m.nama,
        noHp: '081270002000',
        primaryRole: 'mahasiswa',
        isActive: true,
      },
    });
    const prof = await prisma.mahasiswaProfile.upsert({
      where: { userId: u.id },
      update: {
        nim: m.nim,
        statusAkademik: 'aktif',
        layananStudi: 'Reguler (Non Paket)',
        unitKampus: '24 - STIEPI Padang',
        masaRegistrasiAwal: `${m.angkatan} Ganjil`,
      },
      create: {
        userId: u.id,
        nim: m.nim,
        prodiId: m.prodiId,
        angkatan: m.angkatan,
        statusAkademik: 'aktif',
        dosenPaId: dosenProfiles[0].profile.id,
        layananStudi: 'Reguler (Non Paket)',
        unitKampus: '24 - STIEPI Padang',
        masaRegistrasiAwal: `${m.angkatan} Ganjil`,
      },
    });
    await prisma.mahasiswaBiodata.upsert({
      where: { mahasiswaId: prof.id },
      update: {},
      create: {
        mahasiswaId: prof.id,
        nik: `137101${m.nim.slice(-6)}0001`,
        tempatLahir: 'PADANG',
        tanggalLahir: new Date('2004-05-14'),
        agama: 'ISLAM',
        jenisKelamin: m.email === 'mhs1@stiepi.ac.id' || m.email === 'mhs3@stiepi.ac.id' ? 'Perempuan' : 'Laki-laki',
        kewarganegaraan: 'WNI',
        namaIbu: 'SITI AMINAH',
        alamatLengkap: 'JL. KHATIB SULAIMAN NO. 88 KEL. ULAK KARANG KEC. PADANG UTARA, PADANG 25134',
        noHp2: '085150594954',
        emailAlternatif: `${m.nim}@alumni-preview.stiepi.ac.id`,
        jenjangPendidikanTerakhir: 'SMA/SMK',
        pernahKuliah: false,
        nomorIjazah: `DN-01-Ma-${m.nim.slice(-5)}`,
        tahunIjazahSma: '2025',
        jurusanSma: 'IPS / AKUNTANSI',
        nilaiNemIpk: '86.40',
        ajukanAlihKredit: false,
        statusPekerjaan: 'Mahasiswa / Karyawan Swasta',
        tujuanMasuk: 'Meningkatkan Kompetensi & Karir',
        rencanaLamaStudi: '8 semester',
        namaPemilikRekening: m.nama.toUpperCase(),
        alamatBahanAjar: 'JL. KHATIB SULAIMAN NO. 88 KEL. ULAK KARANG KEC. PADANG UTARA, PADANG 25134',
        isDifabel: false,
        pakaiAlatBantu: false,
        isGuru: false,
        lamaMengajarTahun: 0,
        statusGuru: 'Bukan Guru',
      },
    });
    if (m.email === 'mhs1@stiepi.ac.id') {
      const docSeeds = [
        { jenisDokumen: 'PAS_FOTO' as const, fileUrl: '/uploads/demo/pas-foto-mhs1.jpg', status: 'verified' as const },
        { jenisDokumen: 'SURAT_KEABSAHAN' as const, fileUrl: '/uploads/demo/surat-keabsahan-mhs1.pdf', status: 'verified' as const },
        { jenisDokumen: 'KTP' as const, fileUrl: '/uploads/demo/ktp-mhs1.jpg', status: 'verified' as const },
        { jenisDokumen: 'IJAZAH' as const, fileUrl: '/uploads/demo/ijazah-mhs1.pdf', status: 'verified' as const },
      ];
      for (const ds of docSeeds) {
        await prisma.mahasiswaDocument.upsert({
          where: { mahasiswaId_jenisDokumen: { mahasiswaId: prof.id, jenisDokumen: ds.jenisDokumen } },
          update: {},
          create: {
            mahasiswaId: prof.id,
            jenisDokumen: ds.jenisDokumen,
            fileUrl: ds.fileUrl,
            status: ds.status,
          },
        });
      }
    }
    mhsProfiles.push({ user: u, profile: prof });
  }

  const umumUser = await prisma.user.upsert({
    where: { email: 'umum@example.com' },
    update: { passwordHash: demoPassHash, isActive: true },
    create: {
      email: 'umum@example.com',
      passwordHash: demoPassHash,
      namaLengkap: 'Dina Peserta Umum',
      noHp: '081270003000',
      primaryRole: 'peserta_umum',
      isActive: true,
    },
  });
  await prisma.publicParticipantProfile.upsert({
    where: { userId: umumUser.id },
    update: {},
    create: { userId: umumUser.id, instansi: 'UMKM Kopi Minang', jabatan: 'Owner' },
  });

  // Tahun Akademik Aktif (KRS terbuka)
  const now = new Date();
  const ta = await prisma.tahunAkademik.upsert({
    where: { kode: '20261' },
    update: {
      isActive: true,
      krsStartAt: new Date(now.getTime() - 7 * 86400_000),
      krsEndAt: new Date(now.getTime() + 60 * 86400_000),
    },
    create: {
      kode: '20261',
      nama: 'Semester Ganjil 2026/2027',
      isActive: true,
      krsStartAt: new Date(now.getTime() - 7 * 86400_000),
      krsEndAt: new Date(now.getTime() + 60 * 86400_000),
    },
  });

  // 6 Mata Kuliah & 6 Kelas Kuliah
  const mkDefs = [
    { kodeMk: 'MNJ101', namaMk: 'Manajemen Keuangan & Perbankan', sks: 3, sem: 1, prodiId: prodiMnj.id, dosenIdx: 0 },
    { kodeMk: 'MNJ102', namaMk: 'Manajemen Pemasaran Digital', sks: 3, sem: 1, prodiId: prodiMnj.id, dosenIdx: 2 },
    { kodeMk: 'MNJ201', namaMk: 'Kewirausahaan & Business Sandbox', sks: 3, sem: 3, prodiId: prodiMnj.id, dosenIdx: 0 },
    { kodeMk: 'AKT101', namaMk: 'Pengantar Akuntansi Keuangan', sks: 3, sem: 1, prodiId: prodiAkt.id, dosenIdx: 1 },
    { kodeMk: 'AKT201', namaMk: 'Akuntansi Perbankan & Audit', sks: 3, sem: 3, prodiId: prodiAkt.id, dosenIdx: 1 },
    { kodeMk: 'PKD101', namaMk: 'Operasional Bank, Teller & CS', sks: 3, sem: 1, prodiId: prodiPkd.id, dosenIdx: 2 },
  ];

  const kelasRecords = [];
  for (const m of mkDefs) {
    const mk = await prisma.mataKuliah.upsert({
      where: { kodeMk: m.kodeMk },
      update: {},
      create: {
        prodiId: m.prodiId,
        kodeMk: m.kodeMk,
        namaMk: m.namaMk,
        sks: m.sks,
        semesterPaket: m.sem,
        deskripsi: `Mata kuliah inti ${m.namaMk} di STIE Perbankan Indonesia.`,
      },
    });

    const schedPresets = [
      { hari: 'Senin', jamMulai: '08:00', jamSelesai: '10:30', lokasi: 'Tuweb Room 1 (LMS MySTIEPI)', metode: 'Tuweb / Tuton' },
      { hari: 'Selasa', jamMulai: '10:30', jamSelesai: '13:00', lokasi: 'Tuweb Room 2 (LMS MySTIEPI)', metode: 'Tuweb / Tuton' },
      { hari: 'Rabu', jamMulai: '13:30', jamSelesai: '16:00', lokasi: 'Gedung A - R.201 & Hybrid', metode: 'TTM / Hybrid' },
      { hari: 'Kamis', jamMulai: '09:00', jamSelesai: '11:30', lokasi: 'Lab Keuangan & Perbankan', metode: 'Praktik / Tuton' },
      { hari: 'Jumat', jamMulai: '14:00', jamSelesai: '16:30', lokasi: 'Tuweb Room 3 (LMS MySTIEPI)', metode: 'Tuweb / Tuton' },
    ];
    const sched = schedPresets[kelasRecords.length % schedPresets.length];
    const dosenOwner = dosenProfiles[m.dosenIdx];
    const kelas = await prisma.kelasKuliah.upsert({
      where: {
        mataKuliahId_tahunAkademikId_namaKelas: {
          mataKuliahId: mk.id,
          tahunAkademikId: ta.id,
          namaKelas: 'A',
        },
      },
      update: {
        metodePembelajaran: sched.metode,
        hari: sched.hari,
        jamMulai: sched.jamMulai,
        jamSelesai: sched.jamSelesai,
        lokasi: sched.lokasi,
        tanggalMulai: new Date('2026-09-07'),
      },
      create: {
        mataKuliahId: mk.id,
        tahunAkademikId: ta.id,
        dosenId: dosenOwner.profile.id,
        namaKelas: 'A',
        kuota: 40,
        bobotPresensi: 15,
        bobotTugas: 25,
        bobotUts: 30,
        bobotUas: 30,
        metodePembelajaran: sched.metode,
        hari: sched.hari,
        jamMulai: sched.jamMulai,
        jamSelesai: sched.jamSelesai,
        lokasi: sched.lokasi,
        tanggalMulai: new Date('2026-09-07'),
        isActive: true,
      },
    });
    kelasRecords.push({ mk, kelas, dosenUserId: dosenOwner.user.id });
  }

  // Sesi Tuton (Pendahuluan Sesi 0 + 8 Pertemuan), RBV, Tugas Tuton 1-3, Diskusi Sesi, Pengumuman, & Ujian untuk setiap kelas
  for (const { mk, kelas, dosenUserId } of kelasRecords) {
    const sesiDefs = [
      {
        pertemuanKe: 0,
        judul: `Pendahuluan — RAT, Tata Tertib & Orientasi ${mk.kodeMk}`,
        deskripsi: `Rancangan Aktivitas Tutorial (RAT), kontrak perkuliahan, dan perkenalan kelas ${mk.namaMk}.`,
        deliveryMode: 'ONLINE_ASYNC' as const,
        unlockAt: new Date(now.getTime() - 10 * 86400_000),
        lockAt: null,
      },
      {
        pertemuanKe: 1,
        judul: `Inisiasi 1 — Pengantar & Kontrak Kuliah ${mk.namaMk}`,
        deskripsi: 'Pembahasan RPS, capaian pembelajaran, dan peta konsep Tuton.',
        deliveryMode: 'ONLINE_SYNC' as const,
        unlockAt: new Date(now.getTime() - 6 * 86400_000),
        lockAt: new Date(now.getTime() - 4 * 86400_000),
      },
      {
        pertemuanKe: 2,
        judul: `Inisiasi 2 — Konsep Inti & Ruang Baca Virtual ${mk.kodeMk}`,
        deskripsi: 'Materi modul interaktif di Ruang Baca Virtual (RBV) & diskusi asinkron.',
        deliveryMode: 'ONLINE_ASYNC' as const,
        unlockAt: new Date(now.getTime() - 4 * 86400_000),
        lockAt: new Date(now.getTime() + 5 * 86400_000),
      },
      {
        pertemuanKe: 3,
        judul: `Inisiasi 3 — Workshop & Tugas Tuton 1 ${mk.kodeMk}`,
        deskripsi: 'Pendalaman studi kasus lapangan & pengerjaan Tugas Tuton 1.',
        deliveryMode: 'ONLINE_ASYNC' as const,
        unlockAt: new Date(now.getTime() - 2 * 86400_000),
        lockAt: new Date(now.getTime() + 7 * 86400_000),
      },
      {
        pertemuanKe: 4,
        judul: `Inisiasi 4 — Praktikum Lab & Analisis Kasus ${mk.kodeMk}`,
        deskripsi: 'Simulasi kasus nyata di Mini Bank / Lab STIEPI Padang.',
        deliveryMode: 'OFFLINE_CAMPUS' as const,
        unlockAt: new Date(now.getTime() - 86400_000),
        lockAt: new Date(now.getTime() + 10 * 86400_000),
      },
      {
        pertemuanKe: 5,
        judul: `Inisiasi 5 — Pendalaman Materi & Tugas Tuton 2 ${mk.kodeMk}`,
        deskripsi: 'Diskusi terarah dan pengumpulan Tugas Tuton 2.',
        deliveryMode: 'ONLINE_ASYNC' as const,
        unlockAt: now,
        lockAt: new Date(now.getTime() + 14 * 86400_000),
      },
      {
        pertemuanKe: 6,
        judul: `Inisiasi 6 — Tatap Maya & Evaluasi Tengah Semester ${mk.kodeMk}`,
        deskripsi: 'Sesi tanya jawab langsung bersama dosen pengampu.',
        deliveryMode: 'ONLINE_SYNC' as const,
        unlockAt: new Date(now.getTime() + 4 * 86400_000),
        lockAt: new Date(now.getTime() + 18 * 86400_000),
      },
      {
        pertemuanKe: 7,
        judul: `Inisiasi 7 — Analisis Lanjutan & Tugas Tuton 3 ${mk.kodeMk}`,
        deskripsi: 'Penyusunan solusi terpadu & pengumpulan Tugas Tuton 3.',
        deliveryMode: 'ONLINE_ASYNC' as const,
        unlockAt: new Date(now.getTime() + 7 * 86400_000),
        lockAt: new Date(now.getTime() + 21 * 86400_000),
      },
      {
        pertemuanKe: 8,
        judul: `Inisiasi 8 — Review Akhir & Persiapan UAS ${mk.kodeMk}`,
        deskripsi: 'Rangkuman seluruh modul dan simulasi soal akhir semester.',
        deliveryMode: 'ONLINE_ASYNC' as const,
        unlockAt: new Date(now.getTime() + 10 * 86400_000),
        lockAt: new Date(now.getTime() + 25 * 86400_000),
      },
    ];

    const sesiByNo = new Map<number, string>();
    for (const sd of sesiDefs) {
      const existing = await prisma.sesiKuliah.findFirst({
        where: { kelasId: kelas.id, pertemuanKe: sd.pertemuanKe },
        select: { id: true },
      });
      if (existing) {
        sesiByNo.set(sd.pertemuanKe, existing.id);
      } else {
        const created = await prisma.sesiKuliah.create({
          data: {
            kelasId: kelas.id,
            pertemuanKe: sd.pertemuanKe,
            judul: sd.judul,
            deskripsi: sd.deskripsi,
            deliveryMode: sd.deliveryMode,
            unlockAt: sd.unlockAt,
            lockAt: sd.lockAt,
          },
        });
        sesiByNo.set(sd.pertemuanKe, created.id);
      }
    }

    const existingRbv = await prisma.bahanAjar.count({ where: { mataKuliahId: mk.id } });
    if (existingRbv <= 1) {
      await prisma.bahanAjar.createMany({
        data: [
          ...(existingRbv === 0
            ? [
                {
                  mataKuliahId: mk.id,
                  judul: `Modul Utama RBV ${mk.kodeMk} — ${mk.namaMk}`,
                  tipe: 'pdf' as const,
                  fileUrl: '/api/v1/storage/files/public-docs/buku-panduan-akademik-mystiepi.pdf',
                  isLibraryMaster: true,
                  uploadedById: dosenUserId,
                },
              ]
            : []),
          {
            mataKuliahId: mk.id,
            sesiId: sesiByNo.get(1) ?? null,
            judul: `Slide Inisiasi 1 — RPS & Kontrak ${mk.kodeMk}`,
            tipe: 'slide' as const,
            fileUrl: '/api/v1/storage/files/public-docs/buku-panduan-akademik-mystiepi.pdf',
            isLibraryMaster: false,
            uploadedById: dosenUserId,
          },
          {
            mataKuliahId: mk.id,
            sesiId: sesiByNo.get(2) ?? null,
            judul: `Materi Inisiasi 2 — Ringkasan Konsep ${mk.kodeMk}`,
            tipe: 'pdf' as const,
            fileUrl: '/api/v1/storage/files/public-docs/buku-panduan-akademik-mystiepi.pdf',
            isLibraryMaster: false,
            uploadedById: dosenUserId,
          },
          {
            mataKuliahId: mk.id,
            sesiId: sesiByNo.get(3) ?? null,
            judul: `Lembar Kerja Studi Kasus — Inisiasi 3 ${mk.kodeMk}`,
            tipe: 'pdf' as const,
            fileUrl: '/api/v1/storage/files/public-docs/buku-panduan-akademik-mystiepi.pdf',
            isLibraryMaster: false,
            uploadedById: dosenUserId,
          },
        ],
      });
    }

    // Pastikan setiap Sesi 0..8 memiliki bahan ajar inisiasi
    for (let sNo = 0; sNo <= 8; sNo++) {
      const targetSesiId = sesiByNo.get(sNo);
      if (!targetSesiId) continue;
      const countForSesi = await prisma.bahanAjar.count({ where: { sesiId: targetSesiId } });
      if (countForSesi === 0) {
        await prisma.bahanAjar.create({
          data: {
            mataKuliahId: mk.id,
            sesiId: targetSesiId,
            judul:
              sNo === 0
                ? `RAT & Kontrak Perkuliahan ${mk.kodeMk}`
                : `Materi Inisiasi ${sNo} — ${mk.namaMk}`,
            tipe: sNo % 2 === 0 ? 'pdf' : 'slide',
            fileUrl: '/api/v1/storage/files/public-docs/buku-panduan-akademik-mystiepi.pdf',
            isLibraryMaster: false,
            uploadedById: dosenUserId,
          },
        });
      }
    }

    const tugasDefs = [
      {
        sesiId: null,
        judul: `Analisis Studi Kasus ${mk.kodeMk}`,
        instruksi: `Susun analisis ringkas maksimal 3 halaman (PDF) terkait ${mk.namaMk}.`,
        lampiranUrl: '/api/v1/storage/files/public-docs/buku-panduan-akademik-mystiepi.pdf',
        deadlineAt: new Date(now.getTime() + 14 * 86400_000),
        allowLate: true,
        hardCutoffAt: new Date(now.getTime() + 17 * 86400_000),
      },
      {
        sesiId: sesiByNo.get(1) ?? null,
        judul: `Ringkasan Materi Pertemuan 1 — ${mk.kodeMk}`,
        instruksi: `Tuliskan poin utama kontrak kuliah dan studi kasus pengantar ${mk.namaMk} (maksimal 2 halaman PDF).`,
        lampiranUrl: null,
        deadlineAt: new Date(now.getTime() + 7 * 86400_000),
        allowLate: false,
        hardCutoffAt: null,
      },
      {
        sesiId: sesiByNo.get(3) ?? null,
        judul: `Tugas Tuton 1 — ${mk.kodeMk}`,
        instruksi: `Kerjakan soal evaluasi Inisiasi 1–3 pada modul ${mk.namaMk} dan unggah dalam format PDF.`,
        lampiranUrl: '/api/v1/storage/files/public-docs/buku-panduan-akademik-mystiepi.pdf',
        deadlineAt: new Date(now.getTime() + 10 * 86400_000),
        allowLate: true,
        hardCutoffAt: new Date(now.getTime() + 12 * 86400_000),
      },
      {
        sesiId: sesiByNo.get(5) ?? null,
        judul: `Tugas Tuton 2 — ${mk.kodeMk}`,
        instruksi: `Analisis penerapan praktis materi Inisiasi 4–5 pada studi kasus UMKM/Perbankan.`,
        lampiranUrl: null,
        deadlineAt: new Date(now.getTime() + 18 * 86400_000),
        allowLate: true,
        hardCutoffAt: new Date(now.getTime() + 20 * 86400_000),
      },
      {
        sesiId: sesiByNo.get(7) ?? null,
        judul: `Tugas Tuton 3 — ${mk.kodeMk}`,
        instruksi: `Susun laporan akhir mini riset sebagai persiapan Ujian Akhir Semester ${mk.kodeMk}.`,
        lampiranUrl: null,
        deadlineAt: new Date(now.getTime() + 24 * 86400_000),
        allowLate: false,
        hardCutoffAt: null,
      },
    ];

    for (const td of tugasDefs) {
      const exists = await prisma.tugas.findFirst({
        where: { kelasId: kelas.id, judul: td.judul },
        select: { id: true },
      });
      if (!exists) {
        await prisma.tugas.create({
          data: {
            kelasId: kelas.id,
            sesiId: td.sesiId,
            judul: td.judul,
            instruksi: td.instruksi,
            lampiranUrl: td.lampiranUrl,
            deadlineAt: td.deadlineAt,
            allowLate: td.allowLate,
            hardCutoffAt: td.hardCutoffAt,
          },
        });
      }
    }

    let disc = await prisma.discussion.findFirst({
      where: { kelasId: kelas.id, tipe: 'grup_kelas' },
    });
    if (!disc) {
      disc = await prisma.discussion.create({
        data: {
          kelasId: kelas.id,
          nama: `Forum Diskusi Tuton ${mk.kodeMk} - Kelas A`,
          tipe: 'grup_kelas',
        },
      });
    }

    for (const weekNo of [1, 2, 4, 6, 8]) {
      const targetSesiId = sesiByNo.get(weekNo);
      if (!targetSesiId) continue;
      const existingForum = await prisma.discussion.findFirst({
        where: { kelasId: kelas.id, sesiId: targetSesiId, tipe: 'forum_sesi' },
        select: { id: true },
      });
      if (!existingForum) {
        const forum = await prisma.discussion.create({
          data: {
            kelasId: kelas.id,
            sesiId: targetSesiId,
            nama: `Diskusi ${weekNo} — ${mk.kodeMk}`,
            tipe: 'forum_sesi',
          },
        });
        await prisma.chatMessage.create({
          data: {
            discussionId: forum.id,
            senderId: dosenUserId,
            message: `Silakan diskusikan topik Inisiasi ${weekNo} untuk mata kuliah ${mk.namaMk} di forum ini.`,
          },
        });
      }
    }
    const existingMsgCount = await prisma.chatMessage.count({ where: { discussionId: disc.id } });
    if (existingMsgCount === 0) {
      await prisma.chatMessage.createMany({
        data: [
          {
            discussionId: disc.id,
            senderId: dosenUserId,
            message: `Selamat datang di Tuton ${mk.namaMk}. Silakan pelajari Inisiasi 1–3, catat presensi tiap sesi, dan tuliskan pertanyaan Anda di forum ini.`,
          },
          {
            discussionId: disc.id,
            senderId: mhsProfiles[0].user.id,
            message: `Terima kasih Bapak/Ibu Dosen. Izin bertanya mengenai format pengumpulan Tugas Tuton 1, apakah wajib melampirkan referensi studi kasus?`,
          },
        ],
      });
    }

    const existingAnn = await prisma.announcement.count({ where: { kelasId: kelas.id } });
    if (existingAnn === 0) {
      await prisma.announcement.create({
        data: {
          kelasId: kelas.id,
          judul: `Jadwal Tuton & Tugas 1–3 (${mk.kodeMk})`,
          konten: `Seluruh inisiasi 1–8 telah terjadwal. Pastikan kehadiran minimal 75% dan kumpulkan Tugas Tuton 1, 2, dan 3 sebelum batas waktu.`,
          targetRole: 'mahasiswa',
          createdById: dosenUserId,
        },
      });
    }

    const existingExam = await prisma.exam.count({ where: { kelasId: kelas.id } });
    if (existingExam === 0) {
      await prisma.bankSoal.createMany({
        data: [
          {
            mataKuliahId: mk.id,
            tipe: 'pg',
            pertanyaan: `Manakah prinsip utama dalam ${mk.namaMk}?`,
            opsiJson: {
              a: 'Prinsip kehati-hatian (Prudential Principle) & akuntabilitas',
              b: 'Mengabaikan pencatatan arus kas',
              c: 'Spekulasi tanpa manajemen risiko',
              d: 'Menghindari audit internal',
            },
            kunciJawaban: 'a',
            bobotPoin: 50,
            createdById: dosenUserId,
          },
          {
            mataKuliahId: mk.id,
            tipe: 'pg',
            pertanyaan: `Tujuan utama evaluasi berkala pada ${mk.kodeMk} adalah?`,
            opsiJson: {
              a: 'Mengukur kinerja dan mitigasi risiko secara objektif',
              b: 'Menambah biaya operasional',
              c: 'Menghapus laporan keuangan',
              d: 'Menunda keputusan manajemen',
            },
            kunciJawaban: 'a',
            bobotPoin: 50,
            createdById: dosenUserId,
          },
        ],
      });

      await prisma.exam.create({
        data: {
          kelasId: kelas.id,
          jenis: 'quiz',
          judul: `Kuis Online ${mk.kodeMk} — ${mk.namaMk}`,
          windowStart: new Date(now.getTime() - 86400_000),
          windowEnd: new Date(now.getTime() + 30 * 86400_000),
          durasiMenit: 30,
          jumlahSoal: 2,
          isRandomized: false,
          passingGrade: 70,
          maxAttempts: 2,
          createdById: dosenUserId,
        },
      });
    }

    const existingTryout = await prisma.exam.count({
      where: { kelasId: kelas.id, jenis: 'tryout' },
    });
    if (existingTryout === 0) {
      await prisma.exam.create({
        data: {
          kelasId: kelas.id,
          jenis: 'tryout',
          judul: `Try Out & Simulasi UAS ${mk.kodeMk} — ${mk.namaMk}`,
          windowStart: new Date(now.getTime() - 86400_000),
          windowEnd: new Date(now.getTime() + 60 * 86400_000),
          durasiMenit: 45,
          jumlahSoal: 2,
          isRandomized: true,
          passingGrade: 65,
          maxAttempts: 5,
          createdById: dosenUserId,
        },
      });
    }
  }

  // KRS Enrollments untuk demo mahasiswa (mhs1 di 3 kelas pertama, lainnya di kelas berbeda)
  const krsAssignments = [
    { mhsIdx: 0, kelasIdx: 0, status: 'approved' as const },
    { mhsIdx: 0, kelasIdx: 1, status: 'approved' as const },
    { mhsIdx: 0, kelasIdx: 3, status: 'approved' as const },
    { mhsIdx: 1, kelasIdx: 0, status: 'approved' as const },
    { mhsIdx: 1, kelasIdx: 2, status: 'approved' as const },
    { mhsIdx: 2, kelasIdx: 3, status: 'approved' as const },
    { mhsIdx: 2, kelasIdx: 4, status: 'approved' as const },
    { mhsIdx: 3, kelasIdx: 5, status: 'approved' as const },
  ];

  let mhs1MnjEnrollmentId = '';
  for (const a of krsAssignments) {
    const mhs = mhsProfiles[a.mhsIdx];
    const kl = kelasRecords[a.kelasIdx];
    const enr = await prisma.enrollment.upsert({
      where: {
        mahasiswaId_kelasId: {
          mahasiswaId: mhs.profile.id,
          kelasId: kl.kelas.id,
        },
      },
      update: { status: a.status },
      create: {
        mahasiswaId: mhs.profile.id,
        kelasId: kl.kelas.id,
        status: a.status,
        approvedAt: now,
      },
    });
    if (a.mhsIdx === 0 && a.kelasIdx === 0) {
      mhs1MnjEnrollmentId = enr.id;
    }

    const sesi1 = await prisma.sesiKuliah.findFirst({
      where: { kelasId: kl.kelas.id, pertemuanKe: 1 },
      select: { id: true },
    });
    if (sesi1 && a.status === 'approved') {
      await prisma.presensi.upsert({
        where: {
          sesiId_mahasiswaId: { sesiId: sesi1.id, mahasiswaId: mhs.profile.id },
        },
        update: {},
        create: {
          sesiId: sesi1.id,
          mahasiswaId: mhs.profile.id,
          status: 'hadir',
          sumber: 'akses_materi',
        },
      });
    }
  }

  // Sample Submissions, Exam Attempts & Dispensasi untuk demo Dosen
  for (const idx of [0, 2]) {
    const kl = kelasRecords[idx];
    if (!kl) continue;
    const tugas = await prisma.tugas.findFirst({ where: { kelasId: kl.kelas.id } });
    if (tugas) {
      const mhsTarget = idx === 0 ? mhsProfiles[0] : mhsProfiles[1];
      await prisma.tugasSubmission.upsert({
        where: {
          tugasId_mahasiswaId: { tugasId: tugas.id, mahasiswaId: mhsTarget.profile.id },
        },
        update: {},
        create: {
          tugasId: tugas.id,
          mahasiswaId: mhsTarget.profile.id,
          fileUrl: '/api/v1/storage/tugas/demo-jawaban-studi-kasus.pdf',
          fileHash: 'a'.repeat(64),
          catatanMahasiswa: 'Berikut hasil analisis studi kasus dan perhitungan rasio keuangan.',
          status: idx === 0 ? 'graded' : 'submitted',
          ...(idx === 0
            ? {
                nilai: 88,
                feedbackDosen: 'Analisis tajam dan terstruktur dengan baik.',
                gradedById: kl.dosenUserId,
                gradedAt: now,
              }
            : {}),
        },
      });
    }

    const exam = await prisma.exam.findFirst({ where: { kelasId: kl.kelas.id } });
    const soals = await prisma.bankSoal.findMany({
      where: { mataKuliahId: kl.mk.id },
      take: 2,
    });
    if (exam && soals.length > 0) {
      const mhsTarget = idx === 0 ? mhsProfiles[0] : mhsProfiles[1];
      const existingAttempt = await prisma.examAttempt.findFirst({
        where: { examId: exam.id, userId: mhsTarget.user.id },
      });
      if (!existingAttempt) {
        const answers: Record<string, string> = {};
        for (const s of soals) {
          answers[s.id] = 'a';
        }
        await prisma.examAttempt.create({
          data: {
            examId: exam.id,
            userId: mhsTarget.user.id,
            attemptNo: 1,
            startedAt: new Date(now.getTime() - 1800_000),
            expiresAt: new Date(now.getTime() + 1800_000),
            submittedAt: new Date(now.getTime() - 900_000),
            status: 'graded',
            soalOrderJson: soals.map((s) => s.id),
            jawabanJson: answers,
            skorAkhir: 100,
            isPassed: true,
          },
        });
      }
    }

    if (tugas) {
      const mhsDisp = idx === 0 ? mhsProfiles[0] : mhsProfiles[1];
      const existingDisp = await prisma.izinDispensasi.findFirst({
        where: { kelasId: kl.kelas.id, mahasiswaId: mhsDisp.profile.id },
      });
      if (!existingDisp) {
        await prisma.izinDispensasi.create({
          data: {
            mahasiswaId: mhsDisp.profile.id,
            kelasId: kl.kelas.id,
            targetType: 'tugas',
            targetId: tugas.id,
            jenis: 'dinas_kerja',
            alasan: 'Mohon perpanjangan waktu pengumpulan tugas karena dinas luar kantor.',
            buktiUrl: '/api/v1/storage/dispensasi/surat-tugas-demo.pdf',
            status: 'pending',
          },
        });
      }
    }
  }

  // Finalize 1 nilai akhir untuk mhs1 agar LKAM langsung tampil dengan IPK
  if (mhs1MnjEnrollmentId) {
    await prisma.nilaiAkhir.upsert({
      where: { enrollmentId: mhs1MnjEnrollmentId },
      update: {},
      create: {
        enrollmentId: mhs1MnjEnrollmentId,
        skorPresensi: 95,
        skorTugas: 88,
        skorUts: 85,
        skorUas: 90,
        skorTotal: 88.75,
        nilaiHuruf: 'A',
        bobotMutu: 4.0,
        isLulus: true,
        isFinalized: true,
        finalizedAt: now,
        snapshotKodeMk: 'MNJ101',
        snapshotNamaMk: 'Manajemen Keuangan & Perbankan',
        snapshotSks: 3,
      },
    });
  }

  // Tambah 1 skema pelatihan BLENDED + enrollment peserta pelatihan untuk demo Instruktur/Asesor
  await prisma.skemaSertifikasi.upsert({
    where: { kodeSkema: 'TRN-MKT-BLD' },
    update: {},
    create: {
      kodeSkema: 'TRN-MKT-BLD',
      namaSkema: 'Digital Banking & UMKM Marketing (Blended)',
      deskripsi: 'Kombinasi sesi online & praktik tatap muka di STIEPI Business Lab.',
      academyCategory: 'DIGITAL_TECH',
      certificateType: 'COURSE_COMPLETION',
      programKind: 'PELATIHAN',
      deliveryMode: 'BLENDED',
      targetAudience: 'MAHASISWA_ONLY',
      lokasiOffline: 'STIEPI Business Lab, Kampus Padang',
      issuerName: 'STIEPI Professional Academy (LPK)',
      isCountedForGraduation: true,
      biaya: 0,
      durasiMenit: 150,
      passingGrade: 75,
      maxAttempts: 2,
      isPublished: true,
    },
  });

  await prisma.sertifikasiEnrollment.upsert({
    where: {
      userId_skemaId: { userId: mhsProfiles[0].user.id, skemaId: pelatihanOnline.id },
    },
    update: {},
    create: {
      userId: mhsProfiles[0].user.id,
      skemaId: pelatihanOnline.id,
      status: 'active',
    },
  });

  await prisma.sertifikasiEnrollment.upsert({
    where: {
      userId_skemaId: { userId: mhsProfiles[1].user.id, skemaId: pelatihanOnline.id },
    },
    update: {},
    create: {
      userId: mhsProfiles[1].user.id,
      skemaId: pelatihanOnline.id,
      status: 'active',
    },
  });

  // Active PMB Period (Gelombang 1)
  const existingPeriod = await prisma.pmbPeriod.findFirst({
    where: { tahunAkademikId: ta.id, jalur: 'reguler' },
  });
  if (!existingPeriod) {
    await prisma.pmbPeriod.create({
      data: {
        tahunAkademikId: ta.id,
        namaGelombang: 'Gelombang 1 — Reguler & Beasiswa 2026',
        jalur: 'reguler',
        biayaPendaftaran: 250000,
        openAt: new Date(now.getTime() - 7 * 86400_000),
        closeAt: new Date(now.getTime() + 60 * 86400_000),
        isActive: true,
      },
    });
  }

  // UT-style Multi-Semester History (Semester Genap 2025/2026) & Billing Demo untuk mhs1
  const taPrev = await prisma.tahunAkademik.upsert({
    where: { kode: '20252' },
    update: {},
    create: {
      kode: '20252',
      nama: 'Semester Genap 2025/2026',
      isActive: false,
      krsStartAt: new Date(now.getTime() - 180 * 86400_000),
      krsEndAt: new Date(now.getTime() - 150 * 86400_000),
    },
  });

  const histMkList = kelasRecords.slice(1, 3); // MNJ102 & MNJ201
  for (const [idx, rec] of histMkList.entries()) {
    const histKelas = await prisma.kelasKuliah.upsert({
      where: {
        mataKuliahId_tahunAkademikId_namaKelas: {
          mataKuliahId: rec.mk.id,
          tahunAkademikId: taPrev.id,
          namaKelas: 'A',
        },
      },
      update: {},
      create: {
        mataKuliahId: rec.mk.id,
        tahunAkademikId: taPrev.id,
        dosenId: dosenProfiles[0].profile.id,
        namaKelas: 'A',
        kuota: 40,
        bobotPresensi: 15,
        bobotTugas: 25,
        bobotUts: 30,
        bobotUas: 30,
        isActive: false,
      },
    });

    const histEnroll = await prisma.enrollment.upsert({
      where: {
        mahasiswaId_kelasId: {
          mahasiswaId: mhsProfiles[0].profile.id,
          kelasId: histKelas.id,
        },
      },
      update: {},
      create: {
        mahasiswaId: mhsProfiles[0].profile.id,
        kelasId: histKelas.id,
        status: 'approved',
        approvedAt: new Date(now.getTime() - 160 * 86400_000),
      },
    });

    await prisma.nilaiAkhir.upsert({
      where: { enrollmentId: histEnroll.id },
      update: {},
      create: {
        enrollmentId: histEnroll.id,
        skorPresensi: idx === 0 ? 92 : 88,
        skorTugas: idx === 0 ? 85 : 80,
        skorUts: idx === 0 ? 82 : 78,
        skorUas: idx === 0 ? 86 : 82,
        skorTotal: idx === 0 ? 85.45 : 81.2,
        nilaiHuruf: idx === 0 ? 'A' : 'B+',
        bobotMutu: idx === 0 ? 4.0 : 3.5,
        isLulus: true,
        isFinalized: true,
        finalizedAt: new Date(now.getTime() - 30 * 86400_000),
        snapshotKodeMk: rec.mk.kodeMk,
        snapshotNamaMk: rec.mk.namaMk,
        snapshotSks: rec.mk.sks,
      },
    });
  }

  // Billing / Transaksi SPP Demo untuk tab Status Pembayaran & Halaman Info Billing mahasiswa
  await prisma.transaction.upsert({
    where: { orderId: 'BILL-UT-20252-SPP' },
    update: {
      billingTitle: 'SPP Non-Pendas & Bahan Ajar Semester Genap 2025/2026',
      tahunAkademikId: taPrev.id,
      dueDate: new Date(now.getTime() - 150 * 86400_000),
    },
    create: {
      orderId: 'BILL-UT-20252-SPP',
      userId: mhsProfiles[0].user.id,
      itemType: 'TUITION',
      itemId: taPrev.id,
      billingTitle: 'SPP Non-Pendas & Bahan Ajar Semester Genap 2025/2026',
      tahunAkademikId: taPrev.id,
      dueDate: new Date(now.getTime() - 150 * 86400_000),
      amount: 2450000,
      status: 'settlement',
      paymentType: 'bank_transfer',
      paidAt: new Date(now.getTime() - 155 * 86400_000),
    },
  });

  await prisma.transaction.upsert({
    where: { orderId: 'BILL-UT-20261-SPP' },
    update: {
      billingTitle: 'SPP Non-Pendas & Bahan Ajar Semester Ganjil 2026/2027',
      tahunAkademikId: ta.id,
      dueDate: new Date(now.getTime() + 14 * 86400_000),
    },
    create: {
      orderId: 'BILL-UT-20261-SPP',
      userId: mhsProfiles[0].user.id,
      itemType: 'TUITION',
      itemId: ta.id,
      billingTitle: 'SPP Non-Pendas & Bahan Ajar Semester Ganjil 2026/2027',
      tahunAkademikId: ta.id,
      dueDate: new Date(now.getTime() + 14 * 86400_000),
      amount: 2500000,
      status: 'pending',
    },
  });

  // Kalender Akademik Demo untuk Tahun Akademik Aktif
  const existingEventsCount = await prisma.academicCalendarEvent.count({
    where: { tahunAkademikId: ta.id },
  });
  if (existingEventsCount === 0) {
    const y = now.getFullYear();
    const m = now.getMonth();
    await prisma.academicCalendarEvent.createMany({
      data: [
        {
          tahunAkademikId: ta.id,
          judul: 'BATAS REGISTRASI MATAKULIAH (KRS)',
          kategori: 'REGISTRASI',
          tanggalMulai: new Date(y, m, 1),
          tanggalSelesai: new Date(y, m, 18),
          deskripsi: 'Periode akhir pengisian dan persetujuan KRS semester berjalan.',
          isPublished: true,
          createdById: demoAdminAkademik.id,
        },
        {
          tahunAkademikId: ta.id,
          judul: 'BATAS PEMBAYARAN BILLING SPP & BAHAN AJAR',
          kategori: 'PEMBAYARAN',
          tanggalMulai: new Date(y, m, 5),
          tanggalSelesai: new Date(y, m, 22),
          deskripsi: 'Pembayaran tagihan SPP melalui Virtual Account / gerai mitra.',
          isPublished: true,
          createdById: demoAdminAkademik.id,
        },
        {
          tahunAkademikId: ta.id,
          judul: 'AKTIVASI TUTON & TUTORIAL ONLINE SESI 1-8',
          kategori: 'PERKULIAHAN',
          tanggalMulai: new Date(y, m, 10),
          tanggalSelesai: new Date(y, m + 1, 15),
          deskripsi: 'Pelaksanaan sesi diskusi, materi inisiasi, dan tugas tutorial online.',
          isPublished: true,
          createdById: demoAdminAkademik.id,
        },
        {
          tahunAkademikId: ta.id,
          judul: 'CETAK KARTU TANDA PESERTA UJIAN (KTPU)',
          kategori: 'UJIAN',
          tanggalMulai: new Date(y, m, 20),
          tanggalSelesai: new Date(y, m + 1, 5),
          deskripsi: 'Mahasiswa wajib mencetak KTPU sebelum pelaksanaan Ujian Akhir Semester.',
          isPublished: true,
          createdById: demoAdminAkademik.id,
        },
        {
          tahunAkademikId: ta.id,
          judul: 'UJIAN AKHIR SEMESTER (UAS)',
          kategori: 'UJIAN',
          tanggalMulai: new Date(y, m + 1, 10),
          tanggalSelesai: new Date(y, m + 1, 14),
          deskripsi: 'Pelaksanaan Ujian Akhir Semester online & tatap muka.',
          isPublished: true,
          createdById: demoAdminAkademik.id,
        },
      ],
    });
  }

  const phase5Summary = await seedPhase5UtCurriculum(prisma, {
    prodiMnjId: prodiMnj.id,
    prodiAktId: prodiAkt.id,
    prodiPkdId: prodiPkd.id,
    tahunAkademikId: ta.id,
    adminAkademikId: demoAdminAkademik.id,
    mhs2UserId: mhsProfiles[1].user.id,
    publicDocsDir,
    buildMinimalPdf,
  });

  await seedTutorialExtras(prisma, {
    demoPassHash,
    mhs1UserId: mhsProfiles[0].user.id,
    mhs1Id: mhsProfiles[0].profile.id,
    dosen1UserId: dosenProfiles[0].user.id,
  });

  console.log(
    `✅ Seed demo lengkap STIEPI + UT 8-Semester (${phase5Summary.coursesUpserted} MK, ${phase5Summary.bmpLinked} relasi BMP) selesai.`
  );
}

main()
  .catch((err) => {
    console.error('❌ Seed gagal:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
