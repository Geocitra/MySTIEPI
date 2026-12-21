import { ROLE_GROUPS } from '@mystiepi/shared';
import { lazy } from 'react';
import { Navigate, Route } from 'react-router-dom';
import { ProtectedRoute } from '../components/auth/ProtectedRoute';
import { ElearningLayout } from '../components/layouts/ElearningLayout';
import { ExamWorkspaceLayout } from '../components/layouts/ExamWorkspaceLayout';

const ElearningDashboardPage = lazy(() =>
  import('../pages/elearning/ElearningDashboardPage').then((m) => ({
    default: m.ElearningDashboardPage,
  }))
);
const StudentClassLayout = lazy(() =>
  import('../pages/student/StudentClassLayout').then((m) => ({
    default: m.StudentClassLayout,
  }))
);
const StudentSesiSection = lazy(() =>
  import('../pages/student/sections/StudentSesiSection').then((m) => ({
    default: m.StudentSesiSection,
  }))
);
const StudentTugasSection = lazy(() =>
  import('../pages/student/sections/StudentTugasSection').then((m) => ({
    default: m.StudentTugasSection,
  }))
);
const StudentDispensasiSection = lazy(() =>
  import('../pages/student/sections/StudentDispensasiSection').then((m) => ({
    default: m.StudentDispensasiSection,
  }))
);
const StudentMateriSection = lazy(() =>
  import('../pages/student/sections/StudentMateriSection').then((m) => ({
    default: m.StudentMateriSection,
  }))
);
const StudentTanyaAiSection = lazy(() =>
  import('../pages/student/sections/StudentTanyaAiSection').then((m) => ({
    default: m.StudentTanyaAiSection,
  }))
);
const StudentDiskusiSection = lazy(() =>
  import('../pages/student/sections/StudentDiskusiSection').then((m) => ({
    default: m.StudentDiskusiSection,
  }))
);
const StudentOnlineClassSection = lazy(() =>
  import('../pages/student/sections/StudentOnlineClassSection').then((m) => ({
    default: m.StudentOnlineClassSection,
  }))
);
const StudentUjianSection = lazy(() =>
  import('../pages/student/sections/StudentUjianSection').then((m) => ({
    default: m.StudentUjianSection,
  }))
);
const StudentNilaiProgresSection = lazy(() =>
  import('../pages/student/sections/StudentNilaiProgresSection').then((m) => ({
    default: m.StudentNilaiProgresSection,
  }))
);
const ExamRunnerPage = lazy(() =>
  import('../pages/student/ExamRunnerPage').then((m) => ({ default: m.ExamRunnerPage }))
);
const LecturerClassLayout = lazy(() =>
  import('../pages/lecturer/LecturerClassLayout').then((m) => ({
    default: m.LecturerClassLayout,
  }))
);
const LecturerMaterialsSection = lazy(() =>
  import('../pages/lecturer/sections/LecturerMaterialsSection').then((m) => ({
    default: m.LecturerMaterialsSection,
  }))
);
const LecturerTugasSection = lazy(() =>
  import('../pages/lecturer/sections/LecturerTugasSection').then((m) => ({
    default: m.LecturerTugasSection,
  }))
);
const LecturerDispensasiSection = lazy(() =>
  import('../pages/lecturer/sections/LecturerDispensasiSection').then((m) => ({
    default: m.LecturerDispensasiSection,
  }))
);
const LecturerNilaiSection = lazy(() =>
  import('../pages/lecturer/sections/LecturerNilaiSection').then((m) => ({
    default: m.LecturerNilaiSection,
  }))
);
const LecturerAttendanceSection = lazy(() =>
  import('../pages/lecturer/sections/LecturerClassWrappers').then((m) => ({
    default: m.LecturerAttendanceSection,
  }))
);
const LecturerDiscussionSection = lazy(() =>
  import('../pages/lecturer/sections/LecturerClassWrappers').then((m) => ({
    default: m.LecturerDiscussionSection,
  }))
);
const LecturerExamSection = lazy(() =>
  import('../pages/lecturer/sections/LecturerClassWrappers').then((m) => ({
    default: m.LecturerExamSection,
  }))
);
const LecturerBankSoalSection = lazy(() =>
  import('../pages/lecturer/sections/LecturerClassWrappers').then((m) => ({
    default: m.LecturerBankSoalSection,
  }))
);

export function renderElearningRoutes() {
  return (
    <>
      <Route
        path="/elearning"
        element={
          <ProtectedRoute allowedRoles={[...ROLE_GROUPS.ELEARNING_ALL]}>
            <ElearningLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<ElearningDashboardPage />} />
        <Route
          path="kelas/:kelasId"
          element={
            <ProtectedRoute allowedRoles={['mahasiswa']}>
              <StudentClassLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="sesi" replace />} />
          <Route path="sesi" element={<StudentSesiSection />} />
          <Route path="tugas" element={<StudentTugasSection />} />
          <Route path="izin" element={<StudentDispensasiSection />} />
          <Route path="materi" element={<StudentMateriSection />} />
          <Route path="tanya-ai" element={<StudentTanyaAiSection />} />
          <Route path="diskusi" element={<StudentDiskusiSection />} />
          <Route path="online" element={<StudentOnlineClassSection />} />
          <Route path="ujian" element={<StudentUjianSection />} />
          <Route path="nilai" element={<StudentNilaiProgresSection />} />
        </Route>
        <Route
          path="dosen/kelas"
          element={<Navigate to="/elearning" replace />}
        />
        <Route
          path="dosen/kelas/:kelasId"
          element={
            <ProtectedRoute allowedRoles={[...ROLE_GROUPS.ELEARNING_STAFF]}>
              <LecturerClassLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="materi" replace />} />
          <Route path="materi" element={<LecturerMaterialsSection />} />
          <Route path="presensi" element={<LecturerAttendanceSection />} />
          <Route path="tugas" element={<LecturerTugasSection />} />
          <Route path="ujian" element={<LecturerExamSection />} />
          <Route path="bank-soal" element={<LecturerBankSoalSection />} />
          <Route path="diskusi" element={<LecturerDiscussionSection />} />
          <Route path="izin" element={<LecturerDispensasiSection />} />
          <Route path="nilai" element={<LecturerNilaiSection />} />
        </Route>
      </Route>

      <Route
        path="/ujian/:examId"
        element={
          <ProtectedRoute allowedRoles={['mahasiswa', 'peserta_umum']}>
            <ExamWorkspaceLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<ExamRunnerPage />} />
      </Route>
    </>
  );
}
