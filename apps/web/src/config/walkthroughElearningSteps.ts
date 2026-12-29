import type { WalkthroughGuide } from './walkthroughTypes';

export const ELEARNING_WALKTHROUGHS: Record<string, WalkthroughGuide> = {
  'elearning-dashboard': {
    id: 'elearning-dashboard',
    pageTitle: 'Dasbor Kelasku',
    steps: [
      {
        title: 'Pilih Kelas Perkuliahan',
        description:
          'Cari kelas berdasarkan kode atau nama mata kuliah, lalu klik tombol masuk untuk membuka Sesi 0–8 (Mahasiswa) atau mengelola kelas (Dosen).',
      },
    ],
  },
  'student-sesi': {
    id: 'student-sesi',
    pageTitle: 'Sesi & Belajar (0–8)',
    steps: [
      {
        target: '[data-tour="sesi-tabs"]',
        title: '1. Pilih Pertemuan (Sesi 0–8)',
        description:
          'Sesi 0 berisi orientasi & tata tertib. Sesi 1–8 adalah pertemuan mingguan yang berisi presensi, sub-modul materi, diskusi, dan tugas.',
      },
      {
        target: '[data-tour="sesi-attendance"]',
        title: '2. Catat Presensi Terlebih Dahulu',
        description:
          'Jika kelas memakai Gate Presensi, Anda wajib mencatat kehadiran (atau memasukkan PIN dari dosen) agar sub-modul materi dan forum terbuka.',
      },
      {
        target: '[data-tour="sesi-content"]',
        title: '3. Pelajari Sub-Modul, Diskusi & Tugas',
        description:
          'Buka tiap file/video pada Sub-Modul hingga muncul tanda "Sudah Dibaca ✓", lalu berpartisipasi di forum dan kumpulkan tugas sebelum tenggat.',
      },
    ],
  },
  'student-materi': {
    id: 'student-materi',
    pageTitle: 'Materi & Bahan Ajar',
    steps: [
      {
        title: 'Sub-Modul Sesi, RBV & Pintasan AI',
        description:
          'Lihat seluruh sub-modul per sesi beserta modul referensi RBV. Klik "Tanya AI" pada materi mana pun jika butuh ringkasan atau contoh kasus.',
      },
    ],
  },
  'student-tanya-ai': {
    id: 'student-tanya-ai',
    pageTitle: 'Tanya Asisten AI',
    steps: [
      {
        title: 'Diskusi Belajar Bersama Asisten AI',
        description:
          'Pilih "Fokus Materi" di bagian atas agar jawaban AI lebih tepat sasaran, lalu klik chip pertanyaan cepat atau ketik pertanyaan Anda sendiri.',
      },
    ],
  },
  'student-ujian': {
    id: 'student-ujian',
    pageTitle: 'Ujian & Kuis Kelas',
    steps: [
      {
        title: 'Pelaksanaan Kuis, UTS & UAS',
        description:
          'Perhatikan jendela waktu mulai/selesai dan durasi ujian. Pastikan koneksi stabil sebelum menekan Mulai Ujian.',
      },
    ],
  },
  'student-izin': {
    id: 'student-izin',
    pageTitle: 'Izin & Dispensasi',
    steps: [
      {
        title: 'Ajukan Izin Sesi atau Perpanjangan Tugas',
        description:
          'Klik tombol Ajukan Izin / Dispensasi, pilih apakah untuk presensi sesi atau tenggat tugas, tulis alasan min. 10 karakter, dan unggah bukti pendukung.',
      },
    ],
  },
  'student-nilai': {
    id: 'student-nilai',
    pageTitle: 'Nilai & Progres Kelas',
    steps: [
      {
        title: 'Pantau Bobot & Syarat Nilai Tuton',
        description:
          'Lihat progres kehadiran, forum, tugas, serta rincian bobot nilai akhir. Perhatikan syarat ambang minimal UAS agar kontribusi Tuton diperhitungkan.',
      },
    ],
  },
  'exam-runner': {
    id: 'exam-runner',
    pageTitle: 'Lembar Ujian CBT',
    steps: [
      {
        title: 'Aturan Pengerjaan Ujian',
        description:
          'Jawaban tersimpan otomatis saat Anda memilih opsi/mengetik. Jangan berpindah tab browser karena perpindahan tab tercatat, dan pastikan klik konfirmasi saat mengumpulkan.',
      },
    ],
  },
  'dosen-materi': {
    id: 'dosen-materi',
    pageTitle: 'Alur Pertemuan Dosen (Sesi 0–8)',
    steps: [
      {
        target: '[data-tour="dosen-sesi-selector"]',
        title: '1. Pilih Sesi yang Dikelola',
        description:
          'Pilih Sesi 0 (Pendahuluan) hingga Sesi 8 untuk mengelola pengantar sesi, sub-modul, presensi, diskusi, dan tugas di satu tempat.',
      },
      {
        target: '[data-tour="dosen-submodul-area"]',
        title: '2. Buat Sub-Modul & Unggah Bahan Ajar',
        description:
          'Kelompokkan PDF, Slide, Video Pembelajaran, atau Tautan ke dalam Sub-Modul agar mahasiswa belajar terstruktur.',
      },
    ],
  },
  'dosen-presensi': {
    id: 'dosen-presensi',
    pageTitle: 'Presensi & BAP Mengajar',
    steps: [
      {
        title: 'Atur Gate Presensi & Simpan BAP',
        description:
          'Pilih mode buka presensi (Otomatis Jadwal atau Manual PIN), ubah status manual mahasiswa (wajib isi alasan), atau unggah CSV, lalu isi Berita Acara Perkuliahan (BAP).',
      },
    ],
  },
  'dosen-tugas': {
    id: 'dosen-tugas',
    pageTitle: 'Tugas Kuliah Dosen',
    steps: [
      {
        title: 'Buat Tugas & Nilai Pengumpulan',
        description:
          'Atur judul, tenggat waktu, izin kumpul terlambat, lalu periksa dan beri nilai pada jawaban yang diunggah mahasiswa.',
      },
    ],
  },
  'dosen-ujian': {
    id: 'dosen-ujian',
    pageTitle: 'Ujian & Koreksi Esai',
    steps: [
      {
        title: 'Jadwalkan Ujian & Koreksi Jawaban',
        description:
          'Buat jadwal Kuis/UTS/UAS dari Bank Soal, pantau attempt mahasiswa, dan beri nilai manual untuk soal bertipe Esai.',
      },
    ],
  },
  'dosen-bank-soal': {
    id: 'dosen-bank-soal',
    pageTitle: 'Bank Soal Mata Kuliah',
    steps: [
      {
        title: 'Kelola Koleksi Soal PG & Esai',
        description:
          'Simpan butir soal berdasarkan tingkat kesulitan dan topik agar dapat dipakai ulang atau diacak otomatis ke dalam paket ujian.',
      },
    ],
  },
  'dosen-diskusi': {
    id: 'dosen-diskusi',
    pageTitle: 'Forum Diskusi Kelas',
    steps: [
      {
        title: 'Moderasi & Penilaian Diskusi',
        description:
          'Buat topik diskusi per sesi dan beri skor keaktifan mahasiswa pada forum yang bertanda Dinilai.',
      },
    ],
  },
  'dosen-izin': {
    id: 'dosen-izin',
    pageTitle: 'Persetujuan Izin / Dispensasi',
    steps: [
      {
        title: 'Tinjau Permohonan Mahasiswa',
        description:
          'Periksa bukti yang diunggah mahasiswa, lalu Setujui atau Tolak izin tidak hadir maupun perpanjangan tenggat tugas.',
      },
    ],
  },
  'dosen-nilai': {
    id: 'dosen-nilai',
    pageTitle: 'Rekap Absen & Nilai Akhir',
    steps: [
      {
        title: 'Finalisasi Nilai Kelas',
        description:
          'Tinjau rekap kehadiran dan seluruh komponen nilai mahasiswa, lalu finalisasi nilai akhir (jika perlu perubahan setelah dikunci, ajukan Reopen Nilai ke Admin Akademik).',
      },
    ],
  },
};
