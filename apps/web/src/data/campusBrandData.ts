import type {
  CampusInfo,
  IncubationPhase,
  NavGroup,
  NavItem,
} from '../types/campus';

export const CAMPUS_INFO: CampusInfo = {
  shortName: 'STIEPI',
  officialName: 'STIE Perbankan Indonesia',
  foundedDate: '9 Juni 2000',
  foundedYear: '2000',
  skNumber: 'SK Mendiknas RI No. 76/D/O/2000',
  foundation: 'Yayasan Bina Sejahtera (Inisiator & Ekosistem Bank Nagari)',
  historySummary:
    'Diprakarsai oleh unsur pimpinan, perusahaan penyertaan, dan pensiunan Bank Nagari. Sebelum mendirikan STIEPI, yayasan telah aktif menyelenggarakan pendidikan perbankan melalui program Professional Banker (LDKP) dan Professional Bankers Development Programme (PBDP).',
  address: 'Jl. Bunda Raya, Ulak Karang Utara, Kec. Padang Utara',
  city: 'Kota Padang, Sumatera Barat',
  phone: '(0751) 7053735',
  email: 'info@stiepi.ac.id',
  instagram: '@stie_perbankan',
  instagramUrl: 'https://instagram.com/stie_perbankan',
  facebook: 'STIE Perbankan Indonesia',
  websiteUrl: 'https://stiepi.ac.id',
  siadakUrl: 'https://www.siadak.stiepi.ac.id/mhs/',
  pmbUrl: 'https://stiepi.ac.id/hal-pmb-20242025.html',
  ojsUrl: 'https://ojs.stiepi.ac.id/',
  vision2029:
    'Menjadi Sekolah Tinggi Terkemuka di Wilayah Sumatera Dalam Bidang Pendidikan Keuangan dan Perbankan Tahun 2029.',
  missions: [
    'Melaksanakan proses pengajaran dalam bidang Akuntansi dan Manajemen melalui penguasaan konsep keilmuan dan pencapaian kompetensi (KKNI).',
    'Melaksanakan penelitian terutama di bidang Akuntansi dan Manajemen.',
    'Melaksanakan Pengabdian Kepada Masyarakat dalam lingkup bidang Akuntansi, Manajemen, serta Perbankan.',
    'Mengembangkan kerjasama dengan berbagai lembaga/instansi terkait dan stakeholders untuk keberlanjutan pelaksanaan program pendidikan.',
  ],
};

export const CAMPUS_FACTS = [
  { value: '2000', label: 'Tahun Berdiri', detail: 'SK Mendiknas RI No. 76/D/O/2000' },
  { value: 'LAMEMBA', label: 'Akreditasi Prodi', detail: 'S1 Manajemen & S1 Akuntansi' },
  { value: '2+ Sertifikat', label: 'Four Future Assets', detail: 'Pelatihan & LSP Wajib Lulus' },
  { value: '06 Tracks', label: 'Business Sandbox', detail: 'Inkubator & Praktik Usaha Nyata' },
] as const;

export const CAMPUS_TRUST_BADGES = [
  {
    code: '01 // LEGALITAS',
    title: 'Terakreditasi LAMEMBA',
    desc: 'Program studi S1 Manajemen & S1 Akuntansi terakreditasi resmi dan terdaftar di PDDikti.',
  },
  {
    code: '02 // PRAKTIK INDUSTRI',
    title: 'Ekosistem Bank Nagari',
    desc: 'Berakar dari LDKP & PBDP dengan kurikulum keuangan dan perbankan terapan.',
  },
  {
    code: '03 // KOMPETENSI',
    title: 'Pelatihan → Sertifikasi LSP',
    desc: 'Mahasiswa dibekali pelatihan Online/Offline di lab kampus sebelum uji kompetensi BNSP.',
  },
  {
    code: '04 // DIGITAL CAMPUS',
    title: 'Portal Terpadu MySTIEPI',
    desc: 'Satu akun terintegrasi untuk KRS, LMS, Ruang Baca Virtual, Ujian Online, & Transkrip LKAM.',
  },
] as const;

export const CAMPUS_LIFE_ITEMS = [
  {
    tag: 'ORGANISASI',
    title: 'BEM & HIMA Prodi',
    desc: 'Wadah kepemimpinan mahasiswa S1 Manajemen dan S1 Akuntansi STIEPI Padang.',
  },
  {
    tag: 'UKM // KOMUNITAS',
    title: 'UKM Kewirausahaan & Pasar Modal',
    desc: 'Klub investasi, riset keuangan, dan inkubasi bisnis menuju STIEPI Investor Day.',
  },
  {
    tag: 'LAB OFFLINE',
    title: 'Mini Bank & Business Lab',
    desc: 'Fasilitas praktik perbankan, akuntansi, dan pelatihan tatap muka di kampus Ulak Karang.',
  },
  {
    tag: 'DAMPAK UMKM',
    title: 'STIEPI Berdampak & Abdimas',
    desc: 'Pendampingan pembukuan keuangan, pemasaran digital, dan riset terapan untuk UMKM Sumatera Barat.',
  },
] as const;

export const ACADEMIC_CALENDAR_TIMELINE = [
  { period: 'AGUSTUS – SEPTEMBER 2026', title: 'PMB Gelombang Akhir & Pengisian KRS Ganjil' },
  { period: 'OKTOBER 2026', title: 'Perkuliahan Hybrid, RBV & Batch Pelatihan Offline/Online' },
  { period: 'NOVEMBER – DESEMBER 2026', title: 'UTS, Uji Kompetensi & STIEPI Investor Day' },
  { period: 'JANUARI 2027', title: 'UAS, Finalisasi Nilai LKAM & Penerbitan Sertifikat QR' },
] as const;

export const NAV_ITEMS: NavItem[] = [
  { label: 'HOME', to: '/' },
  { label: 'PROFIL & PRODI', to: '/academics' },
  { label: 'ECOSYSTEM', to: '/ecosystem', tag: '06' },
  { label: 'INVESTOR DAY', to: '/investor-day' },
  { label: 'PELATIHAN HUB', to: '/lsp', tag: 'OPEN' },
  { label: 'PMB ONLINE', to: '/pmb' },
  { label: 'PPID', to: '/ppid' },
  { label: 'PUSAT UNDUH', to: '/unduh' },
  { label: 'BERITA & AGENDA', to: '/berita' },
];

export const NAV_GROUPS: NavGroup[] = [
  { label: 'HOME', to: '/' },
  {
    label: 'TENTANG KAMI',
    children: [
      {
        label: 'Sekilas Tentang STIEPI',
        description: 'Sejarah berdiri tahun 2000, Visi Misi, Tujuan, & Makna Lambang.',
        to: '/tentang/sekilas',
      },
      {
        label: 'Struktur Organisasi & Pimpinan',
        description: 'Ketua, Wakil Ketua, Senat Akademik, Kaprodi, & Unit Layanan.',
        to: '/tentang/pimpinan',
      },
      {
        label: 'Fakta, Akreditasi & Angka',
        description: 'Kredibilitas LAMEMBA, Ekosistem Bank Nagari, & Rekam Jejak.',
        to: '/tentang/fakta-angka',
      },
      {
        label: 'Tur Kampus (Virtual 360° & Peta)',
        description: 'Panorama interaktif fasilitas kampus & peta lokasi Ulak Karang.',
        to: '/tentang/tur-kampus',
      },
    ],
  },
  {
    label: 'KAMPUS & PRODI',
    children: [
      {
        label: 'S1 Manajemen (LAMEMBA)',
        description: 'Gelar S.M. — Fokus Manajemen Keuangan, Perbankan & Kewirausahaan.',
        to: '/prodi/manajemen',
      },
      {
        label: 'S1 Akuntansi (LAMEMBA)',
        description: 'Gelar S.Ak. — Fokus Akuntansi Perbankan, Audit & Perpajakan.',
        to: '/prodi/akuntansi',
      },
      {
        label: 'Kehidupan Kampus & Organisasi',
        description: 'BEM, HIMA, UKM Pasar Modal, STIEPI Berdampak & Kalender Akademik.',
        to: '/kehidupan-kampus',
      },
      {
        label: 'Kehidupan di Padang',
        description: 'Landmark Padang, budaya Minangkabau, biaya hidup & akses kampus.',
        to: '/kehidupan-kampus/padang',
      },
    ],
  },
  {
    label: 'AKADEMI & LAB',
    children: [
      {
        label: 'Mini Bank & Business Lab',
        description: '6 jalur praktik perbankan, akuntansi, & kewirausahaan terapan.',
        to: '/ecosystem',
        tag: 'LAB',
      },
      {
        label: 'Investor Day & Venture Network',
        description: 'Pitch Clinic, Demo Day semesteran, & Four Future Assets mahasiswa.',
        to: '/investor-day',
      },
      {
        label: 'Pelatihan Hub',
        description: 'Pelatihan Online/Offline prasyarat menuju sertifikasi kompetensi BNSP.',
        to: '/lsp',
        tag: 'LSP',
      },
      {
        label: 'Verifikasi Sertifikat QR',
        description: 'Cek keaslian sertifikat LSP maupun seminar menggunakan Token UUID.',
        to: '/verify',
      },
    ],
  },
  {
    label: 'LAYANAN',
    children: [
      {
        label: 'Pendaftaran & Lacak PMB',
        description: 'Daftar S1 online dan cek status kelulusan dengan nomor pendaftaran.',
        to: '/pmb',
      },
      {
        label: 'Berita & Agenda Kampus',
        description: 'Kabar kegiatan sivitas, pengabdian UMKM, dan kalender acara.',
        to: '/berita',
      },
      {
        label: 'Pusat Unduh Dokumen',
        description: 'Download SK Akreditasi, Kalender Akademik, Panduan, & Laporan AMI.',
        to: '/unduh',
      },
      {
        label: 'PPID & Pengaduan Layanan',
        description: 'Ajukan permohonan informasi publik, pengaduan anonim, & lacak tiket.',
        to: '/ppid',
      },
    ],
  },
];

export const CAMPUS_UNITS = [
  {
    code: 'ADAK',
    name: 'Biro Administrasi Akademik',
    desc: 'Layanan KRS, jadwal perkuliahan, ujian, nilai akhir (LKAM), dan registrasi mahasiswa.',
  },
  {
    code: 'ADUM',
    name: 'Biro Administrasi Umum & Keuangan',
    desc: 'Pengelolaan sarana kampus, administrasi umum, dan layanan pembayaran terintegrasi.',
  },
  {
    code: 'ICT',
    name: 'Unit Teknologi Informasi & LMS',
    desc: 'Pengelolaan portal MySTIEPI, Ruang Baca Virtual (RBV), ujian online, dan infrastruktur digital.',
  },
  {
    code: 'PUSTAKA',
    name: 'Perpustakaan & Digital Repository',
    desc: 'Koleksi literatur perbankan, manajemen, akuntansi, akses jurnal OJS, dan bahan ajar.',
  },
  {
    code: 'LPM',
    name: 'Lembaga Penjaminan Mutu',
    desc: 'Audit Mutu Internal (AMI), akreditasi LAMEMBA, dan standar mutu pembelajaran KKNI.',
  },
  {
    code: 'UPPM',
    name: 'Unit Penelitian & Pengabdian',
    desc: 'Koordinasi riset dosen/mahasiswa, pengabdian UMKM, dan publikasi ilmiah berkala.',
  },
  {
    code: 'KARIR',
    name: 'Pusat Karir, Bursa Kerja & Alumni',
    desc: 'Coaching magang, bursa kerja perbankan/industri, dan jejaring 800+ alumni STIEPI.',
  },
  {
    code: 'PPID',
    name: 'Pejabat Pengelola Informasi & Dokumentasi',
    desc: 'Layanan keterbukaan informasi publik, dokumen akreditasi, dan pengaduan layanan.',
  },
];

export const MARQUEE_ITEMS: string[] = [
  'PROJECT-BASED BUSINESS CAMPUS',
  'S1 MANAJEMEN & AKUNTANSI (LAMEMBA)',
  'EKOSISTEM YAYASAN BINA SEJAHTERA // BANK NAGARI',
  'OPEN LSP CERTIFICATION — TERBUKA UNTUK UMUM',
  'PADANG // JL. BUNDA RAYA, ULAK KARANG',
  'SIADAK • PMB • OJS • BURSA KERJA',
];

export const MANIFESTO_PILLARS = [
  {
    num: '01',
    title: 'PROJECT-BASED LEARNING',
    body: 'Kuliah S1 tetap berjalan resmi dan terakreditasi, namun ruang belajarmu diperluas lewat proyek bisnis nyata—mulai dari F&B, retail brand, agensi digital, hingga simulasi keuangan.',
    accent: 'lime' as const,
  },
  {
    num: '02',
    title: 'AKAR INDUSTRI PERBANKAN',
    body: 'Berdiri sejak 9 Juni 2000 di bawah Yayasan Bina Sejahtera yang diprakarsai ekosistem Bank Nagari. Memahami keuangan, cashflow, dan perbankan langsung dari praktiknya.',
    accent: 'orange' as const,
  },
  {
    num: '03',
    title: 'SERTIFIKASI LSP OPEN FOR ALL',
    body: 'Tidak hanya untuk mahasiswa STIEPI. Masyarakat umum, profesional, pelaku UMKM, hingga kreator dapat mengambil sertifikasi kompetensi resmi tervalidasi LSP di sini.',
    accent: 'cobalt' as const,
  },
];

export const INCUBATION_PHASES: IncubationPhase[] = [
  {
    step: 'PHASE 01',
    title: 'IDEASI & VALIDASI PASAR',
    description:
      'Merumuskan masalah nyata, menentukan target audiens, dan menyusun model bisnis yang masuk akal secara finansial.',
    accent: 'lime',
    imageUrl: '/images/hero-culture.jpg',
    imageAlt: 'Diskusi ideasi bisnis mahasiswa di area kampus',
  },
  {
    step: 'PHASE 02',
    title: 'STRUKTUR MODAL & HPP',
    description:
      'Menghitung biaya produksi, margin, proyeksi cashflow, serta skema pendanaan mikro bersama mentor keuangan dan perbankan.',
    accent: 'orange',
    imageUrl: '/images/sandbox-fintech.jpg',
    imageAlt: 'Analisis cashflow dan struktur modal di lab bisnis',
  },
  {
    step: 'PHASE 03',
    title: 'EKSEKUSI DI SANDBOX',
    description:
      'Menjalankan proyek secara langsung di fasilitas kampus maupun pasar lokal—mulai dari F&B, retail, agensi digital, hingga layanan UMKM.',
    accent: 'cobalt',
    imageUrl: '/images/sandbox-distro.jpg',
    imageAlt: 'Eksekusi proyek bisnis retail dan kreatif mahasiswa',
  },
  {
    step: 'PHASE 04',
    title: 'EVALUASI & SERTIFIKASI',
    description:
      'Audit performa bisnis, demo day di hadapan praktisi industri, serta validasi keahlian melalui skema uji kompetensi.',
    accent: 'pink',
    imageUrl: '/images/sandbox-cafe.jpg',
    imageAlt: 'Operasional dan evaluasi standar kompetensi di Coffee Lab',
  },
];

