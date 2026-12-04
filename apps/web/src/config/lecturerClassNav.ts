import {
  BookOpen,
  CalendarCheck,
  ClipboardCheck,
  GraduationCap,
  MessageSquare,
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
    label: 'Pertemuan & Materi',
    helper: 'Atur jadwal pertemuan dan unggah bahan ajar mahasiswa.',
    icon: BookOpen,
  },
  {
    slug: 'presensi',
    label: 'Presensi & Kelas Live',
    helper: 'Buka/tutup daftar hadir, sesi video langsung, dan berita acara.',
    icon: CalendarCheck,
  },
  {
    slug: 'tugas',
    label: 'Tugas & Koreksi',
    helper: 'Buat tugas kuliah, lampirkan modul soal, dan beri nilai.',
    icon: ClipboardCheck,
  },
  {
    slug: 'ujian',
    label: 'Ujian & Bank Soal',
    helper: 'Kelola soal kuis/UTS/UAS dan periksa jawaban esai.',
    icon: Timer,
  },
  {
    slug: 'diskusi',
    label: 'Forum & Pengumuman',
    helper: 'Kirim pengumuman kelas dan diskusi bersama mahasiswa.',
    icon: MessageSquare,
  },
  {
    slug: 'izin',
    label: 'Izin Mahasiswa',
    helper: 'Setujui atau tolak permohonan izin/sakit/dispensasi.',
    icon: ShieldCheck,
  },
  {
    slug: 'nilai',
    label: 'Rekap Nilai Akhir',
    helper: 'Hitung nilai akhir mahasiswa dan finalisasi ke transkrip.',
    icon: GraduationCap,
  },
];
