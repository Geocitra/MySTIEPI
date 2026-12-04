import { USER_ROLES } from '@mystiepi/shared';
import { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { PortalLayout } from './components/layouts/PortalLayout';
import { PublicLayout } from './components/layouts/PublicLayout';
import { AuthProvider } from './context/AuthContext';
import { HomePage } from './pages/HomePage';
import type { ModalContextData } from './types/campus';

const AcademicsPage = lazy(() =>
  import('./pages/AcademicsPage').then((m) => ({ default: m.AcademicsPage }))
);
const SekilasTentangPage = lazy(() =>
  import('./pages/about/SekilasTentangPage').then((m) => ({ default: m.SekilasTentangPage }))
);
const PimpinanOrganisasiPage = lazy(() =>
  import('./pages/about/PimpinanOrganisasiPage').then((m) => ({
    default: m.PimpinanOrganisasiPage,
  }))
);
const FaktaAngkaPage = lazy(() =>
  import('./pages/about/FaktaAngkaPage').then((m) => ({ default: m.FaktaAngkaPage }))
);
const TurKampusPage = lazy(() =>
  import('./pages/about/TurKampusPage').then((m) => ({ default: m.TurKampusPage }))
);
const KehidupanKampusPage = lazy(() =>
  import('./pages/about/KehidupanKampusPage').then((m) => ({ default: m.KehidupanKampusPage }))
);
const KehidupanPadangPage = lazy(() =>
  import('./pages/about/KehidupanPadangPage').then((m) => ({ default: m.KehidupanPadangPage }))
);
const ProdiDetailPage = lazy(() =>
  import('./pages/ProdiDetailPage').then((m) => ({ default: m.ProdiDetailPage }))
);
const EcosystemPage = lazy(() =>
  import('./pages/EcosystemPage').then((m) => ({ default: m.EcosystemPage }))
);
const StudentMarketPage = lazy(() =>
  import('./pages/StudentMarketPage').then((m) => ({ default: m.StudentMarketPage }))
);
const ProjectDetailPage = lazy(() =>
  import('./pages/ProjectDetailPage').then((m) => ({ default: m.ProjectDetailPage }))
);
const InvestorDayPage = lazy(() =>
  import('./pages/InvestorDayPage').then((m) => ({ default: m.InvestorDayPage }))
);
const LspPage = lazy(() => import('./pages/LspPage').then((m) => ({ default: m.LspPage })));
const LspDetailPage = lazy(() =>
  import('./pages/LspDetailPage').then((m) => ({ default: m.LspDetailPage }))
);
const LiteraPage = lazy(() =>
  import('./pages/LiteraPage').then((m) => ({ default: m.LiteraPage }))
);
const PmbPage = lazy(() => import('./pages/PmbPage').then((m) => ({ default: m.PmbPage })));
const PpidPage = lazy(() => import('./pages/PpidPage').then((m) => ({ default: m.PpidPage })));
const DownloadCenterPage = lazy(() =>
  import('./pages/DownloadCenterPage').then((m) => ({ default: m.DownloadCenterPage }))
);
const PerpustakaanPage = lazy(() =>
  import('./pages/PerpustakaanPage').then((m) => ({ default: m.PerpustakaanPage }))
);
const BeritaAgendaPage = lazy(() =>
  import('./pages/BeritaAgendaPage').then((m) => ({ default: m.BeritaAgendaPage }))
);
const BeritaDetailPage = lazy(() =>
  import('./pages/BeritaAgendaPage').then((m) => ({ default: m.BeritaDetailPage }))
);
const VerifyCertPage = lazy(() =>
  import('./pages/VerifyCertPage').then((m) => ({ default: m.VerifyCertPage }))
);
const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const ProfilePage = lazy(() =>
  import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const StudentKrsPage = lazy(() =>
  import('./pages/student/StudentKrsPage').then((m) => ({ default: m.StudentKrsPage }))
);
const StudentClassLayout = lazy(() =>
  import('./pages/student/StudentClassLayout').then((m) => ({
    default: m.StudentClassLayout,
  }))
);
const StudentSesiSection = lazy(() =>
  import('./pages/student/sections/StudentSesiSection').then((m) => ({
    default: m.StudentSesiSection,
  }))
);
const StudentTugasSection = lazy(() =>
  import('./pages/student/sections/StudentTugasSection').then((m) => ({
    default: m.StudentTugasSection,
  }))
);
const StudentDispensasiSection = lazy(() =>
  import('./pages/student/sections/StudentDispensasiSection').then((m) => ({
    default: m.StudentDispensasiSection,
  }))
);
const StudentMateriAiSection = lazy(() =>
  import('./pages/student/sections/StudentMateriAiSection').then((m) => ({
    default: m.StudentMateriAiSection,
  }))
);
const StudentDiskusiSection = lazy(() =>
  import('./pages/student/sections/StudentDiskusiSection').then((m) => ({
    default: m.StudentDiskusiSection,
  }))
);
const StudentOnlineClassSection = lazy(() =>
  import('./pages/student/sections/StudentOnlineClassSection').then((m) => ({
    default: m.StudentOnlineClassSection,
  }))
);
const StudentUjianSection = lazy(() =>
  import('./pages/student/sections/StudentUjianSection').then((m) => ({
    default: m.StudentUjianSection,
  }))
);
const ExamRunnerPage = lazy(() =>
  import('./pages/student/ExamRunnerPage').then((m) => ({ default: m.ExamRunnerPage }))
);
const StudentAcademyPage = lazy(() =>
  import('./pages/student/StudentAcademyPage').then((m) => ({ default: m.StudentAcademyPage }))
);
const StudentLkamPage = lazy(() =>
  import('./pages/student/StudentLkamPage').then((m) => ({ default: m.StudentLkamPage }))
);
const StudentNilaiUjianPage = lazy(() =>
  import('./pages/student/StudentNilaiUjianPage').then((m) => ({
    default: m.StudentNilaiUjianPage,
  }))
);
const StudentBillingPage = lazy(() =>
  import('./pages/student/StudentBillingPage').then((m) => ({
    default: m.StudentBillingPage,
  }))
);
const StudentKtpuPage = lazy(() =>
  import('./pages/student/StudentKtpuPage').then((m) => ({ default: m.StudentKtpuPage }))
);
const StudentPengumumanPage = lazy(() =>
  import('./pages/student/StudentPengumumanPage').then((m) => ({
    default: m.StudentPengumumanPage,
  }))
);
const StudentPenjadwalanPage = lazy(() =>
  import('./pages/student/StudentPenjadwalanPage').then((m) => ({
    default: m.StudentPenjadwalanPage,
  }))
);
const LecturerClassesPage = lazy(() =>
  import('./pages/lecturer/LecturerClassesPage').then((m) => ({
    default: m.LecturerClassesPage,
  }))
);
const LecturerClassLayout = lazy(() =>
  import('./pages/lecturer/LecturerClassLayout').then((m) => ({
    default: m.LecturerClassLayout,
  }))
);
const LecturerMaterialsSection = lazy(() =>
  import('./pages/lecturer/sections/LecturerMaterialsSection').then((m) => ({
    default: m.LecturerMaterialsSection,
  }))
);
const LecturerTugasSection = lazy(() =>
  import('./pages/lecturer/sections/LecturerTugasSection').then((m) => ({
    default: m.LecturerTugasSection,
  }))
);
const LecturerDispensasiSection = lazy(() =>
  import('./pages/lecturer/sections/LecturerDispensasiSection').then((m) => ({
    default: m.LecturerDispensasiSection,
  }))
);
const LecturerNilaiSection = lazy(() =>
  import('./pages/lecturer/sections/LecturerNilaiSection').then((m) => ({
    default: m.LecturerNilaiSection,
  }))
);
const LecturerAttendanceSection = lazy(() =>
  import('./pages/lecturer/sections/LecturerClassWrappers').then((m) => ({
    default: m.LecturerAttendanceSection,
  }))
);
const LecturerDiscussionSection = lazy(() =>
  import('./pages/lecturer/sections/LecturerClassWrappers').then((m) => ({
    default: m.LecturerDiscussionSection,
  }))
);
const LecturerExamSection = lazy(() =>
  import('./pages/lecturer/sections/LecturerClassWrappers').then((m) => ({
    default: m.LecturerExamSection,
  }))
);
const LecturerAdviseesPage = lazy(() =>
  import('./pages/lecturer/LecturerAdviseesPage').then((m) => ({
    default: m.LecturerAdviseesPage,
  }))
);
const AssessorAcademyPage = lazy(() =>
  import('./pages/lecturer/AssessorAcademyPage').then((m) => ({
    default: m.AssessorAcademyPage,
  }))
);
const AdminAkademikPage = lazy(() =>
  import('./pages/admin/AdminAkademikPage').then((m) => ({
    default: m.AdminAkademikPage,
  }))
);
const AdminAcademyPage = lazy(() =>
  import('./pages/admin/AdminAcademyPage').then((m) => ({
    default: m.AdminAcademyPage,
  }))
);

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function PageLoader() {
  return (
    <div className="min-h-[50vh] flex items-center justify-center px-6">
      <div className="font-mono text-xs uppercase tracking-widest text-zinc-500 animate-pulse">
        Memuat halaman STIEPI...
      </div>
    </div>
  );
}

export function App() {
  const [modalData, setModalData] = useState<ModalContextData | null>(null);

  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/litera" element={<LiteraPage />} />
            <Route
              element={
                <PublicLayout
                  modalData={modalData}
                  onOpenModal={setModalData}
                  onCloseModal={() => setModalData(null)}
                />
              }
            >
              <Route path="/" element={<HomePage onOpenModal={setModalData} />} />
              <Route path="/ecosystem" element={<EcosystemPage onOpenModal={setModalData} />} />
              <Route path="/ecosystem/:id" element={<ProjectDetailPage onOpenModal={setModalData} />} />
              <Route path="/lsp" element={<LspPage onOpenModal={setModalData} />} />
              <Route path="/lsp/:id" element={<LspDetailPage onOpenModal={setModalData} />} />
              <Route path="/academics" element={<AcademicsPage onOpenModal={setModalData} />} />
              <Route path="/tentang" element={<Navigate to="/tentang/sekilas" replace />} />
              <Route path="/tentang/sekilas" element={<SekilasTentangPage />} />
              <Route path="/tentang/pimpinan" element={<PimpinanOrganisasiPage />} />
              <Route path="/tentang/fakta-angka" element={<FaktaAngkaPage />} />
              <Route path="/tentang/tur-kampus" element={<TurKampusPage />} />
              <Route path="/kehidupan-kampus" element={<KehidupanKampusPage />} />
              <Route path="/kehidupan-kampus/padang" element={<KehidupanPadangPage />} />
              <Route path="/prodi/:slug" element={<ProdiDetailPage />} />
              <Route path="/investor-day" element={<InvestorDayPage onOpenModal={setModalData} />} />
              <Route path="/pmb" element={<PmbPage />} />
              <Route path="/ppid" element={<PpidPage />} />
              <Route path="/unduh" element={<DownloadCenterPage />} />
              <Route path="/perpustakaan" element={<PerpustakaanPage />} />
              <Route path="/berita" element={<BeritaAgendaPage />} />
              <Route path="/berita/:slug" element={<BeritaDetailPage />} />
              <Route path="/layanan" element={<Navigate to="/ppid" replace />} />
              <Route path="/verify" element={<VerifyCertPage />} />
              <Route path="/verify/:token" element={<VerifyCertPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>

            <Route path="/toko-mahasiswa" element={<StudentMarketPage />} />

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
                <Route path="materi" element={<StudentMateriAiSection />} />
                <Route path="diskusi" element={<StudentDiskusiSection />} />
                <Route path="online" element={<StudentOnlineClassSection />} />
                <Route path="ujian" element={<StudentUjianSection />} />
              </Route>
              <Route
                path="exam/:examId"
                element={
                  <ProtectedRoute allowedRoles={['mahasiswa']}>
                    <ExamRunnerPage />
                  </ProtectedRoute>
                }
              />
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
              <Route
                path="dosen/kelas"
                element={
                  <ProtectedRoute allowedRoles={['dosen', 'admin_akademik']}>
                    <LecturerClassesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="dosen/kelas/:kelasId"
                element={
                  <ProtectedRoute allowedRoles={['dosen', 'admin_akademik']}>
                    <LecturerClassLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="materi" replace />} />
                <Route path="materi" element={<LecturerMaterialsSection />} />
                <Route path="presensi" element={<LecturerAttendanceSection />} />
                <Route path="tugas" element={<LecturerTugasSection />} />
                <Route path="ujian" element={<LecturerExamSection />} />
                <Route path="diskusi" element={<LecturerDiscussionSection />} />
                <Route path="izin" element={<LecturerDispensasiSection />} />
                <Route path="nilai" element={<LecturerNilaiSection />} />
              </Route>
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
                    allowedRoles={['instruktur_asesor', 'admin_academy', 'admin_akademik']}
                  >
                    <AssessorAcademyPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="admin/akademik"
                element={
                  <ProtectedRoute allowedRoles={['admin_akademik']}>
                    <AdminAkademikPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="admin/academy"
                element={
                  <ProtectedRoute allowedRoles={['admin_academy', 'admin_akademik']}>
                    <AdminAcademyPage />
                  </ProtectedRoute>
                }
              />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
