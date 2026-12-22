import {
  Award,
  BookOpen,
  ClipboardCheck,
  LayoutDashboard,
  Megaphone,
  Receipt,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import type { StudentNavGroupConfig } from './portalNavigation';

const PROFILE_NAV: StudentNavGroupConfig = {
  id: 'adm-profile',
  label: 'Profil & Akun',
  icon: UserCheck,
  to: '/dashboard/profile',
};

const BERANDA_NAV: StudentNavGroupConfig = {
  id: 'adm-beranda',
  label: 'Beranda Portal',
  icon: LayoutDashboard,
  to: '/dashboard',
  end: true,
};

const PERSIAPAN_SEMESTER_GROUP: StudentNavGroupConfig = {
  id: 'adm-persiapan',
  label: '1. Persiapan Semester',
  icon: BookOpen,
  defaultOpen: true,
  children: [
    {
      id: 'adm-prodi-mk',
      label: 'Program Studi & Mata Kuliah',
      to: '/dashboard/admin/akademik?tab=akademik',
    },
    {
      id: 'adm-ta-kalender',
      label: 'Tahun Akademik & Kalender',
      to: '/dashboard/admin/akademik?tab=kalender_ta',
    },
    {
      id: 'adm-kelas-jadwal',
      label: 'Kelas Kuliah & Jadwal',
      to: '/dashboard/admin/akademik?tab=kelas_jadwal',
    },
  ],
};

const ADMISI_MAHASISWA_GROUP: StudentNavGroupConfig = {
  id: 'adm-admisi',
  label: 'Admisi & Kemahasiswaan',
  icon: Users,
  defaultOpen: true,
  children: [
    {
      id: 'adm-pmb',
      label: 'PMB, CBT & Konversi NIM',
      to: '/dashboard/admin/akademik?tab=pmb',
    },
    {
      id: 'adm-berkas',
      label: 'Verifikasi Berkas Mahasiswa',
      to: '/dashboard/admin/akademik?tab=berkas',
    },
    {
      id: 'adm-users',
      label: 'Akun Sivitas & Dosen PA',
      to: '/dashboard/admin/akademik?tab=users',
    },
  ],
};

const KEUANGAN_GROUP: StudentNavGroupConfig = {
  id: 'adm-keuangan',
  label: 'Direktorat Keuangan (BAUK)',
  icon: Receipt,
  defaultOpen: true,
  children: [
    {
      id: 'adm-tuition',
      label: 'Tagihan & Verifikasi SPP',
      to: '/dashboard/admin/akademik?tab=tuition',
    },
  ],
};

const KONTROL_AKADEMIK_GROUP: StudentNavGroupConfig = {
  id: 'adm-kontrol-grp',
  label: '2. Kontrol & Mutu Akademik',
  icon: ClipboardCheck,
  children: [
    {
      id: 'adm-kontrol',
      label: 'Monitoring BAP, Jadwal & Nilai',
      to: '/dashboard/admin/akademik?tab=kontrol',
    },
    {
      id: 'adm-cms-akademik',
      label: 'Pusat Unduh & Dokumen',
      to: '/dashboard/admin/akademik?tab=cms',
    },
  ],
};

const LAYANAN_PUBLIK_GROUP: StudentNavGroupConfig = {
  id: 'adm-layanan',
  label: 'Layanan & Konten Publik',
  icon: Megaphone,
  children: [
    {
      id: 'adm-ppid',
      label: 'PPID & Perubahan Data',
      to: '/dashboard/admin/akademik?tab=layanan',
    },
    {
      id: 'adm-cms',
      label: 'Pusat Unduh & CMS Berita',
      to: '/dashboard/admin/akademik?tab=cms',
    },
  ],
};

export const ADMIN_AKADEMIK_NAV_GROUPS: readonly StudentNavGroupConfig[] = [
  BERANDA_NAV,
  PERSIAPAN_SEMESTER_GROUP,
  KONTROL_AKADEMIK_GROUP,
  PROFILE_NAV,
];

export const ADMIN_KEUANGAN_NAV_GROUPS: readonly StudentNavGroupConfig[] = [
  BERANDA_NAV,
  KEUANGAN_GROUP,
  PROFILE_NAV,
];

export const ADMIN_KEMAHASISWAAN_NAV_GROUPS: readonly StudentNavGroupConfig[] = [
  BERANDA_NAV,
  ADMISI_MAHASISWA_GROUP,
  LAYANAN_PUBLIK_GROUP,
  PROFILE_NAV,
];

export const SUPER_ADMIN_NAV_GROUPS: readonly StudentNavGroupConfig[] = [
  BERANDA_NAV,
  PERSIAPAN_SEMESTER_GROUP,
  ADMISI_MAHASISWA_GROUP,
  KEUANGAN_GROUP,
  KONTROL_AKADEMIK_GROUP,
  LAYANAN_PUBLIK_GROUP,
  {
    id: 'sup-lsp',
    label: 'Unit Academy & LSP',
    icon: ShieldCheck,
    children: [
      { id: 'sup-skema', label: 'Skema & Asesor', to: '/dashboard/admin/academy?tab=skema' },
      { id: 'sup-ujian', label: 'Bank Soal & Ujian', to: '/dashboard/admin/academy?tab=ujian' },
      { id: 'sup-sertifikat', label: 'Sertifikat Terbit', to: '/dashboard/admin/academy?tab=sertifikat' },
      { id: 'sup-transaksi', label: 'Transaksi & Asesor', to: '/dashboard/admin/academy?tab=transaksi' },
      { id: 'sup-tiket', label: 'Tiket PPID', to: '/dashboard/admin/academy?tab=tiket' },
    ],
  },
  PROFILE_NAV,
];

export const ADMIN_ACADEMY_NAV_GROUPS: readonly StudentNavGroupConfig[] = [
  BERANDA_NAV,
  {
    id: 'acd-lsp',
    label: 'Pelatihan & Sertifikasi LSP',
    icon: Award,
    defaultOpen: true,
    children: [
      {
        id: 'acd-skema',
        label: 'Skema & Asesor',
        to: '/dashboard/admin/academy?tab=skema',
      },
      {
        id: 'acd-ujian',
        label: 'Bank Soal, Ujian & Peserta',
        to: '/dashboard/admin/academy?tab=ujian',
      },
      {
        id: 'acd-sertifikat',
        label: 'Sertifikat Terbit',
        to: '/dashboard/admin/academy?tab=sertifikat',
      },
      {
        id: 'acd-transaksi',
        label: 'Transaksi & Akun Asesor',
        to: '/dashboard/admin/academy?tab=transaksi',
      },
      {
        id: 'acd-tiket',
        label: 'Tiket PPID',
        to: '/dashboard/admin/academy?tab=tiket',
      },
    ],
  },
  PROFILE_NAV,
];
