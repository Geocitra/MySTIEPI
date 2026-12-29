import type { WalkthroughGuide } from './walkthroughTypes';

export const ACADEMIC_WALKTHROUGHS: Record<string, WalkthroughGuide> = {
  'dashboard-beranda': {
    id: 'dashboard-beranda',
    pageTitle: 'Beranda Portal',
    steps: [
      {
        target: '[data-tour="beranda-summary"]',
        title: 'Ringkasan Status Anda',
        description:
          'Kartu di atas menampilkan ringkasan akademik, tagihan, atau tugas terbaru sesuai peran akun Anda.',
      },
      {
        target: '[data-tour="topbar-elearning"]',
        title: 'Masuk ke Ruang Belajar / Mengajar',
        description:
          'Gunakan tombol Buka E-Learning di kanan atas (untuk Dosen & Mahasiswa) untuk masuk ke kelas perkuliahan Tuton Sesi 0–8.',
      },
    ],
  },
  'dashboard-profile': {
    id: 'dashboard-profile',
    pageTitle: 'Profil, Biodata & Berkas',
    steps: [
      {
        title: 'Biodata Resmi, Berkas & Ubah Data',
        description:
          'Lengkapi biodata standar PDDIKTI, unggah berkas wajib (KTP/Ijazah), ajukan Permohonan Ubah Data bila ada kesalahan, dan perbarui kata sandi secara berkala.',
      },
    ],
  },
  'student-krs': {
    id: 'student-krs',
    pageTitle: 'KRS & Kelas Perkuliahan',
    steps: [
      {
        target: '[data-tour="krs-workspace"]',
        title: '1. Pengaturan Layanan & Billing KRS',
        description:
          'Pilih Wilayah Ujian (UPBJJ) dan Skema Layanan (SIPAS atau Non-SIPAS). Setelah memilih kelas, terbitkan Tagihan Registrasi di panel ini.',
      },
      {
        target: '[data-tour="krs-enrolled"]',
        title: '2. Kelas Aktif & Aktivasi Tuton',
        description:
          'Kelas berstatus Draft masih bisa dibatalkan. Setelah disetujui PA / lunas, klik "Aktivasi Tuton & Masuk Kelas" sebelum mengakses materi.',
      },
      {
        target: '[data-tour="krs-catalog"]',
        title: '3. Katalog Kelas Semester Ini',
        description:
          'Cari mata kuliah yang dibuka semester berjalan lalu klik Ambil Kelas untuk menambahkannya ke KRS Anda.',
      },
    ],
  },
  'student-tuton': {
    id: 'student-tuton',
    pageTitle: 'Aktivasi & Tata Tertib Tuton',
    steps: [
      {
        title: 'Persetujuan Tutorial Online (Tuton)',
        description:
          'Setujui tata tertib perkuliahan daring agar seluruh kelas KRS yang sudah disetujui PA dapat langsung diakses di E-Learning.',
      },
    ],
  },
  'student-billing': {
    id: 'student-billing',
    pageTitle: 'Tagihan & Pembayaran',
    steps: [
      {
        target: '[data-tour="billing-summary"]',
        title: 'Ringkasan Tagihan Anda',
        description:
          'Pantau total tagihan yang sudah lunas maupun yang masih menunggu pembayaran.',
      },
      {
        target: '[data-tour="billing-history"]',
        title: 'Riwayat & Tombol Bayar',
        description:
          'Gunakan filter status atau kotak pencarian untuk mencari nomor tagihan, lalu klik Bayar pada transaksi berstatus Belum Terbayar.',
      },
    ],
  },
  'student-ktpu': {
    id: 'student-ktpu',
    pageTitle: 'e-KTM & KTPU Ujian',
    steps: [
      {
        title: 'Kartu Identitas & Jadwal Ujian Resmi',
        description:
          'Periksa jadwal Quiz/UTS/UAS Anda serta unduh PDF resmi KTPU untuk dibawa atau ditunjukkan saat pelaksanaan ujian.',
      },
    ],
  },
  'student-lkam': {
    id: 'student-lkam',
    pageTitle: 'Transkrip & LKAM',
    steps: [
      {
        title: 'Lembar Kemajuan Akademik Mahasiswa',
        description:
          'Lihat progres SKS lulus, IPS/IPK, dan status kesiapan kelulusan/yudisium, atau unduh salinan PDF resmi LKAM.',
      },
    ],
  },
  'student-nilai-ujian': {
    id: 'student-nilai-ujian',
    pageTitle: 'Daftar Nilai per Masa',
    steps: [
      {
        title: 'Rincian Nilai Akhir Mata Kuliah',
        description:
          'Pantau nilai tugas, diskusi, UTS, UAS, serta nilai huruf akhir pada setiap masa registrasi.',
      },
    ],
  },
  'student-pengumuman': {
    id: 'student-pengumuman',
    pageTitle: 'Pengumuman Kampus',
    steps: [
      {
        title: 'Informasi Resmi Akademik',
        description:
          'Gunakan pencarian untuk menemukan pengumuman jadwal KRS, pembayaran SPP, atau kalender akademik terbaru.',
      },
    ],
  },
  'student-penjadwalan': {
    id: 'student-penjadwalan',
    pageTitle: 'Simulasi Jadwal Ujian',
    steps: [
      {
        title: 'Cek Bentrok Kode Waktu Ujian',
        description:
          'Pastikan mata kuliah yang Anda ambil tidak memiliki kode waktu ujian yang bentrok pada hari yang sama.',
      },
    ],
  },
  'student-academy': {
    id: 'student-academy',
    pageTitle: 'STIEPI Academy & LSP',
    steps: [
      {
        target: '[data-tour="academy-catalog"]',
        title: '1. Pilih Program Pelatihan / Sertifikasi',
        description:
          'Daftar skema pelatihan atau uji kompetensi LSP yang sesuai dengan target peserta Anda.',
      },
      {
        target: '[data-tour="academy-enrollments"]',
        title: '2. Lengkapi Pembayaran & Pra-Asesmen',
        description:
          'Untuk skema sertifikasi LSP, unggah URL portofolio dan catatan asesmen mandiri (APL-01/02) agar asesor dapat memverifikasi kelayakan Anda.',
      },
    ],
  },
  'dosen-perwalian': {
    id: 'dosen-perwalian',
    pageTitle: 'Perwalian KRS PA',
    steps: [
      {
        title: 'Persetujuan KRS Mahasiswa Bimbingan',
        description:
          'Periksa daftar mahasiswa bimbingan PA Anda, tinjau mata kuliah yang diambil beserta alasannya, lalu setujui KRS yang memenuhi syarat.',
      },
    ],
  },
  'asesor-academy': {
    id: 'asesor-academy',
    pageTitle: 'Panel Instruktur & Asesor LSP',
    steps: [
      {
        title: 'Asesmen Peserta & Penerbitan Sertifikat',
        description:
          'Periksa pengajuan Pra-Asesmen APL-01/02, catat kehadiran pelatihan, dan tetapkan kelulusan kompeten peserta.',
      },
    ],
  },
};
