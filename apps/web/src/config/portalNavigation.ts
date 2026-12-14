import type { UserRole } from '@mystiepi/shared';
import {
  Award,
  BookMarked,
  BookOpen,
  ClipboardCheck,
  CreditCard,
  FileText,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  Megaphone,
  Receipt,
  ShieldCheck,
  UserCheck,
  Users,
  type LucideIcon,
} from 'lucide-react';

export interface PortalNavItem {
  id: string;
  label: string;
  description: string;
  to: string;
  end?: boolean;
  allowedRoles: readonly UserRole[];
  icon: LucideIcon;
}

export interface StudentNavChild {
  id: string;
  label: string;
  to: string;
  end?: boolean;
  keywords?: string;
}

export interface StudentNavGroupConfig {
  id: string;
  label: string;
  icon: LucideIcon;
  to?: string;
  end?: boolean;
  defaultOpen?: boolean;
  children?: readonly StudentNavChild[];
}

export const STUDENT_NAV_GROUPS: readonly StudentNavGroupConfig[] = [
  {
    id: 'beranda',
    label: 'Beranda',
    icon: LayoutDashboard,
    to: '/dashboard',
    end: true,
  },
  {
    id: 'perkuliahan',
    label: 'Jadwal & Ruang Tuton',
    icon: BookOpen,
    to: '/dashboard/penjadwalan',
  },
  {
    id: 'registrasi',
    label: 'Registrasi & Billing',
    icon: Receipt,
    children: [
      {
        id: 'reg-krs',
        label: 'Registrasi Mata Kuliah (KRS)',
        to: '/dashboard/krs',
        keywords: 'krs ambil mata kuliah semester',
      },
      {
        id: 'reg-billing',
        label: 'Info Billing & Tagihan',
        to: '/dashboard/billing',
        keywords: 'spp pembayaran va invoice',
      },
      {
        id: 'reg-tuton',
        label: 'Update Tuton (Kesediaan)',
        to: '/dashboard/tuton',
        keywords: 'tuton update tutorial online kesediaan',
      },
    ],
  },
  {
    id: 'library',
    label: 'Digital Library & Bahan Ajar',
    icon: BookMarked,
    children: [
      {
        id: 'lib-rbv',
        label: 'Ruang Baca Virtual (RBV)',
        to: '/perpustakaan?tab=my_books',
        keywords: 'rbv ruang baca virtual buku materi pokok krs prodi flipbook',
      },
      {
        id: 'lib-umum',
        label: 'Perpustakaan Digital Umum',
        to: '/perpustakaan?access=PUBLIC',
        keywords: 'perpustakaan digital ebook umum gratis',
      },
      {
        id: 'lib-unduh',
        label: 'Pusat Unduh Dokumen',
        to: '/unduh',
        keywords: 'modul panduan akreditasi kalender akademik unduh',
      },
    ],
  },
  {
    id: 'ujian',
    label: 'Ujian, Nilai & Sertifikasi',
    icon: GraduationCap,
    children: [
      {
        id: 'ujian-ktpu',
        label: 'KTPU & e-KTM Digital',
        to: '/dashboard/ktpu',
        keywords: 'kartu ujian jadwal mahasiswa',
      },
      {
        id: 'ujian-nilai',
        label: 'Daftar Nilai Ujian (IPS)',
        to: '/dashboard/nilai-ujian',
        keywords: 'nilai semester uts uas',
      },
      {
        id: 'ujian-lkam',
        label: 'LKAM & Transkrip IPK',
        to: '/dashboard/lkam',
        keywords: 'transkrip sks lulus ipk',
      },
      {
        id: 'ujian-academy',
        label: 'STIEPI Academy & LSP',
        to: '/dashboard/academy',
        keywords: 'pelatihan bnsp sertifikat',
      },
    ],
  },
  {
    id: 'layanan',
    label: 'Informasi & Layanan',
    icon: Megaphone,
    children: [
      {
        id: 'info-pengumuman',
        label: 'Pengumuman & Kalender Akademik',
        to: '/dashboard/pengumuman',
        keywords: 'kalender akademik jadwal uas registrasi pengumuman',
      },
      {
        id: 'info-berita',
        label: 'Berita & Agenda Kampus',
        to: '/berita',
        keywords: 'agenda kampus informasi',
      },
      {
        id: 'info-ppid',
        label: 'Layanan Mahasiswa & PPID',
        to: '/ppid',
        keywords: 'helpdesk pengaduan tiket bantuan',
      },
    ],
  },
  {
    id: 'profile',
    label: 'Profile Mahasiswa',
    icon: UserCheck,
    to: '/dashboard/profile',
  },
];

export interface StudentSearchMenuItem {
  label: string;
  category: string;
  to: string;
  keywords?: string;
}

export const STUDENT_SEARCH_MENUS: readonly StudentSearchMenuItem[] = STUDENT_NAV_GROUPS.flatMap(
  (group) => {
    if (group.to) {
      return [{ label: group.label, category: 'Portal', to: group.to }];
    }
    return (group.children ?? []).map((child) => ({
      label: child.label,
      category: group.label,
      to: child.to,
      keywords: child.keywords,
    }));
  }
);

// Keep unused icon imports referenced or clean if not needed
void FileText;
void HelpCircle;

export const PORTAL_NAV_ITEMS: readonly PortalNavItem[] = [
  {
    id: 'home',
    label: 'Beranda Portal',
    description: 'Ringkasan akademik, kelas aktif, dan akses cepat layanan.',
    to: '/dashboard',
    end: true,
    allowedRoles: [
      'mahasiswa',
      'peserta_umum',
      'dosen',
      'instruktur_asesor',
      'admin_akademik',
      'admin_academy',
    ],
    icon: LayoutDashboard,
  },
  {
    id: 'krs',
    label: 'KRS & Kelas LMS',
    description: 'Kartu Rencana Studi, sesi kuliah, tugas, diskusi & ujian.',
    to: '/dashboard/krs',
    allowedRoles: ['mahasiswa'],
    icon: BookOpen,
  },
  {
    id: 'academy',
    label: 'Pelatihan & LSP',
    description: 'Pelatihan Online/Offline & pengajuan sertifikasi BNSP.',
    to: '/dashboard/academy',
    allowedRoles: ['mahasiswa', 'peserta_umum'],
    icon: Award,
  },
  {
    id: 'lkam',
    label: 'Transkrip LKAM & IPK',
    description: 'Rekap nilai akhir mata kuliah, SKS lulus, dan IPK.',
    to: '/dashboard/lkam',
    allowedRoles: ['mahasiswa'],
    icon: GraduationCap,
  },
  {
    id: 'ktpu',
    label: 'e-KTM & Kartu Ujian (KTPU)',
    description: 'Kartu mahasiswa digital dan jadwal ujian lintas mata kuliah.',
    to: '/dashboard/ktpu',
    allowedRoles: ['mahasiswa'],
    icon: CreditCard,
  },
  {
    id: 'dosen-kelas',
    label: 'E-Learning / Kelas Mengajar',
    description: 'Kelola sesi kuliah, RBV, tugas, dispensasi & nilai.',
    to: '/elearning',
    allowedRoles: ['dosen', 'admin_akademik'],
    icon: ClipboardCheck,
  },
  {
    id: 'dosen-perwalian',
    label: 'Perwalian PA & KRS',
    description: 'Pantau mahasiswa bimbingan dan setujui KRS.',
    to: '/dashboard/dosen/perwalian',
    allowedRoles: ['dosen'],
    icon: Users,
  },
  {
    id: 'asesor',
    label: 'Asesor & Kehadiran',
    description: 'Presensi pelatihan dan review asesmen sertifikasi LSP.',
    to: '/dashboard/asesor',
    allowedRoles: ['instruktur_asesor', 'admin_academy', 'admin_akademik'],
    icon: ShieldCheck,
  },
  {
    id: 'admin-akademik',
    label: 'Admin Akademik & PMB',
    description: 'Master data prodi, MK, kelas, PMB, PPID & CMS.',
    to: '/dashboard/admin/akademik',
    allowedRoles: ['admin_akademik'],
    icon: Users,
  },
  {
    id: 'admin-academy',
    label: 'Admin Pelatihan & LSP',
    description: 'Skema pelatihan, prasyarat LSP, publish & sertifikat.',
    to: '/dashboard/admin/academy',
    allowedRoles: ['admin_academy', 'admin_akademik'],
    icon: Award,
  },
  {
    id: 'profile',
    label: 'Profil & Akun',
    description: 'Identitas sivitas dan pengajuan perubahan data.',
    to: '/dashboard/profile',
    allowedRoles: [
      'mahasiswa',
      'peserta_umum',
      'dosen',
      'instruktur_asesor',
      'admin_akademik',
      'admin_academy',
    ],
    icon: UserCheck,
  },
];

export function getPortalNavForRole(role: UserRole): PortalNavItem[] {
  return PORTAL_NAV_ITEMS.filter((item) => item.allowedRoles.includes(role));
}
