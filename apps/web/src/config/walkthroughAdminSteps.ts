import type { WalkthroughGuide } from './walkthroughTypes';

export const ADMIN_WALKTHROUGHS: Record<string, WalkthroughGuide> = {
  'admin-akademik-akademik': {
    id: 'admin-akademik-akademik',
    pageTitle: 'Master Akademik',
    steps: [
      {
        target: '[data-tour="admin-master-stepper"]',
        title: 'Urutan Setup Semester',
        description:
          'Ikuti urutan 1 → 4: buat Program Studi dahulu, lalu Tahun Akademik aktif, lanjut Mata Kuliah, dan terakhir Buka Kelas Kuliah.',
      },
      {
        target: '[data-tour="admin-prodi-form"]',
        title: 'Program Studi & Kode',
        description:
          'Tambahkan Prodi baru (mis. MNJ, AKT) atau kelola daftar prodi aktif yang menjadi dasar kurikulum dan NIM mahasiswa.',
      },
      {
        target: '[data-tour="admin-mk-form"]',
        title: 'Mata Kuliah & Kode AUTO',
        description:
          'Isi kode MK secara manual atau ketik AUTO agar sistem membentuk kode berpola berdasarkan prodi dan semester secara otomatis.',
      },
    ],
  },
  'admin-akademik-kalender_ta': {
    id: 'admin-akademik-kalender_ta',
    pageTitle: 'Tahun Akademik, Kebijakan & Kalender',
    steps: [
      {
        title: 'Tahun Akademik Aktif & Kebijakan',
        description:
          'Aktifkan Tahun Akademik berjalan, atur Kebijakan Akademik (Gate Presensi Sesi, batas telat, bobot Tuton, min UAS), dan kelola Kalender Akademik.',
      },
    ],
  },
  'admin-akademik-kelas_jadwal': {
    id: 'admin-akademik-kelas_jadwal',
    pageTitle: 'Kelas, Jadwal & Import KRS',
    steps: [
      {
        title: 'Buka Kelas & Import KRS SIADAK',
        description:
          'Buka kelas perkuliahan dengan memilih Mata Kuliah, Tahun Akademik, Dosen Pengampu, dan kuota, lalu gunakan Import KRS SIADAK untuk memasukkan KRS massal.',
      },
    ],
  },
  'admin-akademik-pmb': {
    id: 'admin-akademik-pmb',
    pageTitle: 'PMB, CBT & Konversi NIM',
    steps: [
      {
        title: 'Gelombang PMB, CBT & Konversi NIM',
        description:
          'Buka gelombang PMB, atur soal CBT seleksi, verifikasi pendaftar yang lulus, lalu jalankan Konversi NIM agar otomatis menjadi akun mahasiswa aktif.',
      },
    ],
  },
  'admin-akademik-berkas': {
    id: 'admin-akademik-berkas',
    pageTitle: 'Verifikasi Berkas Mahasiswa',
    steps: [
      {
        title: 'Audit Berkas Pendaftar & Mahasiswa',
        description:
          'Periksa dokumen Ijazah, KTP, dan Surat Keabsahan. Klik Setujui jika valid atau Minta Revisi beserta catatan yang jelas.',
      },
    ],
  },
  'admin-akademik-users': {
    id: 'admin-akademik-users',
    pageTitle: 'Akun Sivitas & Dosen PA',
    steps: [
      {
        title: 'Kelola Akun & Tetapkan Dosen PA',
        description:
          'Buat akun Dosen atau Mahasiswa baru (NIM/NIDN bisa AUTO) serta pasangkan setiap mahasiswa dengan Dosen Pembimbing Akademik (PA).',
      },
    ],
  },
  'admin-akademik-tuition': {
    id: 'admin-akademik-tuition',
    pageTitle: 'Tagihan SPP & Rekonsiliasi',
    steps: [
      {
        title: 'Terbitkan & Verifikasi Pembayaran SPP',
        description:
          'Terbitkan tagihan SPP per mahasiswa atau massal per angkatan, lalu konfirmasi pembayaran manual atau sinkronkan status transaksi Midtrans.',
      },
    ],
  },
  'admin-akademik-kontrol': {
    id: 'admin-akademik-kontrol',
    pageTitle: 'Pengumuman, BAP & Reopen Nilai',
    steps: [
      {
        title: 'Kontrol Operasional Perkuliahan',
        description:
          'Publikasikan pengumuman global kampus, pantau BAP mengajar dosen, setujui/tinjau pindah jadwal sesi, dan buka kembali (Reopen) nilai kelas yang sudah terkunci.',
      },
    ],
  },
  'admin-akademik-layanan': {
    id: 'admin-akademik-layanan',
    pageTitle: 'Tiket PPID & Ubah Data',
    steps: [
      {
        title: 'Layanan Publik & Permohonan Ubah Data',
        description:
          'Tindak lanjuti tiket informasi publik/pengaduan PPID serta setujui atau tolak permohonan perubahan biodata mahasiswa.',
      },
    ],
  },
  'admin-akademik-cms': {
    id: 'admin-akademik-cms',
    pageTitle: 'Pusat Unduh & CMS Berita',
    steps: [
      {
        title: 'Publikasi Berita & Dokumen Resmi',
        description:
          'Unggah dokumen resmi (Panduan, SK Akreditasi, Kalender) ke Pusat Unduh dan kelola artikel berita serta agenda kampus.',
      },
    ],
  },
  'admin-academy-skema': {
    id: 'admin-academy-skema',
    pageTitle: 'Skema Pelatihan & LSP',
    steps: [
      {
        title: 'Kelola Skema & Tugaskan Asesor',
        description:
          'Buat skema pelatihan atau sertifikasi LSP (tentukan target Mahasiswa/Umum dan biaya), lalu tugaskan Instruktur/Asesor pada skema tersebut.',
      },
    ],
  },
  'admin-academy-ujian': {
    id: 'admin-academy-ujian',
    pageTitle: 'Ujian CBT Sertifikasi',
    steps: [
      {
        title: 'Jadwal & Paket Soal Sertifikasi',
        description:
          'Atur jadwal ujian kompetensi CBT dan kelola butir soal PG/Esai untuk skema sertifikasi LSP.',
      },
    ],
  },
  'admin-academy-sertifikat': {
    id: 'admin-academy-sertifikat',
    pageTitle: 'Penerbitan Sertifikat QR',
    steps: [
      {
        title: 'Terbitkan Sertifikat Resmi',
        description:
          'Terbitkan sertifikat kompetensi peserta yang telah lulus; setiap sertifikat otomatis mendapat kode verifikasi QR.',
      },
    ],
  },
  'admin-academy-transaksi': {
    id: 'admin-academy-transaksi',
    pageTitle: 'Transaksi Academy & LSP',
    steps: [
      {
        title: 'Pantau Pembayaran Pelatihan',
        description:
          'Verifikasi status pembayaran pendaftaran skema pelatihan/sertifikasi berbayar dari mahasiswa maupun peserta umum.',
      },
    ],
  },
  'admin-academy-tiket': {
    id: 'admin-academy-tiket',
    pageTitle: 'Tiket Bantuan Academy',
    steps: [
      {
        title: 'Respon Pertanyaan Peserta',
        description:
          'Jawab tiket kendala pendaftaran, pembayaran, atau sertifikat dari peserta pelatihan dan sertifikasi.',
      },
    ],
  },
};
