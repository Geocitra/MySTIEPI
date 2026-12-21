import {
  BookOpen,
  FileQuestion,
  GraduationCap,
  ShieldCheck,
  Timer,
  type LucideIcon,
} from 'lucide-react';

export interface LecturerClassNavItem {
  slug: string;
  label: string;
  helper: string;
  icon: LucideIcon;
}

export const LECTURER_CLASS_NAV_ITEMS: readonly LecturerClassNavItem[] = [
  {
    slug: 'materi',
    label: 'Alur Pertemuan (Sesi 0–8)',
    helper: 'Kelola materi, presensi, kelas live, tugas, diskusi & quiz per sesi.',
    icon: BookOpen,
  },
  {
    slug: 'ujian',
    label: 'Ujian & Koreksi Esai',
    helper: 'Jadwalkan Quiz/UTS/UAS dan periksa jawaban peserta.',
    icon: Timer,
  },
  {
    slug: 'bank-soal',
    label: 'Bank Soal Mata Kuliah',
    helper: 'Susun kumpulan soal pilihan ganda, esai, dan studi kasus.',
    icon: FileQuestion,
  },
  {
    slug: 'izin',
    label: 'Izin & Dispensasi',
    helper: 'Setujui atau tolak permohonan izin/sakit/perpanjangan tenggat.',
    icon: ShieldCheck,
  },
  {
    slug: 'nilai',
    label: 'Rekap Absen & Nilai Akhir',
    helper: 'Pantau matriks kehadiran 1 semester dan finalisasi nilai akhir.',
    icon: GraduationCap,
  },
];
