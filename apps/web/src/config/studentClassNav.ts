import {
  Award,
  Bot,
  CalendarCheck,
  ClipboardList,
  MessageSquare,
  ShieldCheck,
  Timer,
  type LucideIcon,
  Video,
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
    label: 'Sesi & Presensi',
    helper: 'Lihat jadwal pertemuan, unduh materi sesi, dan catat kehadiran.',
    icon: CalendarCheck,
  },
  {
    slug: 'tugas',
    label: 'Tugas Kuliah',
    helper: 'Unduh lampiran soal, kumpulkan jawaban tugas, dan pantau nilai dosen.',
    icon: ClipboardList,
  },
  {
    slug: 'izin',
    label: 'Izin & Dispensasi',
    helper: 'Ajukan izin ketidakhadiran sesi atau perpanjangan tenggat tugas.',
    icon: ShieldCheck,
  },
  {
    slug: 'materi',
    label: 'Materi & Asisten AI',
    helper: 'Akses Ruang Baca Virtual (RBV) dan tanya Asisten Belajar AI kelas.',
    icon: Bot,
  },
  {
    slug: 'diskusi',
    label: 'Forum Diskusi',
    helper: 'Berdiskusi secara langsung bersama dosen pengampu dan teman sekelas.',
    icon: MessageSquare,
  },
  {
    slug: 'online',
    label: 'Kelas Online',
    helper: 'Buka ruang video simulasi untuk bertemu dosen dan teman sekelas.',
    icon: Video,
  },
  {
    slug: 'ujian',
    label: 'Ujian Online',
    helper: 'Ikuti kuis, UTS, atau UAS sesuai jadwal yang ditentukan.',
    icon: Timer,
  },
  {
    slug: 'nilai',
    label: 'Nilai & Progres',
    helper: 'Pantau bobot penilaian, progres Tuton, dan nilai berjalan kelas.',
    icon: Award,
  },
];
