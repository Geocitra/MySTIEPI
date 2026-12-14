import type { DigitalLibraryItemCategory } from '../../data/digitalLibrary';

export type LibraryTabKey = 'all' | 'categories' | 'my_books' | 'favorites';
export type LibraryAccessFilter = 'ALL' | 'PUBLIC' | 'MAHASISWA';
export type LibrarySortKey = 'default' | 'title_asc' | 'title_desc' | 'views_desc' | 'newest';

export type ResolvedLibraryCategory =
  | DigitalLibraryItemCategory
  | 'Modul Kuliah (RBV)';

export interface UnifiedLibraryBook {
  id: string;
  title: string;
  subtitle?: string;
  kodeMk?: string;
  prodiLabel?: string;
  sks?: number;
  kodeBahanAjar?: string | null;
  edisi?: string | null;
  jumlahModul?: number | null;
  isbn?: string | null;
  tinjauanUrl?: string | null;
  daftarIsiUrl?: string | null;
  linkedCourses?: Array<{ id: string; kodeMk: string; namaMk: string; sks: number }>;
  category: ResolvedLibraryCategory;
  source: 'database' | 'katalog';
  accessLevel: 'PUBLIC' | 'MAHASISWA';
  canRead: boolean;
  inMyKrs: boolean;
  inMyProdi?: boolean;
  prodiIds?: string[];
  semesterList?: number[];
  authorName: string;
  publisher: string;
  description: string;
  viewCount: number;
  href: string | null;
  downloadName?: string;
  updatedAt?: string;
}

export const COVER_STYLES: Record<ResolvedLibraryCategory, string> = {
  'Modul Kuliah (RBV)': 'from-[#18181B] via-[#283148] to-[#991b1b]',
  'Kepemimpinan & Kebangsaan': 'from-[#182231] via-[#30465f] to-[#657f91]',
  'Teknologi & Digital': 'from-[#063f49] via-[#0c6870] to-[#77a49a]',
  'Ekonomi & Energi': 'from-[#382d22] via-[#79533a] to-[#bf9460]',
  'Kebijakan & Pembangunan': 'from-[#28352d] via-[#557357] to-[#a5a66f]',
  'Sosial & Pendidikan': 'from-[#402b3b] via-[#81566b] to-[#c18b81]',
};
