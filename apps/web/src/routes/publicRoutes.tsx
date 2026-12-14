import { lazy } from 'react';
import { Navigate, Route } from 'react-router-dom';
import { PublicLayout } from '../components/layouts/PublicLayout';
import { HomePage } from '../pages/HomePage';
import type { ModalContextData } from '../types/campus';

const AcademicsPage = lazy(() =>
  import('../pages/AcademicsPage').then((m) => ({ default: m.AcademicsPage }))
);
const SekilasTentangPage = lazy(() =>
  import('../pages/about/SekilasTentangPage').then((m) => ({ default: m.SekilasTentangPage }))
);
const PimpinanOrganisasiPage = lazy(() =>
  import('../pages/about/PimpinanOrganisasiPage').then((m) => ({
    default: m.PimpinanOrganisasiPage,
  }))
);
const FaktaAngkaPage = lazy(() =>
  import('../pages/about/FaktaAngkaPage').then((m) => ({ default: m.FaktaAngkaPage }))
);
const TurKampusPage = lazy(() =>
  import('../pages/about/TurKampusPage').then((m) => ({ default: m.TurKampusPage }))
);
const KehidupanKampusPage = lazy(() =>
  import('../pages/about/KehidupanKampusPage').then((m) => ({ default: m.KehidupanKampusPage }))
);
const KehidupanPadangPage = lazy(() =>
  import('../pages/about/KehidupanPadangPage').then((m) => ({ default: m.KehidupanPadangPage }))
);
const ProdiDetailPage = lazy(() =>
  import('../pages/ProdiDetailPage').then((m) => ({ default: m.ProdiDetailPage }))
);
const EcosystemPage = lazy(() =>
  import('../pages/EcosystemPage').then((m) => ({ default: m.EcosystemPage }))
);
const StudentMarketPage = lazy(() =>
  import('../pages/StudentMarketPage').then((m) => ({ default: m.StudentMarketPage }))
);
const ProjectDetailPage = lazy(() =>
  import('../pages/ProjectDetailPage').then((m) => ({ default: m.ProjectDetailPage }))
);
const InvestorDayPage = lazy(() =>
  import('../pages/InvestorDayPage').then((m) => ({ default: m.InvestorDayPage }))
);
const LspPage = lazy(() => import('../pages/LspPage').then((m) => ({ default: m.LspPage })));
const LspDetailPage = lazy(() =>
  import('../pages/LspDetailPage').then((m) => ({ default: m.LspDetailPage }))
);
const LiteraPage = lazy(() =>
  import('../pages/LiteraPage').then((m) => ({ default: m.LiteraPage }))
);
const PmbPage = lazy(() => import('../pages/PmbPage').then((m) => ({ default: m.PmbPage })));
const PpidPage = lazy(() => import('../pages/PpidPage').then((m) => ({ default: m.PpidPage })));
const DownloadCenterPage = lazy(() =>
  import('../pages/DownloadCenterPage').then((m) => ({ default: m.DownloadCenterPage }))
);
const PerpustakaanPage = lazy(() =>
  import('../pages/PerpustakaanPage').then((m) => ({ default: m.PerpustakaanPage }))
);
const FlipbookReaderPage = lazy(() =>
  import('../pages/FlipbookReaderPage').then((m) => ({ default: m.FlipbookReaderPage }))
);
const BeritaAgendaPage = lazy(() =>
  import('../pages/BeritaAgendaPage').then((m) => ({ default: m.BeritaAgendaPage }))
);
const BeritaDetailPage = lazy(() =>
  import('../pages/BeritaAgendaPage').then((m) => ({ default: m.BeritaDetailPage }))
);
const VerifyCertPage = lazy(() =>
  import('../pages/VerifyCertPage').then((m) => ({ default: m.VerifyCertPage }))
);
const LoginPage = lazy(() =>
  import('../pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('../pages/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);

export function renderPublicRoutes(
  modalData: ModalContextData | null,
  onOpenModal: (data: ModalContextData | null) => void
) {
  return (
    <>
      <Route path="/litera" element={<LiteraPage />} />
      <Route
        element={
          <PublicLayout
            modalData={modalData}
            onOpenModal={onOpenModal}
            onCloseModal={() => onOpenModal(null)}
          />
        }
      >
        <Route path="/" element={<HomePage onOpenModal={onOpenModal} />} />
        <Route path="/ecosystem" element={<EcosystemPage onOpenModal={onOpenModal} />} />
        <Route path="/ecosystem/:id" element={<ProjectDetailPage onOpenModal={onOpenModal} />} />
        <Route path="/lsp" element={<LspPage onOpenModal={onOpenModal} />} />
        <Route path="/lsp/:id" element={<LspDetailPage onOpenModal={onOpenModal} />} />
        <Route path="/academics" element={<AcademicsPage onOpenModal={onOpenModal} />} />
        <Route path="/tentang" element={<Navigate to="/tentang/sekilas" replace />} />
        <Route path="/tentang/sekilas" element={<SekilasTentangPage />} />
        <Route path="/tentang/pimpinan" element={<PimpinanOrganisasiPage />} />
        <Route path="/tentang/fakta-angka" element={<FaktaAngkaPage />} />
        <Route path="/tentang/tur-kampus" element={<TurKampusPage />} />
        <Route path="/kehidupan-kampus" element={<KehidupanKampusPage />} />
        <Route path="/kehidupan-kampus/padang" element={<KehidupanPadangPage />} />
        <Route path="/prodi/:slug" element={<ProdiDetailPage />} />
        <Route path="/investor-day" element={<InvestorDayPage onOpenModal={onOpenModal} />} />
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
      <Route path="/perpustakaan/baca/:bookId" element={<FlipbookReaderPage />} />
    </>
  );
}
