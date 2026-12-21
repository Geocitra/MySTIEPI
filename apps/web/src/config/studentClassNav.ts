import {
  BookOpen,
  Bot,
  GraduationCap,
  Layers,
  ShieldAlert,
  Timer,
  type LucideIcon,
} from 'lucide-react';

export interface StudentClassNavItem {
  slug: string;
  label: string;
  helper: string;
  icon: LucideIcon;
}

export const STUDENT_CLASS_NAV_ITEMS: readonly StudentClassNavItem[] = [
  {
    slug: 'sesi',
    label: 'Sesi & Belajar (0–8)',
    helper: 'Ikuti materi, presensi, diskusi, tugas, dan kelas live tiap pertemuan.',
    icon: BookOpen,
  },
  {
    slug: 'materi',
    label: 'Materi & Bahan Ajar',
    helper: 'Akses sub-modul per sesi perkuliahan dan unduh bahan ajar referensi.',
    icon: Layers,
  },
  {
    slug: 'tanya-ai',
    label: 'Tanya Asisten AI',
    helper: 'Diskusikan konsep kuliah, ringkasan materi, dan latihan soal bersama AI.',
    icon: Bot,
  },
  {
    slug: 'ujian',
    label: 'Ujian & Kuis Kelas',
    helper: 'Kerjakan kuis, UTS, atau UAS yang dijadwalkan oleh dosen.',
    icon: Timer,
  },
  {
    slug: 'izin',
    label: 'Izin & Dispensasi',
    helper: 'Ajukan izin sakit/dinas atau perpanjangan tenggat tugas.',
    icon: ShieldAlert,
  },
  {
    slug: 'nilai',
    label: 'Nilai & Progres',
    helper: 'Pantau bobot kehadiran, diskusi, tugas, dan capaian nilai akhir.',
    icon: GraduationCap,
  },
];
