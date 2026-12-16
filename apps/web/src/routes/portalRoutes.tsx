import { ROLE_GROUPS, USER_ROLES } from '@mystiepi/shared';
import { lazy } from 'react';
import { Navigate, Route, useLocation, useParams } from 'react-router-dom';
import { ProtectedRoute } from '../components/auth/ProtectedRoute';
import { PortalLayout } from '../components/layouts/PortalLayout';

const DashboardPage = lazy(() =>
  import('../pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const ProfilePage = lazy(() =>
  import('../pages/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const StudentKrsPage = lazy(() =>
  import('../pages/student/StudentKrsPage').then((m) => ({ default: m.StudentKrsPage }))
);
const StudentTutonConsentPage = lazy(() =>
  import('../pages/student/StudentTutonConsentPage').then((m) => ({
    default: m.StudentTutonConsentPage,
  }))
);
const StudentAcademyPage = lazy(() =>
  import('../pages/student/StudentAcademyPage').then((m) => ({ default: m.StudentAcademyPage }))
);
const StudentLkamPage = lazy(() =>
  import('../pages/student/StudentLkamPage').then((m) => ({ default: m.StudentLkamPage }))
);
const StudentNilaiUjianPage = lazy(() =>
  import('../pages/student/StudentNilaiUjianPage').then((m) => ({
    default: m.StudentNilaiUjianPage,
  }))
);
const StudentBillingPage = lazy(() =>
  import('../pages/student/StudentBillingPage').then((m) => ({ default: m.StudentBillingPage }))
);
const StudentKtpuPage = lazy(() =>
  import('../pages/student/StudentKtpuPage').then((m) => ({ default: m.StudentKtpuPage }))
);
const StudentPengumumanPage = lazy(() =>
  import('../pages/student/StudentPengumumanPage').then((m) => ({
    default: m.StudentPengumumanPage,
  }))
);
const StudentPenjadwalanPage = lazy(() =>
  import('../pages/student/StudentPenjadwalanPage').then((m) => ({
    default: m.StudentPenjadwalanPage,
  }))
);
const LecturerAdviseesPage = lazy(() =>
  import('../pages/lecturer/LecturerAdviseesPage').then((m) => ({
    default: m.LecturerAdviseesPage,
  }))
);
const AssessorAcademyPage = lazy(() =>
  import('../pages/lecturer/AssessorAcademyPage').then((m) => ({
    default: m.AssessorAcademyPage,
  }))
);
const AdminAkademikPage = lazy(() =>
  import('../pages/admin/AdminAkademikPage').then((m) => ({
    default: m.AdminAkademikPage,
  }))
);
const AdminAcademyPage = lazy(() =>
  import('../pages/admin/AdminAcademyPage').then((m) => ({
    default: m.AdminAcademyPage,
  }))
);

function LegacyStudentClassRedirect() {
  const { kelasId, '*': subPath } = useParams<{ kelasId: string; '*': string }>();
  const { search } = useLocation();
  const suffix = subPath ? `/${subPath}` : '/sesi';
  return <Navigate to={`/elearning/kelas/${kelasId ?? ''}${suffix}${search}`} replace />;
}

function LegacyLecturerClassRedirect() {
  const { kelasId, '*': subPath } = useParams<{ kelasId: string; '*': string }>();
  const { search } = useLocation();
  const suffix = subPath ? `/${subPath}` : '/materi';
  return <Navigate to={`/elearning/dosen/kelas/${kelasId ?? ''}${suffix}${search}`} replace />;
}

function LegacyExamRedirect() {
  const { examId } = useParams<{ examId: string }>();
  return <Navigate to={`/ujian/${examId ?? ''}`} replace />;
}

export function renderPortalRoutes() {
  return (
    <Route
      path="/dashboard"
      element={
        <ProtectedRoute allowedRoles={USER_ROLES}>
          <PortalLayout />
        </ProtectedRoute>
      }
    >
      <Route index element={<DashboardPage />} />
      <Route path="profile" element={<ProfilePage />} />
      <Route
        path="krs"
        element={
          <ProtectedRoute allowedRoles={['mahasiswa']}>
            <StudentKrsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="tuton"
        element={
          <ProtectedRoute allowedRoles={['mahasiswa']}>
            <StudentTutonConsentPage />
          </ProtectedRoute>
        }
      />
      <Route path="kelas" element={<Navigate to="/elearning" replace />} />
      <Route path="kelas/:kelasId/*" element={<LegacyStudentClassRedirect />} />
      <Route path="exam/:examId" element={<LegacyExamRedirect />} />
      <Route
        path="academy"
        element={
          <ProtectedRoute allowedRoles={['mahasiswa', 'peserta_umum']}>
            <StudentAcademyPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="lkam"
        element={
          <ProtectedRoute allowedRoles={['mahasiswa']}>
            <StudentLkamPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="nilai-ujian"
        element={
          <ProtectedRoute allowedRoles={['mahasiswa']}>
            <StudentNilaiUjianPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="billing"
        element={
          <ProtectedRoute allowedRoles={['mahasiswa', 'peserta_umum']}>
            <StudentBillingPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="ktpu"
        element={
          <ProtectedRoute allowedRoles={['mahasiswa']}>
            <StudentKtpuPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="pengumuman"
        element={
          <ProtectedRoute allowedRoles={['mahasiswa']}>
            <StudentPengumumanPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="penjadwalan"
        element={
          <ProtectedRoute allowedRoles={['mahasiswa']}>
            <StudentPenjadwalanPage />
          </ProtectedRoute>
        }
      />
      <Route path="dosen/kelas" element={<Navigate to="/elearning" replace />} />
      <Route path="dosen/kelas/:kelasId/*" element={<LegacyLecturerClassRedirect />} />
      <Route path="admin-akademik" element={<Navigate to="/dashboard/admin/akademik" replace />} />
      <Route path="admin-academy" element={<Navigate to="/dashboard/admin/academy" replace />} />
      <Route path="assessor" element={<Navigate to="/dashboard/asesor" replace />} />
      <Route
        path="dosen/perwalian"
        element={
          <ProtectedRoute allowedRoles={['dosen']}>
            <LecturerAdviseesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="asesor"
        element={
          <ProtectedRoute
            allowedRoles={['instruktur_asesor', ...ROLE_GROUPS.LSP_ADMIN]}
          >
            <AssessorAcademyPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="admin/akademik"
        element={
          <ProtectedRoute allowedRoles={[...ROLE_GROUPS.ALL_DIRECTORATE_ADMIN]}>
            <AdminAkademikPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="admin/academy"
        element={
          <ProtectedRoute allowedRoles={[...ROLE_GROUPS.LSP_ADMIN]}>
            <AdminAcademyPage />
          </ProtectedRoute>
        }
      />
    </Route>
  );
}
