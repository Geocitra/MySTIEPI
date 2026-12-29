import type { UserRole } from '@mystiepi/shared';
import { ACADEMIC_WALKTHROUGHS } from './walkthroughAcademicSteps';
import { ADMIN_WALKTHROUGHS } from './walkthroughAdminSteps';
import { ELEARNING_WALKTHROUGHS } from './walkthroughElearningSteps';
import type { WalkthroughGuide } from './walkthroughTypes';

export type { WalkthroughGuide, WalkthroughStep } from './walkthroughTypes';

export function resolveWalkthroughForRoute(
  pathname: string,
  search: string,
  role?: UserRole
): WalkthroughGuide | null {
  const params = new URLSearchParams(search);

  if (pathname.startsWith('/dashboard/admin/akademik')) {
    const rawTab = params.get('tab');
    const normalized = rawTab === 'berkas_kalender' ? 'kalender_ta' : rawTab;
    const fallback =
      role === 'admin_keuangan'
        ? 'tuition'
        : role === 'admin_kemahasiswaan'
          ? 'pmb'
          : 'akademik';
    const key = `admin-akademik-${normalized || fallback}`;
    return ADMIN_WALKTHROUGHS[key] ?? ADMIN_WALKTHROUGHS['admin-akademik-akademik'];
  }

  if (pathname.startsWith('/dashboard/admin/academy')) {
    const tab = params.get('tab') || 'skema';
    return (
      ADMIN_WALKTHROUGHS[`admin-academy-${tab}`] ??
      ADMIN_WALKTHROUGHS['admin-academy-skema']
    );
  }

  if (pathname === '/dashboard') return ACADEMIC_WALKTHROUGHS['dashboard-beranda'];
  if (pathname.startsWith('/dashboard/profile')) return ACADEMIC_WALKTHROUGHS['dashboard-profile'];
  if (pathname.startsWith('/dashboard/krs')) return ACADEMIC_WALKTHROUGHS['student-krs'];
  if (pathname.startsWith('/dashboard/tuton')) return ACADEMIC_WALKTHROUGHS['student-tuton'];
  if (pathname.startsWith('/dashboard/billing')) return ACADEMIC_WALKTHROUGHS['student-billing'];
  if (pathname.startsWith('/dashboard/ktpu')) return ACADEMIC_WALKTHROUGHS['student-ktpu'];
  if (pathname.startsWith('/dashboard/lkam')) return ACADEMIC_WALKTHROUGHS['student-lkam'];
  if (pathname.startsWith('/dashboard/nilai-ujian')) return ACADEMIC_WALKTHROUGHS['student-nilai-ujian'];
  if (pathname.startsWith('/dashboard/pengumuman')) return ACADEMIC_WALKTHROUGHS['student-pengumuman'];
  if (pathname.startsWith('/dashboard/penjadwalan')) return ACADEMIC_WALKTHROUGHS['student-penjadwalan'];
  if (pathname.startsWith('/dashboard/academy')) return ACADEMIC_WALKTHROUGHS['student-academy'];
  if (pathname.startsWith('/dashboard/dosen/perwalian')) return ACADEMIC_WALKTHROUGHS['dosen-perwalian'];
  if (pathname.startsWith('/dashboard/asesor')) return ACADEMIC_WALKTHROUGHS['asesor-academy'];

  if (pathname === '/elearning') return ELEARNING_WALKTHROUGHS['elearning-dashboard'];

  if (pathname.startsWith('/elearning/dosen/kelas/')) {
    const seg = pathname.split('/')[5] || 'materi';
    return ELEARNING_WALKTHROUGHS[`dosen-${seg}`] ?? ELEARNING_WALKTHROUGHS['dosen-materi'];
  }

  if (pathname.startsWith('/elearning/kelas/')) {
    const seg = pathname.split('/')[4] || 'sesi';
    return ELEARNING_WALKTHROUGHS[`student-${seg}`] ?? ELEARNING_WALKTHROUGHS['student-sesi'];
  }

  if (pathname.startsWith('/ujian/')) return ELEARNING_WALKTHROUGHS['exam-runner'];

  return null;
}
