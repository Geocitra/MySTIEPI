import type {
  AcademicProgram,
  CampusInfo,
  CampusNewsItem,
  CampusSpace,
  GraduateProfileItem,
  IncubationPhase,
  LspFaqItem,
  LspScheme,
  NavGroup,
  NavItem,
  OfficialService,
  RealGalleryItem,
  SandboxVenture,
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
  { period: 'NOVEMBER – DESEMBER 2026', title: 'UTS, Uji Kompetensi LSP & STIEPI Investor Day' },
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
      'Audit performa bisnis, demo day di hadapan praktisi industri, serta validasi keahlian melalui skema uji kompetensi LSP.',
    accent: 'pink',
    imageUrl: '/images/sandbox-cafe.jpg',
    imageAlt: 'Operasional dan evaluasi standar kompetensi di Coffee Lab',
  },
];

export const SANDBOX_VENTURES: SandboxVenture[] = [
  {
    id: 'cafe-lab',
    code: 'VENTURE // 01',
    title: 'F&B & COFFEE LAB',
    tagline: 'Contoh Proyek F&B: Kelola kedai kopi, hitung HPP, dan jaga cashflow.',
    description:
      'Laboratorium praktik bisnis Food & Beverage. Mahasiswa merancang konsep menu, mengatur inventory bahan baku, pricing margin, hingga operasional harian.',
    skillsLearned: ['Costing & HPP', 'F&B Operations', 'Cashflow Harian', 'POS Analytics'],
    accent: 'lime',
    status: 'F&B TRACK',
    metricsLabel: 'FOOD & BEVERAGE',
    imageUrl: '/images/sandbox-cafe.jpg',
    imageAlt: 'Mahasiswa barista meracik espresso di Campus Coffee Lab STIEPI',
    detailedModules: [
      'Perhitungan Harga Pokok Penjualan (HPP) & Food Cost Control',
      'Manajemen Stok Bahan Baku & Hubungan Supplier Lokal Padang',
      'Standar Operasional Barista, Hygiene, dan Layanan Pelanggan',
      'Pembukuan Harian Berbasis POS & Laporan Laba Rugi Mingguan',
    ],
    expectedOutcomes: [
      'Proposal Bisnis & Menu Engineering siap eksekusi',
      'Laporan Keuangan Operasional F&B yang teraudit',
      'Kesiapan mengikuti uji kompetensi LSP Barista & F&B Operations',
    ],
    mentorSupport: 'Didampingi dosen manajemen operasional & praktisi coffee shop lokal.',
  },
  {
    id: 'distro-studio',
    code: 'VENTURE // 02',
    title: 'CREATIVE RETAIL & DISTRO',
    tagline: 'Contoh Proyek Retail: Dari desain produk, kurasi vendor, hingga pop-up drop.',
    description:
      'Ruang eksperimen untuk membangun brand streetwear, merchandise, atau produk retail sendiri. Belajar negosiasi vendor, manajemen stok SKU, dan strategi margin.',
    skillsLearned: ['Brand Positioning', 'Supply Chain', 'Retail Merchandising', 'Pop-Up Sales'],
    accent: 'orange',
    status: 'RETAIL TRACK',
    metricsLabel: 'APPAREL & BRAND',
    imageUrl: '/images/sandbox-distro.jpg',
    imageAlt: 'Mahasiswa berkolaborasi di Creative Retail & Distro Studio',
    detailedModules: [
      'Riset Pasar Youth Culture & Penentuan Positioning Brand',
      'Manajemen Vendor Produksi, Quality Control, & Manajemen SKU',
      'Strategi Pricing Retail, Diskon Bundling, & Margin Keuntungan',
      'Aktivasi Penjualan Pop-Up Booth & E-Commerce Marketplace',
    ],
    expectedOutcomes: [
      '1 Katalog Produk / Capsule Drop siap dipasarkan',
      'Rencana Supply Chain & Inventory Turnover yang terukur',
      'Portofolio Brand & Uji Kompetensi LSP Retail Merchandising',
    ],
    mentorSupport: 'Didampingi mentor pemasaran kreatif & pelaku industri clothing lokal.',
  },
  {
    id: 'fintech-sandbox',
    code: 'VENTURE // 03',
    title: 'MINI-BANK & BUSINESS OPS LAB',
    tagline: 'DNA perbankan STIEPI: simulasi layanan bank, analisis kredit, & cashflow UMKM.',
    description:
      'Simulasi operasional perbankan modern, analisis kredit UMKM, manajemen risiko, serta pengelolaan laporan keuangan bisnis. Tempat mahasiswa memahami cara kerja keuangan di balik layar usaha.',
    skillsLearned: ['Credit Analysis', 'Retail Banking', 'Risk & Audit', 'Cashflow Modeling'],
    accent: 'cobalt',
    status: 'FINANCE TRACK',
    metricsLabel: 'BANKING & FINANCE',
    imageUrl: '/images/sandbox-fintech.jpg',
    imageAlt: 'Mahasiswa berdiskusi di Mini-Bank & Business Operations Lab',
    detailedModules: [
      'Simulasi Layanan Teller, Customer Service, & Produk Perbankan',
      'Analisis Kelayakan Kredit UMKM (5C Principle & Cashflow Projection)',
      'Manajemen Risiko Operasional & Kepatuhan (Compliance & Anti-Fraud)',
      'Penyusunan Laporan Keuangan & Proyeksi Arus Kas Bisnis',
    ],
    expectedOutcomes: [
      'Kertas Kerja Analisis Kredit & Kelayakan Usaha',
      'Penguasaan SOP Perbankan Ritel & Layanan Nasabah',
      'Kesiapan sertifikasi LSP General Banking & Teknisi Akuntansi',
    ],
    mentorSupport: 'Didampingi akademisi perbankan & praktisi ekosistem Bank Nagari.',
  },
  {
    id: 'digital-agency',
    code: 'VENTURE // 04',
    title: 'DIGITAL AGENCY & SOCIAL COMMERCE',
    tagline: 'Bangun mini-agency untuk kelola kampanye digital dan konten brand lokal.',
    description:
      'Mahasiswa membentuk tim kreatif-bisnis yang menangani strategi media sosial, performance ads, dan live commerce untuk bisnis sekitar Padang.',
    skillsLearned: ['Client Pitching', 'Performance Ads', 'Social Commerce', 'Profit Sharing'],
    accent: 'lime',
    status: 'DIGITAL TRACK',
    metricsLabel: 'CREATIVE AGENCY',
    imageUrl: '/images/space-podcast.jpg',
    imageAlt: 'Tim kreator memproduksi konten kampanye digital di studio kampus',
    detailedModules: [
      'Client Acquisition, Penyusunan Pitch Deck, & Kontrak Layanan Agensi',
      'Content Strategy, Short-Form Video Production, & Copywriting',
      'Perencanaan Budget Iklan Digital (Meta/TikTok Ads) & ROAS Tracking',
      'Skema Bagi Hasil Tim & Evaluasi Performa Kampanye Klien',
    ],
    expectedOutcomes: [
      'Portofolio Kampanye Digital nyata untuk minimal 1 UMKM lokal',
      'Dashboard Metrik Performa Iklan & Konversi Penjualan',
      'Kesiapan uji kompetensi LSP Digital Marketing & Content Creator',
    ],
    mentorSupport: 'Didampingi mentor pemasaran digital & kreator konten profesional.',
  },
  {
    id: 'event-organizer',
    code: 'VENTURE // 05',
    title: 'EVENT & POP-UP ORGANIZER',
    tagline: 'Kelola festival bisnis, bazar kreatif, hingga talkshow komunitas.',
    description:
      'Mengasah kemampuan budgeting acara, penyusunan proposal sponsorship, manajemen tenant bazar, ticketing, dan evaluasi break-even point.',
    skillsLearned: ['Event Budgeting', 'Sponsorship', 'Tenant Curation', 'Community Ops'],
    accent: 'orange',
    status: 'EVENT TRACK',
    metricsLabel: 'EXPERIENCE & OPS',
    imageUrl: '/images/hero-culture.jpg',
    imageAlt: 'Mahasiswa berdiskusi persiapan event dan pop-up market di halaman kampus',
    detailedModules: [
      'Konsep Acara, Kurasi Tenant Kreatif, & Timeline Produksi',
      'Penyusunan RAB Acara, Titik Impas (BEP), & Strategi Ticketing',
      'Penawaran Sponsorship Korporasi & Perbankan Lokal',
      'Manajemen Lapangan & Laporan Pertanggungjawaban Keuangan Event',
    ],
    expectedOutcomes: [
      '1 Event / Pop-Up Market Kampus terselenggara penuh',
      'Laporan Audit Keuangan Acara & Evaluasi Kepuasan Tenant',
      'Pengalaman nyata kepemimpinan tim & negosiasi sponsor',
    ],
    mentorSupport: 'Didampingi pembina kemahasiswaan & praktisi manajemen acara.',
  },
  {
    id: 'umkm-hub',
    code: 'VENTURE // 06',
    title: 'UMKM & TAX ADVISORY CLINIC',
    tagline: 'Pengabdian nyata: dampingi pembukuan dan pajak UMKM di Padang.',
    description:
      'Meneruskan program pengabdian masyarakat STIEPI ke UMKM lokal—membantu penyusunan laporan keuangan rapi, literasi pajak, dan akses pembiayaan.',
    skillsLearned: ['UMKM Accounting', 'Tax Literacy', 'Financial Coaching', 'Real Impact'],
    accent: 'pink',
    status: 'COMMUNITY',
    metricsLabel: 'PENGABDIAN UMKM',
    imageUrl: '/images/sandbox-fintech.jpg',
    imageAlt: 'Pendampingan laporan keuangan dan konsultasi bisnis UMKM',
    detailedModules: [
      'Audit Sederhana Pencatatan Keuangan Usaha Mikro & Kecil',
      'Implementasi Pembukuan Terstandar SAK EMKM',
      'Edukasi Perhitungan & Pelaporan Pajak UMKM (PPh Final / PPN)',
      'Pendampingan Kesiapan Dokumen Pengajuan Kredit Perbankan',
    ],
    expectedOutcomes: [
      'Laporan Keuangan Terstandar untuk Mitra UMKM Binaan di Padang',
      'Dokumentasi Pengabdian Masyarakat & Studi Kasus Akademik',
      'Kesiapan uji kompetensi LSP Teknisi Akuntansi & Pajak UMKM',
    ],
    mentorSupport: 'Terintegrasi dengan program Pengabdian Masyarakat Dosen STIEPI.',
  },
];

export const CAMPUS_SPACES: CampusSpace[] = [
  {
    id: 'brew-lounge',
    name: 'BREW & BUILD LOUNGE',
    zone: 'GROUND FLOOR // NORTH',
    vibe: 'Cafe + Co-Working',
    description:
      'Area diskusi produktif dengan slow-bar kopi mahasiswa, akses daya di setiap sudut, serta meja komunal untuk brainstorming project maupun menyusun tugas akhir.',
    openHours: '08:00 – 21:00 WIB',
    access: 'Mahasiswa & Umum',
    accent: 'lime',
    featured: true,
    imageUrl: '/images/hero-culture.jpg',
    imageAlt: 'Suasana diskusi produktif di Brew & Build Lounge',
  },
  {
    id: 'popup-alley',
    name: 'POP-UP RETAIL CORNER',
    zone: 'COURTYARD // WEST',
    vibe: 'Distro & Market Space',
    description:
      'Display rack dan area bazar permanen bagi mahasiswa untuk menguji penjualan apparel, zine, maupun produk kreatif setiap pekan.',
    openHours: '10:00 – 19:00 WIB',
    access: 'Student Ventures',
    accent: 'orange',
    imageUrl: '/images/sandbox-distro.jpg',
    imageAlt: 'Display distro dan apparel di Pop-Up Retail Corner',
  },
  {
    id: 'studio-lab',
    name: 'CONTENT & PODCAST BOX',
    zone: 'LEVEL 2 // MEDIA',
    vibe: 'Creator Studio',
    description:
      'Ruang kedap suara dengan tata cahaya dasar, mikrofon podcast, dan backdrop untuk memproduksi konten campaign brand, video pitch, maupun personal branding.',
    openHours: '09:00 – 17:00 WIB',
    access: 'Booking via Portal',
    accent: 'cobalt',
    imageUrl: '/images/space-podcast.jpg',
    imageAlt: 'Creator merekam konten di Content & Podcast Box',
  },
  {
    id: 'banking-deck',
    name: 'DEALING & LSP ARENA',
    zone: 'LEVEL 2 // LABS',
    vibe: 'Simulation & Assessment',
    description:
      'Lab simulasi transaksi perbankan, audit akuntansi, sekaligus Tempat Uji Kompetensi (TUK) resmi untuk pelaksanaan sertifikasi LSP.',
    openHours: '08:00 – 17:00 WIB',
    access: 'Mahasiswa & Asesi LSP',
    accent: 'pink',
    imageUrl: '/images/sandbox-fintech.jpg',
    imageAlt: 'Lab simulasi perbankan dan arena asesmen LSP',
  },
];

export const LSP_SCHEMES: LspScheme[] = [
  {
    id: 'lsp-barista',
    code: 'LSP // FNB-01',
    title: 'Barista & Coffee Shop Operations',
    category: 'Kreatif & F&B',
    audience: 'Umum & Mahasiswa',
    duration: '2 Hari (Workshop + Uji)',
    nextBatch: 'Batch Januari / Kuota 20',
    highlights: ['Kalibrasi Espresso & Manual Brew', 'SOP Hygiene & Service', 'Sertifikat Kompetensi LSP'],
    accent: 'lime',
    imageUrl: '/images/lsp/lsp-barista.jpg',
    imageAlt: 'Poster skema sertifikasi Barista dan operasional kedai kopi STIEPI',
    overview:
      'Skema sertifikasi praktis untuk menguji kemampuan meracik kopi berbasis standar industri, kalibrasi mesin espresso, pengelolaan area kerja higienis, serta pelayanan pelanggan kedai kopi.',
    competencyUnits: [
      'Mengelola Bahan Baku dan Peralatan Barista',
      'Mengoperasikan Mesin Espresso & Kalibrasi Grinder',
      'Menyiapkan Minuman Kopi Berbasis Espresso & Manual Brew',
      'Menerapkan Standar Kebersihan (Hygiene) dan Keselamatan Kerja',
    ],
    prerequisites: [
      'Terbuka untuk Mahasiswa STIEPI maupun Peserta Umum / Barista',
      'Membawa KTP / Kartu Identitas yang masih berlaku',
      'Portofolio atau pengalaman dasar meracik kopi (nilai tambah)',
    ],
    assessmentFlow: [
      'Pendaftaran & Verifikasi Dokumen (APL-01 & APL-02)',
      'Pembekalan / Workshop Kalibrasi (Hari 1)',
      'Uji Praktik & Wawancara Asesor di TUK STIEPI (Hari 2)',
      'Penerbitan Rekomendasi & Sertifikat Kompetensi LSP',
    ],
  },
  {
    id: 'lsp-digimark',
    code: 'LSP // DIG-02',
    title: 'Digital Marketing & Social Media Strategist',
    category: 'Digital & Tech',
    audience: 'Umum & Mahasiswa',
    duration: '2 Hari (Praktek + Asesmen)',
    nextBatch: 'Batch Januari / Kuota 25',
    highlights: ['Meta & TikTok Ads Funnel', 'Content Planning & Copy', 'Sertifikat Kompetensi LSP'],
    accent: 'orange',
    imageUrl: '/images/lsp/lsp-digimark.jpg',
    imageAlt: 'Poster skema sertifikasi Digital Marketing dan Social Media Strategist',
    overview:
      'Dirancang untuk mengukur kompetensi perencanaan kampanye pemasaran digital, optimasi media sosial, eksekusi iklan berbayar, serta pembacaan analitik konversi bisnis.',
    competencyUnits: [
      'Melakukan Riset Audiens & Pemetaan Customer Journey Digital',
      'Menyusun Perencanaan Konten & Copywriting Persuasif',
      'Mengoperasikan Kampanye Iklan Berbayar (Meta / TikTok Ads)',
      'Mengevaluasi Metrik Performa & Laporan ROAS',
    ],
    prerequisites: [
      'Terbuka untuk Umum, Pelaku UMKM, Freelancer, & Mahasiswa',
      'Membawa laptop pribadi saat sesi asesmen praktik',
      'Kartu Identitas (KTP/KTM) yang masih berlaku',
    ],
    assessmentFlow: [
      'Registrasi Online & Konsultasi Pra-Asesmen',
      'Review Studi Kasus & Simulasi Funnel Iklan',
      'Uji Demonstrasi Kampanye & Wawancara Asesor LSP',
      'Penerbitan Sertifikat Kompetensi Resmi',
    ],
  },
  {
    id: 'lsp-retail',
    code: 'LSP // KRF-03',
    title: 'Retail Merchandising & Brand Activation',
    category: 'Kreatif & F&B',
    audience: 'Umum & Mahasiswa',
    duration: '2 Hari',
    nextBatch: 'Batch Februari / Kuota 20',
    highlights: ['Visual Merchandising Retail', 'Inventory & Margin Control', 'Sertifikat Kompetensi LSP'],
    accent: 'pink',
    imageUrl: '/images/lsp/lsp-retail.jpg',
    imageAlt: 'Poster skema sertifikasi Retail Merchandising dan Brand Activation',
    overview:
      'Skema kompetensi untuk pengelola toko retail, distro, maupun brand lokal agar menguasai penataan display, pengendalian stok barang, serta aktivasi penjualan di toko fisik maupun pop-up.',
    competencyUnits: [
      'Merencanakan Tata Letak & Visual Merchandising Toko',
      'Mengelola Persediaan Barang (SKU) & Pencegahan Kehilangan Stok',
      'Menghitung Margin Keuntungan & Strategi Promosi Retail',
      'Melaksanakan Layanan Penjualan & Aktivasi Brand',
    ],
    prerequisites: [
      'Terbuka untuk Mahasiswa, Pengelola Distro/Toko, & Umum',
      'Kartu Identitas (KTP/KTM) & Pas Foto Terbaru',
    ],
    assessmentFlow: [
      'Pendaftaran & Pengisian Asesmen Mandiri',
      'Pembekalan Studi Kasus Retail & Margin',
      'Uji Praktik Simulasi Merchandising & Wawancara',
      'Penerbitan Sertifikat Kompetensi LSP',
    ],
  },
  {
    id: 'lsp-banker',
    code: 'LSP // BNK-04',
    title: 'General Banking & Layanan Nasabah',
    category: 'Perbankan & Keuangan',
    audience: 'Mahasiswa & Umum',
    duration: '2 Hari',
    nextBatch: 'Batch Januari / Kuota 30',
    highlights: ['Operasional Teller & CS', 'Compliance & Anti-Fraud', 'Sertifikat Kompetensi LSP'],
    accent: 'cobalt',
    imageUrl: '/images/lsp/lsp-banking.jpg',
    imageAlt: 'Poster skema sertifikasi General Banking dan Layanan Nasabah',
    overview:
      'Skema unggulan STIEPI Padang untuk memvalidasi kesiapan kerja di industri perbankan ritel—mencakup layanan frontliner, transaksi kas, pemahaman produk bank, hingga prinsip kehati-hatian.',
    competencyUnits: [
      'Melaksanakan Layanan Prima (Service Excellence) kepada Nasabah',
      'Memproses Transaksi Perbankan Ritel & Verifikasi Dokumen',
      'Menerapkan Prinsip Mengenali Nasabah (KYC) & Anti-Fraud',
      'Menjelaskan Produk Simpanan, Pembiayaan, & Jasa Perbankan',
    ],
    prerequisites: [
      'Mahasiswa tingkat akhir, lulusan baru, atau peserta umum',
      'Fotokopi KTP & Ijazah terakhir / Surat Keterangan Kuliah',
    ],
    assessmentFlow: [
      'Verifikasi Berkas Administrasi & APL-02',
      'Simulasi Roleplay Layanan Perbankan di Lab STIEPI',
      'Uji Tulis & Wawancara oleh Asesor Bersertifikat',
      'Penerbitan Sertifikat Kompetensi LSP',
    ],
  },
  {
    id: 'lsp-akuntansi',
    code: 'LSP // FIN-05',
    title: 'Teknisi Akuntansi & Pajak UMKM',
    category: 'Perbankan & Keuangan',
    audience: 'Umum & Mahasiswa',
    duration: '3 Hari',
    nextBatch: 'Batch Februari / Kuota 25',
    highlights: ['Siklus Laporan Keuangan', 'Perhitungan PPh & PPN UMKM', 'Sertifikat Kompetensi LSP'],
    accent: 'cobalt',
    imageUrl: '/images/lsp/lsp-akuntansi.jpg',
    imageAlt: 'Poster skema sertifikasi Teknisi Akuntansi dan Pajak UMKM',
    overview:
      'Menguji keahlian menyusun siklus akuntansi lengkap, mengelola buku besar, menyusun laporan keuangan sesuai standar, serta menghitung kewajiban perpajakan usaha kecil dan menengah.',
    competencyUnits: [
      'Memproses Entri Jurnal & Buku Besar Transaksi Usaha',
      'Menyusun Laporan Laba Rugi, Neraca, & Arus Kas',
      'Mengoperasikan Aplikasi Komputer Akuntansi',
      'Menghitung & Menyiapkan Pelaporan Pajak UMKM (PPh/PPN)',
    ],
    prerequisites: [
      'Mahasiswa Akuntansi/Manajemen, Staf Keuangan, atau Pelaku UMKM',
      'Memahami dasar siklus akuntansi & membawa kartu identitas',
    ],
    assessmentFlow: [
      'Pendaftaran & Verifikasi Portofolio / Ijazah',
      'Uji Praktik Penyusunan Laporan Keuangan (Manual & Software)',
      'Uji Wawancara Teknis Akuntansi & Perpajakan',
      'Penerbitan Sertifikat Kompetensi LSP',
    ],
  },
  {
    id: 'lsp-content',
    code: 'LSP // DIG-06',
    title: 'Multimedia Content Creator & Visual Production',
    category: 'Digital & Tech',
    audience: 'Umum / Profesional',
    duration: '2 Hari',
    nextBatch: 'Batch Februari / Kuota 15',
    highlights: ['Short-Form Video Production', 'Visual Storytelling Brand', 'Sertifikat Kompetensi LSP'],
    accent: 'lime',
    imageUrl: '/images/lsp/lsp-content.jpg',
    imageAlt: 'Poster skema sertifikasi Multimedia Content Creator dan Visual Production',
    overview:
      'Validasi kompetensi bagi kreator konten digital—mulai dari penyusunan konsep visual, teknik pengambilan gambar/audio, penyuntingan video pendek, hingga distribusi konten multi-platform.',
    competencyUnits: [
      'Menyusun Brief Kreatif & Storyboard Konten Visual',
      'Mengoperasikan Perangkat Rekam Gambar & Audio Dasar',
      'Melakukan Penyuntingan Video Pendek untuk Media Sosial',
      'Mengelola Hak Cipta Aset & Publikasi Konten Digital',
    ],
    prerequisites: [
      'Terbuka untuk Umum, Kreator Konten, & Mahasiswa',
      'Melampirkan minimal 2 contoh karya konten / portofolio',
    ],
    assessmentFlow: [
      'Kurasi Portofolio & Konsultasi Pra-Asesmen',
      'Uji Praktik Produksi & Editing Konten Singkat',
      'Presentasi Karya di Hadapan Asesor LSP',
      'Penerbitan Sertifikat Kompetensi Resmi',
    ],
  },
];

export const LSP_FAQ: LspFaqItem[] = [
  {
    q: 'Apakah peserta dari luar kampus (umum) boleh ikut sertifikasi LSP di STIEPI?',
    a: 'Ya, sangat terbuka. Masyarakat umum, pelaku UMKM, freelancer, barista, hingga profesional dapat mendaftar uji kompetensi tanpa harus berstatus mahasiswa STIEPI.',
  },
  {
    q: 'Apakah skema sertifikasi hanya untuk bidang perbankan dan akuntansi?',
    a: 'Tidak. Selain skema inti Perbankan & Keuangan, tersedia juga skema lintas bidang seperti Barista & F&B, Retail Merchandising, Digital Marketing, dan Content Creation.',
  },
  {
    q: 'Bagaimana validitas sertifikat yang diterbitkan?',
    a: 'Seluruh skema asesmen dilaksanakan di Tempat Uji Kompetensi (TUK) terverifikasi dan tervalidasi oleh Lembaga Sertifikasi Profesi (LSP) sesuai standar kompetensi kerja nasional.',
  },
];

export const ACADEMIC_PROGRAMS: AcademicProgram[] = [
  {
    id: 's1-manajemen',
    degree: 'STRATA 1 (S1)',
    name: 'MANAJEMEN',
    accreditation: 'TERAKREDITASI LAMEMBA',
    headline: 'Dirancang untuk calon pemimpin bisnis yang ingin menguasai strategi modal, tim, dan ekspansi usaha.',
    description:
      'Kurikulum berbasis kompetensi (KKNI) yang memadukan manajemen bisnis modern, operasional perbankan, pemasaran kreatif, dan praktik langsung melalui proyek bisnis mahasiswa.',
    tracks: [
      'Manajemen Keuangan & Perbankan',
      'Kewirausahaan & Brand Building',
      'Pemasaran Digital & Retail',
    ],
    careerOutputs: [
      'Founder / Business Owner',
      'Relationship Manager Bank',
      'Brand & Operations Lead',
    ],
    accent: 'lime',
    imageUrl: '/images/campus/prodi-manajemen.jpg',
    imageAlt: 'Program Studi S1 Manajemen STIEPI Padang',
  },
  {
    id: 's1-akuntansi',
    degree: 'STRATA 1 (S1)',
    name: 'AKUNTANSI',
    accreditation: 'TERAKREDITASI LAMEMBA',
    headline: 'Bukan sekadar mencatat debit-kredit, melainkan membaca strategi dan kesehatan bisnis melalui angka.',
    description:
      'Mempelajari audit, perpajakan, akuntansi perbankan, dan sistem informasi keuangan dengan studi kasus nyata dari UMKM hingga institusi keuangan.',
    tracks: [
      'Akuntansi Keuangan & Perbankan',
      'Audit & Manajemen Risiko',
      'Perpajakan & Sistem Informasi',
    ],
    careerOutputs: [
      'Financial Analyst / Auditor',
      'Banking Compliance Officer',
      'Tax & UMKM Advisor',
    ],
    accent: 'cobalt',
    imageUrl: '/images/campus/prodi-akuntansi.jpg',
    imageAlt: 'Program Studi S1 Akuntansi STIEPI Padang',
  },
];

export const OFFICIAL_SERVICES: OfficialService[] = [
  {
    code: 'SYS // 01',
    name: 'SIADAK MAHASISWA',
    description: 'Sistem Administrasi Akademik Mahasiswa untuk KRS, jadwal kuliah, dan pemantauan nilai.',
    href: 'https://www.siadak.stiepi.ac.id/mhs/',
  },
  {
    code: 'SYS // 02',
    name: 'SIADAK DOSEN & BIRO',
    description: 'Portal akademik terintegrasi untuk dosen pengampu dan layanan Biro Akademik.',
    href: 'https://www.siadak.stiepi.ac.id/lecturer',
  },
  {
    code: 'SYS // 03',
    name: 'OJS JURNAL (PROFIET & MARKETING)',
    description: 'Open Journal System untuk publikasi ilmiah bidang akuntansi, manajemen, dan pemasaran.',
    href: 'https://ojs.stiepi.ac.id/',
  },
  {
    code: 'SYS // 04',
    name: 'KALENDER & PERATURAN AKADEMIK',
    description: 'Jadwal perkuliahan resmi, kalender akademik, serta pedoman peraturan akademik STIEPI.',
    href: 'https://stiepi.ac.id/katbrt-kalender-akademik.html',
  },
  {
    code: 'SYS // 05',
    name: 'PMB & BEASISWA',
    description: 'Informasi Penerimaan Mahasiswa Baru, KIP Kuliah, dan Beasiswa Yayasan Bina Sejahtera.',
    href: 'https://stiepi.ac.id/katbrt-beasiswa.html',
  },
  {
    code: 'SYS // 06',
    name: 'BURSA KERJA & KARIR',
    description: 'Coaching magang, pelatihan soft skill profesional, dan informasi lowongan kerja lulusan.',
    href: 'https://stiepi.ac.id/katbrt-bursa-kerja.html',
  },
];

export const LOGO_MEANINGS = [
  { symbol: 'Tiga Nyala Api', meaning: 'Melambangkan Tri Darma Perguruan Tinggi.' },
  { symbol: 'Lilin', meaning: 'Melambangkan kerelaan berkorban demi ilmu pengetahuan.' },
  { symbol: 'Buku', meaning: 'Melambangkan sumber ilmu pengetahuan.' },
  { symbol: 'Reha', meaning: 'Melambangkan Tri Darma Perguruan Tinggi.' },
  { symbol: 'Landasan Ilmu', meaning: 'Berlandaskan Iman dan Taqwa.' },
];

export const CHAIRMAN_GREETING = {
  title: 'SAMBUTAN KETUA STIE PERBANKAN INDONESIA',
  body: 'Perguruan Tinggi ini merupakan bagian dari kepedulian dan tanggung jawab kami untuk mendukung upaya pemerintah membangun perbankan yang sehat dan kuat, khususnya dalam menyiapkan tenaga kerja profesional di bidang ekonomi, keuangan, dan perbankan. Berdiri sejak tahun 2000, STIE Perbankan Indonesia telah melaksanakan 24 kali wisuda dengan menamatkan lebih dari 800 alumni, serta terus meningkatkan mutu akademik, sarana prasarana, pengembangan SDM, dan penyempurnaan kurikulum.',
};

export const GRADUATE_PROFILES: GraduateProfileItem[] = [
  {
    program: 'S1 Manajemen',
    role: '1. Manajer Tingkat Pertama (First-Line Manager)',
    competencies: [
      'Merencanakan, mengorganisasikan, mengarahkan, dan mengendalikan fungsi manajemen (Pemasaran, SDM) dan wirausaha pada organisasi bisnis maupun non-bisnis.',
      'Mengambil keputusan dan memecahkan masalah manajerial dengan memanfaatkan teknologi informasi dan komunikasi.',
    ],
  },
  {
    program: 'S1 Manajemen',
    role: '2. Analis Manajemen (Management Analyst)',
    competencies: [
      'Menguasai teori, konsep, metode, dan perangkat analisis manajerial di bidang Pemasaran dan SDM.',
      'Mampu menganalisis data penelitian kuantitatif/kualitatif serta berperan sebagai analis di lembaga konsultan dan penelitian.',
    ],
  },
  {
    program: 'S1 Manajemen',
    role: '3. Wirausahawan (Entrepreneur)',
    competencies: [
      'Menyusun perencanaan dan pengembangan bisnis baru yang bermanfaat bagi masyarakat.',
      'Merancang produk baru dan membangun usaha secara mandiri.',
    ],
  },
  {
    program: 'S1 Akuntansi',
    role: '1. Auditor',
    competencies: [
      'Memahami lingkungan bisnis dan pengendalian internal klien.',
      'Melaksanakan pemeriksaan Laporan Keuangan sesuai PABU dengan menjaga integritas, objektivitas, dan etika profesi.',
    ],
  },
  {
    program: 'S1 Akuntansi',
    role: '2. Wirausahawan',
    competencies: [
      'Membangun ide bisnis dari peluang pasar, mendirikan, dan mengelola usaha.',
      'Menyusun studi kelayakan bisnis, membangun jaringan, dan mengambil keputusan bisnis.',
    ],
  },
  {
    program: 'S1 Akuntansi',
    role: '3. Akuntan Perusahaan',
    competencies: [
      'Menyusun dan menyajikan informasi keuangan suatu entitas secara akurat.',
      'Melakukan pengelolaan aspek perpajakan suatu entitas.',
    ],
  },
];

export const CAMPUS_NEWS: CampusNewsItem[] = [
  {
    id: 'news-umkm',
    category: 'PENGABDIAN',
    date: '24 JUN',
    title: 'Penyuluhan Pembuatan Laporan Keuangan Usaha pada UMKM',
    summary:
      'Dosen dan sivitas STIE Perbankan Indonesia turun langsung mendampingi pelaku UMKM dalam menyusun laporan keuangan usaha yang rapi dan terstruktur.',
    href: 'https://stiepi.ac.id/dtlbrt-penyuluhan-pembuatan-laporan-keuangan-usaha-pada-umkm.html',
  },
  {
    id: 'news-akreditasi',
    category: 'AKADEMIK',
    date: '24 JUN',
    title: 'Bimtek Penyusunan Akreditasi Program Studi oleh LLDIKTI X',
    summary:
      'Komitmen STIEPI meningkatkan mutu lulusan dan pengakuan akreditasi Program Studi dengan mengikuti bimbingan teknis resmi LLDIKTI Wilayah X.',
    href: 'https://stiepi.ac.id/dtlbrt-bimtek-penyusunan-akreditasi-program-studi-oleh-lldikti-x.html',
  },
  {
    id: 'news-kip',
    category: 'BERITA',
    date: '24 JUN',
    title: 'Sosialisasi Keterbukaan Informasi Bagi PTS di LLDIKTI X',
    summary:
      'Partisipasi aktif STIEPI dalam mewujudkan tata kelola perguruan tinggi yang transparan dan akuntabel bersama LLDIKTI Wilayah X.',
    href: 'https://stiepi.ac.id/dtlbrt-sosialisasi-keterbukaan-informasi-bagi-pts-di-lldikti-x.html',
  },
  {
    id: 'news-coaching',
    category: 'KEGIATAN',
    date: 'GALERI',
    title: 'Pembekalan Coaching Magang & Pelatihan Soft Skill Karir',
    summary:
      'Program rutin pembekalan mahasiswa menghadapi dunia kerja profesional, pelatihan soft skill, senam pagi bersama, hingga Wisuda ke-24.',
    href: 'https://stiepi.ac.id/gallery',
  },
];

export const REAL_CAMPUS_GALLERY: RealGalleryItem[] = [
  {
    id: 'real-civitas',
    title: 'SIVITAS AKADEMIKA & PRESTASI MAHASISWA',
    caption: 'Tim mahasiswa berprestasi STIEPI dengan blazer kampus bersama sertifikat & piala kompetisi.',
    imageUrl: '/images/campus/activity-penalaran.jpg',
  },
  {
    id: 'real-gedung',
    title: 'MINI BANK & BUSINESS LAB OFFLINE',
    caption: 'Simulasi layanan perbankan, teller, dan operasional bisnis di lab kampus STIEPI.',
    imageUrl: '/images/campus/training-offline-lab.jpg',
  },
  {
    id: 'real-kampus-1',
    title: 'WORKSHOP STRATEGI MANAJEMEN',
    caption: 'Diskusi studi kasus manajemen bisnis dan kewirausahaan bersama mahasiswa S1 Manajemen.',
    imageUrl: '/images/campus/prodi-manajemen.jpg',
  },
  {
    id: 'real-kampus-2',
    title: 'LAB AKUNTANSI & AUDIT KEUANGAN',
    caption: 'Analisis laporan keuangan dan praktik audit di laboratorium S1 Akuntansi.',
    imageUrl: '/images/campus/prodi-akuntansi.jpg',
  },
  {
    id: 'real-kampus-3',
    title: 'UJI KOMPETENSI SERTIFIKASI LSP',
    caption: 'Asesmen portofolio dan wawancara kompetensi resmi bersama Asesor BNSP.',
    imageUrl: '/images/campus/lsp-certification.jpg',
  },
  {
    id: 'real-galeri-1',
    title: 'KESENIAN & KEBUDAYAAN MINANGKABAU',
    caption: 'Pentas seni budaya mahasiswa STIEPI Padang di panggung auditorium kampus.',
    imageUrl: '/images/campus/activity-seni-budaya.jpg',
  },
  {
    id: 'real-galeri-2',
    title: 'SEMINAR & PEMBINAAN KARAKTER',
    caption: 'Seminar akademik, etika profesi, dan pembinaan kerohanian sivitas akademika.',
    imageUrl: '/images/campus/activity-kerohanian.jpg',
  },
  {
    id: 'real-galeri-3',
    title: 'STIEPI BERDAMPAK // PENDAMPINGAN UMKM',
    caption: 'Pengabdian mahasiswa membantu pembukuan dan digitalisasi pelaku UMKM lokal.',
    imageUrl: '/images/campus/activity-sosial-umkm.jpg',
  },
];
