import type { AcademicProgram, LspFaqItem, LspScheme, OfficialService } from '../types/campus';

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

