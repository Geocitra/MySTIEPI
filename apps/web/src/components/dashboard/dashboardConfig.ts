import type { UserRole } from '@mystiepi/shared';

export interface RoleDashboardMeta {
  label: string;
  badgeClass: string;
  summary: string;
  workspaceItems: Array<{ title: string; desc: string; to: string }>;
}

export const ROLE_META: Record<UserRole, RoleDashboardMeta> = {
  mahasiswa: {
    label: 'MAHASISWA TERDAFTAR',
    badgeClass: 'bg-[#DC171F] text-white',
    summary:
      'Akses LMS Perkuliahan, KRS, Tugas & Dispensasi, Ujian Online, serta jalur Pelatihan (Online/Offline) menuju Sertifikasi LSP.',
    workspaceItems: [
      {
        title: 'KRS & Kelas Perkuliahan LMS',
        desc: 'Ambil KRS, akses sesi hybrid, catat presensi, kumpul tugas, diskusi, dan AI kelas.',
        to: '/dashboard/krs',
      },
      {
        title: 'Pelatihan (Online/Offline) & LSP',
        desc: 'Selesaikan pelatihan prasyarat sebelum mendaftar uji sertifikasi LSP & Four Assets.',
        to: '/dashboard/academy',
      },
      {
        title: 'Transkrip LKAM & IPK',
        desc: 'Pantau IPK kumulatif, total SKS lulus, dan daftar nilai akhir mata kuliah.',
        to: '/dashboard/lkam',
      },
      {
        title: 'Profil & Pengajuan Ubah Data',
        desc: 'Lihat NIM, Prodi, status akademik, dan ajukan pembaruan data ke Admin Akademik.',
        to: '/dashboard/profile',
      },
    ],
  },
  peserta_umum: {
    label: 'PESERTA UMUM',
    badgeClass: 'bg-emerald-700 text-white',
    summary:
      'Akun peserta umum untuk informasi layanan kampus, verifikasi sertifikat, dan rujukan ke portal pelatihan/sertifikasi umum.',
    workspaceItems: [
      {
        title: 'Profil Akun',
        desc: 'Kelola informasi akun dan lihat status keanggotaan peserta umum.',
        to: '/dashboard/profile',
      },
      {
        title: 'Portal Pelatihan & LSP',
        desc: 'Lihat informasi program pelatihan & sertifikasi yang tersedia.',
        to: '/lsp',
      },
      {
        title: 'Layanan PPID & Pengaduan',
        desc: 'Ajukan pertanyaan resmi atau lacak tiket layanan kampus.',
        to: '/ppid',
      },
    ],
  },
  dosen: {
    label: 'DOSEN PENGAJAR',
    badgeClass: 'bg-amber-600 text-white',
    summary:
      'Workspace pengajaran untuk materi RBV, sesi kuliah hybrid, koreksi tugas, approval dispensasi, dan finalisasi nilai.',
    workspaceItems: [
      {
        title: 'Kelola Kelas & Nilai Mahasiswa',
        desc: 'Buat sesi kuliah, upload RBV, koreksi tugas, review dispensasi, dan finalisasi nilai.',
        to: '/elearning',
      },
      {
        title: 'Perwalian PA & Persetujuan KRS',
        desc: 'Pantau mahasiswa bimbingan akademik Anda dan setujui pengambilan KRS.',
        to: '/dashboard/dosen/perwalian',
      },
      {
        title: 'Profil & NIDN Dosen',
        desc: 'Lihat NIDN, program studi homebase, dan status asesor kompetensi.',
        to: '/dashboard/profile',
      },
      {
        title: 'Informasi Akademik',
        desc: 'Lihat kurikulum prodi dan kalender akademik kampus.',
        to: '/academics',
      },
    ],
  },
  instruktur_asesor: {
    label: 'INSTRUKTUR & ASESOR LSP',
    badgeClass: 'bg-violet-700 text-white',
    summary:
      'Workspace pelatihan Online/Offline (pencatatan kehadiran peserta) dan review portofolio asesmen BNSP.',
    workspaceItems: [
      {
        title: 'Kehadiran Pelatihan & Review Asesor',
        desc: 'Catat kehadiran peserta pelatihan Online/Offline dan review ujian sertifikasi LSP.',
        to: '/dashboard/asesor',
      },
      {
        title: 'Profil Instruktur / Asesor',
        desc: 'Lihat detail akun dan spesialisasi sertifikasi Anda.',
        to: '/dashboard/profile',
      },
      {
        title: 'Katalog Skema Pelatihan & LSP',
        desc: 'Pantau skema pelatihan dan sertifikasi yang dipublikasikan.',
        to: '/lsp',
      },
    ],
  },
  admin_akademik: {
    label: 'ADMIN AKADEMIK',
    badgeClass: 'bg-[#18181B] text-white',
    summary:
      'Pusat operasional master data akademik, seleksi & konversi NIM PMB, review pengajuan perubahan data mahasiswa, dan PPID.',
    workspaceItems: [
      {
        title: 'Panel Admin Akademik & PMB',
        desc: 'Kelola Prodi, Tahun Akademik, MK, Kelas, Users, PMB, PPID, Ubah Data & CMS.',
        to: '/dashboard/admin/akademik',
      },
      {
        title: 'Manajemen Pelatihan & LSP',
        desc: 'Tinjau atau kelola skema Lembaga Pelatihan & Sertifikasi LSP.',
        to: '/dashboard/admin/academy',
      },
      {
        title: 'Profil Administrator',
        desc: 'Lihat informasi akun admin akademik aktif.',
        to: '/dashboard/profile',
      },
    ],
  },
  admin_academy: {
    label: 'ADMIN ACADEMY & LSP',
    badgeClass: 'bg-rose-700 text-white',
    summary:
      'Manajemen skema Lembaga Pelatihan (Online/Offline), prasyarat menuju Sertifikasi LSP, dan integrasi portal eksternal.',
    workspaceItems: [
      {
        title: 'Manajemen Pelatihan & LSP',
        desc: 'Buat skema Pelatihan Online/Offline, atur prasyarat LSP, publish, & revoke sertifikat.',
        to: '/dashboard/admin/academy',
      },
      {
        title: 'Kehadiran Pelatihan & Review Asesor',
        desc: 'Pantau peserta pelatihan dan hasil asesmen BNSP.',
        to: '/dashboard/asesor',
      },
      {
        title: 'Profil Admin Academy',
        desc: 'Lihat informasi akun pengelola STIEPI Academy & LSP.',
        to: '/dashboard/profile',
      },
    ],
  },
};
