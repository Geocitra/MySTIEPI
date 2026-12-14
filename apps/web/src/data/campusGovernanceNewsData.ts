import type { CampusNewsItem, GraduateProfileItem, RealGalleryItem } from '../types/campus';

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
