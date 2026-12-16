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
        title: 'Tagihan & Pembayaran',
        desc: 'Pantau tagihan pelatihan, pendaftaran, dan selesaikan pembayaran digital.',
        to: '/dashboard/billing',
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
  super_admin: {
    label: 'SUPER ADMIN REKTORAT',
    badgeClass: 'bg-[#18181B] text-amber-300',
    summary:
      'Akses tata kelola penuh lintas direktorat Akademik, Keuangan, Kemahasiswaan, serta Unit Academy & LSP.',
    workspaceItems: [
      {
        title: 'Panel Direktorat Terpadu',
        desc: 'Kelola Akademik, Keuangan SPP, PMB & Kemahasiswaan, serta layanan publik.',
        to: '/dashboard/admin/akademik',
      },
      {
        title: 'Manajemen Pelatihan & LSP',
        desc: 'Kelola skema pelatihan, asesor, ujian, dan sertifikat LSP.',
        to: '/dashboard/admin/academy',
      },
    ],
  },
  admin_akademik: {
    label: 'ADMIN AKADEMIK (BAA)',
    badgeClass: 'bg-[#18181B] text-white',
    summary:
      'Pusat operasional Biro Administrasi Akademik: Prodi, MK, Tahun Akademik, Jadwal Kelas, BAP & Reopen Nilai.',
    workspaceItems: [
      {
        title: 'Master Akademik & Penjadwalan',
        desc: 'Kelola Prodi, Tahun Akademik, MK, Kelas Kuliah, dan Import KRS.',
        to: '/dashboard/admin/akademik?tab=akademik',
      },
      {
        title: 'Monitoring BAP & Nilai',
        desc: 'Pantau BAP dosen, pindah jadwal sesi, dan proses reopen nilai.',
        to: '/dashboard/admin/akademik?tab=kontrol',
      },
    ],
  },
  admin_keuangan: {
    label: 'ADMIN KEUANGAN (BAUK)',
    badgeClass: 'bg-emerald-800 text-white',
    summary:
      'Direktorat Keuangan kampus untuk penerbitan tagihan SPP/UKT, rekonsiliasi Midtrans, dan verifikasi bayar manual.',
    workspaceItems: [
      {
        title: 'Tagihan & Verifikasi SPP',
        desc: 'Terbitkan tagihan semester dan konfirmasi pembayaran mahasiswa.',
        to: '/dashboard/admin/akademik?tab=tuition',
      },
      {
        title: 'Profil Direktorat Keuangan',
        desc: 'Lihat informasi akun staf keuangan aktif.',
        to: '/dashboard/profile',
      },
    ],
  },
  admin_kemahasiswaan: {
    label: 'ADMIN KEMAHASISWAAN & PMB',
    badgeClass: 'bg-sky-800 text-white',
    summary:
      'Biro Admisi & Kemahasiswaan: seleksi PMB & Konversi NIM, verifikasi berkas mahasiswa, akun sivitas, PPID & CMS.',
    workspaceItems: [
      {
        title: 'PMB, CBT & Konversi NIM',
        desc: 'Kelola periode PMB, seleksi peserta, dan generate NIM otomatis.',
        to: '/dashboard/admin/akademik?tab=pmb',
      },
      {
        title: 'Verifikasi Berkas & Layanan',
        desc: 'Periksa dokumen mahasiswa, kelola akun PA, PPID & CMS berita.',
        to: '/dashboard/admin/akademik?tab=berkas',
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
        title: 'Profil Admin Academy',
        desc: 'Lihat informasi akun pengelola STIEPI Academy & LSP.',
        to: '/dashboard/profile',
      },
    ],
  },
};
