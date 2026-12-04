export const DIGITAL_LIBRARY_CATEGORIES = [
  'Semua koleksi',
  'Kepemimpinan & Kebangsaan',
  'Teknologi & Digital',
  'Ekonomi & Energi',
  'Kebijakan & Pembangunan',
  'Sosial & Pendidikan',
] as const;

export type DigitalLibraryCategory = (typeof DIGITAL_LIBRARY_CATEGORIES)[number];
export type DigitalLibraryItemCategory = Exclude<DigitalLibraryCategory, 'Semua koleksi'>;

export interface DigitalLibraryItem {
  title: string;
  fileName: string;
  category: DigitalLibraryItemCategory;
}

export const DIGITAL_LIBRARY_ITEMS: DigitalLibraryItem[] = [
  {
    title: 'Smart Governance DKI Jakarta',
    fileName: 'smart-governance-dki-jakarta.pdf',
    category: 'Teknologi & Digital',
  },
  {
    title: 'Transformasi Smart City',
    fileName: 'transformasi-smart-city.pdf',
    category: 'Teknologi & Digital',
  },
  {
    title: 'Young Political Leaders',
    fileName: 'young-political-leaders.pdf',
    category: 'Kepemimpinan & Kebangsaan',
  },
  {
    title: 'TNI AU Ampuh',
    fileName: 'tni-au-ampuh.pdf',
    category: 'Kepemimpinan & Kebangsaan',
  },
  {
    title: 'Timbal Balik Perdagangan',
    fileName: 'timbal-balik-perdagangan.pdf',
    category: 'Ekonomi & Energi',
  },
  {
    title: 'School of Strategic Leaders',
    fileName: 'school-of-strategic-leaders.pdf',
    category: 'Kepemimpinan & Kebangsaan',
  },
  {
    title: 'Renstra Badan Geologi',
    fileName: 'renstra-badan-geologi.pdf',
    category: 'Kebijakan & Pembangunan',
  },
  {
    title: 'Port of the Future Indonesia',
    fileName: 'port-of-the-future-indonesia.pdf',
    category: 'Ekonomi & Energi',
  },
  {
    title: 'Nation-State Rights',
    fileName: 'nation-state-rights.pdf',
    category: 'Kepemimpinan & Kebangsaan',
  },
  {
    title: 'Optimalisasi Proyek Strategis Nasional',
    fileName: 'optimalisasi-psn.pdf',
    category: 'Kebijakan & Pembangunan',
  },
  {
    title: 'Reaktualisasi Gatra Sosial Budaya',
    fileName: 'reaktualisasi-gatra-sosbud.pdf',
    category: 'Sosial & Pendidikan',
  },
  {
    title: 'Rejuvenasi Lemhannas',
    fileName: 'rejuvenasi-lemhannas.pdf',
    category: 'Kepemimpinan & Kebangsaan',
  },
  {
    title: '36 Transformasi Ekonomi Hijau',
    fileName: '36-transformasi-ekonomi-hijau.pdf',
    category: 'Ekonomi & Energi',
  },
  {
    title: 'MRT Tangguh Indonesia Maju',
    fileName: 'mrt-tangguh-indonesia-maju.pdf',
    category: 'Kebijakan & Pembangunan',
  },
  {
    title: 'Pemimpin di Era VUCA',
    fileName: 'pemimpin-di-era-vuca.pdf',
    category: 'Kepemimpinan & Kebangsaan',
  },
  {
    title: 'Lemhannas: Penjaga Visi Bangsa',
    fileName: 'lemhannas-penjaga-visi-bangsa.pdf',
    category: 'Kepemimpinan & Kebangsaan',
  },
  {
    title: 'Masukan RPJPD Tanah Bumbu 2045',
    fileName: 'masukan-rpjpd-tanah-bumbu-2045.pdf',
    category: 'Kebijakan & Pembangunan',
  },
  {
    title: 'Mempersiapkan SDM Unggul',
    fileName: 'mempersiapkan-sdm-unggul.pdf',
    category: 'Sosial & Pendidikan',
  },
  {
    title: 'Kotamobagu 2045',
    fileName: 'kotamubagu-2045.pdf',
    category: 'Kebijakan & Pembangunan',
  },
  {
    title: 'Masukan untuk RPJPD Wajo',
    fileName: 'masukan-untuk-rpjpd-wajo.pdf',
    category: 'Kebijakan & Pembangunan',
  },
  {
    title: 'Kedaulatan Energi',
    fileName: 'kedaulatan-energi.pdf',
    category: 'Ekonomi & Energi',
  },
  {
    title: 'KPI Wapres',
    fileName: 'kpi-wapres.pdf',
    category: 'Kepemimpinan & Kebangsaan',
  },
  {
    title: 'Lemhannas Reborn',
    fileName: 'lemhannas-reborn.pdf',
    category: 'Kepemimpinan & Kebangsaan',
  },
  {
    title: 'AI-Driven Intelligence',
    fileName: 'ai-driven-intelligence.pdf',
    category: 'Teknologi & Digital',
  },
  {
    title: 'Geopolitik Maritim',
    fileName: 'geopolitik-maritim.pdf',
    category: 'Kepemimpinan & Kebangsaan',
  },
  {
    title: 'Bengkulu Emas',
    fileName: 'bengkulu-emas.pdf',
    category: 'Kebijakan & Pembangunan',
  },
  {
    title: 'Generasi Z',
    fileName: 'generasi-z.pdf',
    category: 'Sosial & Pendidikan',
  },
  {
    title: 'Kepemimpinan Ekonomi',
    fileName: 'kepemimpinan-ekonomi.pdf',
    category: 'Ekonomi & Energi',
  },
  {
    title: 'Geopolitik Global',
    fileName: 'geopolitik-global.pdf',
    category: 'Kepemimpinan & Kebangsaan',
  },
  {
    title: 'Geo Sibernetik',
    fileName: 'geo-sibernetik.pdf',
    category: 'Teknologi & Digital',
  },
  {
    title: 'Asta Cita Ternate',
    fileName: 'astacita-ternate.pdf',
    category: 'Kebijakan & Pembangunan',
  },
  {
    title: 'Digital Statecraft',
    fileName: 'digital-statecraft.pdf',
    category: 'Teknologi & Digital',
  },
  {
    title: 'Diplomasi Tannas',
    fileName: 'diplomasi-tannas.pdf',
    category: 'Kepemimpinan & Kebangsaan',
  },
  {
    title: 'Arsitektur Kepemimpinan',
    fileName: 'arsitektur-kepemimpinan.pdf',
    category: 'Kepemimpinan & Kebangsaan',
  },
  {
    title: 'Asta Cita Madiun',
    fileName: 'astacita-madiun.pdf',
    category: 'Kebijakan & Pembangunan',
  },
  {
    title: 'ASN Tangguh',
    fileName: 'asn-tangguh.pdf',
    category: 'Kepemimpinan & Kebangsaan',
  },
];
