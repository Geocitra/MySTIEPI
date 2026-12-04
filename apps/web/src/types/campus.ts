export type AccentColor = 'lime' | 'orange' | 'cobalt' | 'pink';

export type LspCategory =
  | 'All'
  | 'Perbankan & Keuangan'
  | 'Kreatif & F&B'
  | 'Digital & Tech';

export type ModalIntent = 'pmb' | 'lsp' | 'visit';

export interface NavItem {
  label: string;
  to: string;
  tag?: string;
}

export interface NavChildItem {
  label: string;
  description: string;
  to?: string;
  tag?: string;
  modalIntent?: ModalIntent;
  modalSubject?: string;
}

export interface NavGroup {
  label: string;
  to?: string;
  children?: NavChildItem[];
}

export interface SandboxVenture {
  id: string;
  code: string;
  title: string;
  tagline: string;
  description: string;
  skillsLearned: string[];
  accent: AccentColor;
  status: string;
  metricsLabel: string;
  imageUrl: string;
  imageAlt: string;
  detailedModules: string[];
  expectedOutcomes: string[];
  mentorSupport: string;
}

export interface IncubationPhase {
  step: string;
  title: string;
  description: string;
  accent: AccentColor;
  imageUrl: string;
  imageAlt: string;
}

export interface CampusSpace {
  id: string;
  name: string;
  zone: string;
  vibe: string;
  description: string;
  openHours: string;
  access: string;
  accent: AccentColor;
  featured?: boolean;
  imageUrl: string;
  imageAlt: string;
}

export interface LspScheme {
  id: string;
  code: string;
  title: string;
  category: Exclude<LspCategory, 'All'>;
  audience: 'Umum & Mahasiswa' | 'Umum / Profesional' | 'Mahasiswa & Umum';
  duration: string;
  nextBatch: string;
  highlights: string[];
  accent: AccentColor;
  imageUrl: string;
  imageAlt: string;
  overview: string;
  competencyUnits: string[];
  prerequisites: string[];
  assessmentFlow: string[];
}

export interface LspFaqItem {
  q: string;
  a: string;
}

export interface AcademicProgram {
  id: string;
  degree: string;
  name: string;
  accreditation: string;
  headline: string;
  description: string;
  tracks: string[];
  careerOutputs: string[];
  accent: AccentColor;
  imageUrl: string;
  imageAlt: string;
}

export interface OfficialService {
  code: string;
  name: string;
  description: string;
  href: string;
}

export interface CampusNewsItem {
  id: string;
  category: 'BERITA' | 'PENGABDIAN' | 'AKADEMIK' | 'KEGIATAN';
  date: string;
  title: string;
  summary: string;
  href: string;
}

export interface GraduateProfileItem {
  program: 'S1 Manajemen' | 'S1 Akuntansi';
  role: string;
  competencies: string[];
}

export interface RealGalleryItem {
  id: string;
  title: string;
  caption: string;
  imageUrl: string;
}

export interface CampusInfo {
  shortName: string;
  officialName: string;
  foundedDate: string;
  foundedYear: string;
  skNumber: string;
  foundation: string;
  historySummary: string;
  address: string;
  city: string;
  phone: string;
  email: string;
  instagram: string;
  instagramUrl: string;
  facebook: string;
  websiteUrl: string;
  siadakUrl: string;
  pmbUrl: string;
  ojsUrl: string;
  vision2029: string;
  missions: string[];
}

export interface ModalContextData {
  intent: ModalIntent;
  subjectTitle?: string;
}
