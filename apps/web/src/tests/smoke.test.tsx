import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BenchmarkShowcaseSection } from '../components/sections/BenchmarkShowcaseSection';
import { Navbar } from '../components/sections/Navbar';
import { ProtectedRoute } from '../components/auth/ProtectedRoute';
import { ElearningLayout } from '../components/layouts/ElearningLayout';
import { ExamWorkspaceLayout } from '../components/layouts/ExamWorkspaceLayout';
import { PortalLayout } from '../components/layouts/PortalLayout';
import { ElearningDashboardPage } from '../pages/elearning/ElearningDashboardPage';
import { AuthProvider } from '../context/AuthContext';
import { clearAuthTokens, setAuthTokens } from '../lib/api';
import { AdminAkademikPage } from '../pages/admin/AdminAkademikPage';
import { AdminDocsAndCalendarTab } from '../components/admin/AdminDocsAndCalendarTab';
import { AdminPmbCbtSection } from '../components/admin/AdminPmbCbtSection';
import { DashboardPage } from '../pages/DashboardPage';
import { LoginPage } from '../pages/LoginPage';
import { LiteraPage } from '../pages/LiteraPage';
import { LspPage } from '../pages/LspPage';
import { PerpustakaanPage } from '../pages/PerpustakaanPage';
import { PmbPage } from '../pages/PmbPage';
import { ChangePasswordCard } from '../pages/profile/ChangePasswordCard';
import { TabBerkasTerunggah } from '../pages/profile/tabs/TabBerkasTerunggah';
import { LecturerClassLayout } from '../pages/lecturer/LecturerClassLayout';
import { LecturerExamTab } from '../components/lecturer/LecturerExamTab';
import { LecturerDispensasiSection } from '../pages/lecturer/sections/LecturerDispensasiSection';
import { LecturerMaterialsSection } from '../pages/lecturer/sections/LecturerMaterialsSection';
import { StudentClassLayout } from '../pages/student/StudentClassLayout';
import { StudentDiskusiSection } from '../pages/student/sections/StudentDiskusiSection';
import { StudentLkamPage } from '../pages/student/StudentLkamPage';
import { StudentNilaiProgresSection } from '../pages/student/sections/StudentNilaiProgresSection';
import { StudentOnlineClassSection } from '../pages/student/sections/StudentOnlineClassSection';
import { StudentSesiSection } from '../pages/student/sections/StudentSesiSection';
import { StudentAcademyPage } from '../pages/student/StudentAcademyPage';
import { StudentKrsPage } from '../pages/student/StudentKrsPage';
import { StudentKtpuPage } from '../pages/student/StudentKtpuPage';
import { StudentTutonConsentPage } from '../pages/student/StudentTutonConsentPage';
import { LecturerDiscussionTab } from '../components/lecturer/LecturerDiscussionTab';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('MySTIEPI Headless UI Smoke Tests (jsdom)', () => {
  beforeEach(() => {
    localStorage.clear();
    clearAuthTokens();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('1) LoginPage validates LoginSchema before fetch and redirects to Dashboard on success', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/auth/login')) {
        return jsonResponse({
          success: true,
          message: 'Login berhasil',
          data: {
            access_token: 'jwt-test-access',
            user: {
              id: '11111111-1111-4111-8111-111111111111',
              email: 'budi@stiepi.ac.id',
              nama_lengkap: 'Budi Mahasiswa',
              no_hp: '081234567890',
              avatar_url: null,
              primary_role: 'mahasiswa',
              is_active: true,
            },
          },
        });
      }
      if (url.endsWith('/auth/me')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            id: '11111111-1111-4111-8111-111111111111',
            email: 'budi@stiepi.ac.id',
            namaLengkap: 'Budi Mahasiswa',
            noHp: '081234567890',
            avatarUrl: null,
            primaryRole: 'mahasiswa',
            isActive: true,
            mahasiswaProfile: {
              id: '22222222-2222-4222-8222-222222222222',
              nim: '202601001',
              angkatan: 2026,
              statusAkademik: 'aktif',
              prodi: { id: 'p1', kodeProdi: 'MNJ', namaProdi: 'Manajemen', jenjang: 'S1' },
            },
          },
        });
      }
      return jsonResponse({ success: false, message: 'Not found' }, 404);
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    // Invalid short password blocked by LoginSchema without fetch
    fireEvent.change(screen.getByPlaceholderText(/202501001/i), {
      target: { value: '202601001' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Minimal 6 karakter/i), {
      target: { value: '123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Masuk ke Portal/i }));

    expect(await screen.findByText(/Password minimal 6 karakter/i)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    // Valid password succeeds and renders Dashboard with NIM
    fireEvent.change(screen.getByPlaceholderText(/Minimal 6 karakter/i), {
      target: { value: 'Password123!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Masuk ke Portal/i }));

    expect(await screen.findByText(/Selamat Datang, Budi Mahasiswa/i)).toBeInTheDocument();
    expect(screen.getByText(/NIM: 202601001/i)).toBeInTheDocument();
  });

  it('offers student-only demo sign-in buttons that authenticate through the API', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/auth/login')) {
        return jsonResponse({
          success: true,
          message: 'Login berhasil',
          data: {
            access_token: 'jwt-demo-access',
            refresh_token: 'jwt-demo-refresh',
            user: {
              id: '11111111-1111-4111-8111-111111111111',
              email: 'mhs1@stiepi.ac.id',
              nama_lengkap: 'Aulia Putri Rahma',
              no_hp: null,
              avatar_url: null,
              primary_role: 'mahasiswa',
              is_active: true,
            },
          },
        });
      }
      if (url.endsWith('/auth/me')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            id: '11111111-1111-4111-8111-111111111111',
            email: 'mhs1@stiepi.ac.id',
            namaLengkap: 'Aulia Putri Rahma',
            noHp: null,
            avatarUrl: null,
            primaryRole: 'mahasiswa',
            isActive: true,
            mahasiswaProfile: {
              id: '22222222-2222-4222-8222-222222222222',
              nim: '202601001',
              angkatan: 2026,
              statusAkademik: 'aktif',
              prodi: { id: 'p1', kodeProdi: 'MNJ', namaProdi: 'Manajemen', jenjang: 'S1' },
            },
          },
        });
      }
      return jsonResponse({ success: true, message: 'OK', data: [] });
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/dashboard" element={<div>STUDENT DEMO DASHBOARD</div>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    expect(screen.getByRole('button', { name: /Aulia Putri Rahma/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Raka Pratama Putra/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Siti Nurhaliza/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Bagas Adriansyah/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Admin Akademik/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Aulia Putri Rahma/i }));

    expect(await screen.findByText('STUDENT DEMO DASHBOARD')).toBeInTheDocument();
    const loginCall = fetchMock.mock.calls.find(([input]) => String(input).endsWith('/auth/login'));
    expect(loginCall).toBeDefined();
    expect(JSON.parse(String(loginCall?.[1]?.body))).toEqual({
      identifier: 'mhs1@stiepi.ac.id',
      password: 'password123',
    });
  });

  it('links the navbar to the standalone LITERA app', () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <Navbar onOpenModal={vi.fn()} />
        </MemoryRouter>
      </AuthProvider>
    );

    expect(screen.getByRole('link', { name: /^LITERA$/ })).toHaveAttribute(
      'href',
      '/litera'
    );
  });

  it('keeps PMB available in Layanan and the compact menu without a header CTA', () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <Navbar onOpenModal={vi.fn()} />
        </MemoryRouter>
      </AuthProvider>
    );

    expect(screen.queryByRole('link', { name: 'DAFTAR PMB' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /LAYANAN/i }));
    expect(screen.getByRole('link', { name: /Pendaftaran & Lacak PMB/i })).toHaveAttribute(
      'href',
      '/pmb'
    );

    fireEvent.click(screen.getByRole('button', { name: 'Toggle Menu' }));
    expect(screen.getByRole('link', { name: 'DAFTAR PMB' })).toHaveAttribute('href', '/pmb');
  });

  it('links the navbar to the digital library', () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <Navbar onOpenModal={vi.fn()} />
        </MemoryRouter>
      </AuthProvider>
    );

    expect(screen.getByRole('link', { name: 'Perpustakaan Digital' })).toHaveAttribute(
      'href',
      '/perpustakaan'
    );
  });

  it('searches the digital library and links to the selected PDF', () => {
    render(<PerpustakaanPage />);

    expect(
      screen.getByRole('heading', { name: 'Bacaan untuk membuka sudut pandang.' })
    ).toBeInTheDocument();

    fireEvent.change(screen.getByRole('searchbox', { name: /Cari bacaan/i }), {
      target: { value: 'geopolitik' },
    });

    expect(screen.getByText('Geopolitik Maritim')).toBeInTheDocument();
    expect(screen.getByText('Geopolitik Global')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Baca Geopolitik Maritim dalam PDF' })
    ).toHaveAttribute('href', '/library/geopolitik-maritim.pdf');
    expect(
      screen.queryByRole('link', { name: 'Baca Smart Governance DKI Jakarta dalam PDF' })
    ).not.toBeInTheDocument();
  });

  it('renders LITERA as a standalone public training and certification storefront', () => {
    render(<LiteraPage />);

    expect(
      screen.getByRole('heading', { name: /Belajar keterampilan\. Siapkan sertifikasi\./i })
    ).toBeInTheDocument();
    expect(screen.getByText('Pelatihan umum')).toBeInTheDocument();
    expect(screen.getByText('Sertifikasi umum')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Navigasi LITERA' })).toBeInTheDocument();
    expect(screen.getByRole('contentinfo').textContent).toContain('LITERA');
    expect(document.title).toBe('LITERA | Pelatihan & Sertifikasi Umum');
    expect(screen.getByRole('link', { name: /Tanya tentang pelatihan/i })).toHaveAttribute(
      'href',
      'mailto:info@stiepi.ac.id?subject=Informasi%20Pelatihan%20Umum%20LITERA'
    );
  });

  it('opens a simulated student video class and toggles local meeting controls', () => {
    const classContext = {
      kelasId: 'demo-class',
      kelasInfo: null,
      sesiList: [],
      presensi: null,
      tugasList: [],
      refreshClassData: async () => {},
      setPresensi: vi.fn(),
      setError: vi.fn(),
      setNotice: vi.fn(),
    };

    render(
      <MemoryRouter initialEntries={['/dashboard/kelas/demo-class/online']}>
        <Routes>
          <Route element={<Outlet context={classContext} />}>
            <Route
              path="/dashboard/kelas/:kelasId/online"
              element={<StudentOnlineClassSection />}
            />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText(/Ruang kelas tatap muka virtual/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Masuk ke kelas online/i }));

    expect(screen.getAllByText('Dosen pengampu').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: /Nyalakan kamera/i }));
    expect(screen.getByText('Kamera demo aktif')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Keluar dari kelas/i }));
    expect(screen.getByRole('button', { name: /Masuk ke kelas online/i })).toBeInTheDocument();
  });

  it('2) ProtectedRoute redirects guests to /login and blocks unauthorized roles with 403', async () => {
    // Guest redirected to /login
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route path="/login" element={<div>HALAMAN LOGIN</div>} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <div>HALAMAN DASHBOARD</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );
    expect(await screen.findByText('HALAMAN LOGIN')).toBeInTheDocument();
    cleanup();

    // Logged-in peserta_umum blocked from admin_akademik route
    setAuthTokens('jwt-umum');
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      jsonResponse({
        success: true,
        message: 'OK',
        data: {
          id: '33333333-3333-4333-8333-333333333333',
          email: 'umum@example.com',
          namaLengkap: 'Peserta Umum',
          noHp: null,
          avatarUrl: null,
          primaryRole: 'peserta_umum',
          isActive: true,
        },
      })
    );

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/dashboard/admin/akademik']}>
          <Routes>
            <Route
              path="/dashboard/admin/akademik"
              element={
                <ProtectedRoute allowedRoles={['admin_akademik']}>
                  <div>ADMIN PANEL</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    expect(await screen.findByText(/403 \/\/ AKSES DIBATASI/i)).toBeInTheDocument();
  });

  it('3) StudentAcademyPage separates Pelatihan (Online/Offline) from LSP and handles prerequisite errors', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes('/certifications/skemas')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: [
            {
              id: 'skema-trn-1',
              kodeSkema: 'TRN-ACC-OFF',
              namaSkema: 'Pelatihan Akuntansi Offline',
              deskripsi: 'Pelatihan tatap muka di lab kampus.',
              academyCategory: 'FINANCE_ACCOUNTING',
              certificateType: 'COURSE_COMPLETION',
              programKind: 'PELATIHAN',
              deliveryMode: 'OFFLINE',
              targetAudience: 'MAHASISWA_ONLY',
              lokasiOffline: 'Lab Komputer Gedung B STIEPI',
              jadwalMulai: null,
              jadwalSelesai: null,
              prerequisiteSkemaId: null,
              externalPortalUrl: null,
              issuerName: 'STIEPI Academy',
              lspSchemeCode: null,
              isCountedForGraduation: false,
              biaya: '0',
              durasiMenit: 120,
              passingGrade: '75',
              maxAttempts: 2,
              masaBerlakuBulan: null,
              isPublished: true,
            },
            {
              id: 'skema-lsp-1',
              kodeSkema: 'LSP-BANK-01',
              namaSkema: 'Sertifikasi LSP Perbankan',
              deskripsi: 'Uji kompetensi BNSP.',
              academyCategory: 'FINANCE_ACCOUNTING',
              certificateType: 'BNSP_COMPETENCY',
              programKind: 'SERTIFIKASI_LSP',
              deliveryMode: 'ONLINE',
              targetAudience: 'MAHASISWA_ONLY',
              lokasiOffline: null,
              jadwalMulai: null,
              jadwalSelesai: null,
              prerequisiteSkemaId: 'skema-trn-1',
              externalPortalUrl: null,
              issuerName: 'LSP Perbankan BNSP',
              lspSchemeCode: 'LSP-01',
              isCountedForGraduation: true,
              biaya: '0',
              durasiMenit: 90,
              passingGrade: '75',
              maxAttempts: 2,
              masaBerlakuBulan: 36,
              isPublished: true,
            },
          ],
        });
      }
      if (url.includes('/certifications/four-assets/me')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            asset_1_academic_degree: { ipk: 3.75, total_sks_lulus: 120 },
            asset_2_professional_credentials: {
              earned_count: 0,
              required_minimum: 2,
              is_graduation_requirement_met: false,
              certificates: [],
            },
          },
        });
      }
      if (url.includes('/certifications/me')) {
        return jsonResponse({ success: true, message: 'OK', data: [] });
      }
      if (url.includes('/certifications/enroll') && init?.method === 'POST') {
        return jsonResponse(
          {
            success: false,
            error_code: 'PREREQUISITE_NOT_MET',
            message: 'Anda wajib menyelesaikan pelatihan prasyarat sebelum mendaftar sertifikasi ini',
          },
          409
        );
      }
      return jsonResponse({ success: false, message: 'Not found' }, 404);
    });

    render(
      <MemoryRouter>
        <StudentAcademyPage />
      </MemoryRouter>
    );

    expect(await screen.findByText(/IPK 3\.75 • 120 SKS Lulus/i)).toBeInTheDocument();
    expect(screen.getByText('Pelatihan Akuntansi Offline')).toBeInTheDocument();
    expect(screen.getByText('Lab Komputer Gedung B STIEPI')).toBeInTheDocument();

    // Switch to LSP tab and verify prerequisite badge & 409 guard message
    fireEvent.click(screen.getByRole('button', { name: /2\. Sertifikasi LSP/i }));
    expect(await screen.findByText('Sertifikasi LSP Perbankan')).toBeInTheDocument();
    expect(screen.getByText(/Prasyarat:/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Daftar Program/i }));
    expect(
      await screen.findByText(/wajib menyelesaikan pelatihan prasyarat/i)
    ).toBeInTheDocument();
  });

  it('4) LspPage renders live Pelatihan & LSP catalog and AdminAkademikPage submits SIADAK KRS import', async () => {
    let siadakCalled = false;

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes('/certifications/skemas')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: [
            {
              id: 'skema-pub-1',
              kodeSkema: 'TRN-BANK-ONL',
              namaSkema: 'Pelatihan Perbankan Online',
              deskripsi: 'Pelatihan online resmi mahasiswa.',
              academyCategory: 'FINANCE_ACCOUNTING',
              certificateType: 'COURSE_COMPLETION',
              programKind: 'PELATIHAN',
              deliveryMode: 'ONLINE',
              targetAudience: 'MAHASISWA_ONLY',
              lokasiOffline: null,
              jadwalMulai: null,
              jadwalSelesai: null,
              prerequisiteSkemaId: null,
              externalPortalUrl: 'https://skillhub-partner.example.com',
              issuerName: 'STIEPI Academy',
              lspSchemeCode: null,
              isCountedForGraduation: false,
              biaya: '0',
              durasiMenit: 60,
              passingGrade: '75',
              maxAttempts: 2,
              masaBerlakuBulan: null,
              isPublished: true,
            },
          ],
        });
      }
      if (url.includes('/academic/krs/siadak-import') && init?.method === 'POST') {
        siadakCalled = true;
        return jsonResponse({ success: true, message: 'OK', data: { importedCount: 1 } });
      }
      if (url.includes('/users?')) {
        return jsonResponse({ success: true, message: 'OK', data: [], meta: { total: 0 } });
      }
      return jsonResponse({ success: true, message: 'OK', data: [] });
    });

    // Verify LspPage live catalog
    render(
      <MemoryRouter>
        <LspPage onOpenModal={vi.fn()} />
      </MemoryRouter>
    );
    expect(await screen.findByText('Pelatihan Perbankan Online')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Portal Umum/i })).toHaveAttribute(
      'href',
      'https://skillhub-partner.example.com'
    );
    cleanup();

    // Verify AdminAkademikPage SIADAK KRS import
    render(
      <MemoryRouter initialEntries={['/dashboard/admin/akademik?tab=kelas_jadwal']}>
        <AdminAkademikPage />
      </MemoryRouter>
    );

    fireEvent.click(await screen.findByRole('button', { name: /Import KRS SIADAK/i }));
    const textarea = await screen.findByPlaceholderText('202601001,MNJ101,20261,A');
    fireEvent.change(textarea, { target: { value: '202601001,MNJ101,20261,A' } });
    fireEvent.click(screen.getByRole('button', { name: /Import KRS Batch/i }));

    await waitFor(() => expect(siadakCalled).toBe(true));
    expect(
      await screen.findByText(/Import KRS SIADAK selesai \(1 baris diproses\)/i)
    ).toBeInTheDocument();
  });

  it('5) BenchmarkShowcaseSection renders Fakta & Angka, Beasiswa, Campus Life, and live Agenda', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      jsonResponse({
        success: true,
        message: 'OK',
        data: [
          {
            id: 'ag-1',
            tipe: 'AGENDA',
            judul: 'Investor Day & Uji LSP Batch 1',
            slug: 'investor-day-batch-1',
            ringkasan: null,
            konten: 'Agenda resmi kampus.',
            thumbnailUrl: null,
            eventDate: '2026-11-15T00:00:00.000Z',
            publishedAt: '2026-10-01T00:00:00.000Z',
          },
        ],
      })
    );

    render(
      <MemoryRouter>
        <BenchmarkShowcaseSection />
      </MemoryRouter>
    );

    expect(screen.getByText(/Kredibilitas Akademik & Rekam Jejak STIEPI/i)).toBeInTheDocument();
    expect(screen.getByText(/Tersedia Jalur Reguler, Kelas Karyawan & Beasiswa Prestasi/i)).toBeInTheDocument();
    expect(screen.getByText(/Kehidupan Kampus & STIEPI Berdampak/i)).toBeInTheDocument();
    expect(screen.getByText(/Dokumentasi Kampus, UKM & Pengabdian UMKM/i)).toBeInTheDocument();
    expect(await screen.findByText('Investor Day & Uji LSP Batch 1')).toBeInTheDocument();
  });

  it('6) ChangePasswordCard validates mismatch and submits PATCH /auth/change-password', async () => {
    setAuthTokens('jwt-old-access', 'jwt-old-refresh', true);
    let called = false;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      if (String(input).endsWith('/auth/change-password') && init?.method === 'PATCH') {
        called = true;
        return jsonResponse({
          success: true,
          message: 'OK',
          data: { changed: true, access_token: 'jwt-rotated-access' },
        });
      }
      return jsonResponse({ success: true, message: 'OK', data: null });
    });

    render(<ChangePasswordCard />);

    fireEvent.change(screen.getByPlaceholderText('Min. 6 karakter'), {
      target: { value: 'OldPass123' },
    });
    fireEvent.change(screen.getByPlaceholderText('Min. 8 karakter'), {
      target: { value: 'NewPass2026!' },
    });
    fireEvent.change(screen.getByPlaceholderText('Ulangi password baru'), {
      target: { value: 'Mismatch123!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Simpan Password Baru/i }));
    expect(await screen.findByText(/Konfirmasi password baru tidak sama/i)).toBeInTheDocument();
    expect(called).toBe(false);

    fireEvent.change(screen.getByPlaceholderText('Ulangi password baru'), {
      target: { value: 'NewPass2026!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Simpan Password Baru/i }));
    await waitFor(() => expect(called).toBe(true));
    expect(await screen.findByText(/Password berhasil diperbarui/i)).toBeInTheDocument();
  });

  it('7) StudentKrsPage shows schedule, riwayat_nilai_mk badge, and overdue TUITION alert', async () => {
    setAuthTokens('jwt-mhs-access', 'jwt-mhs-refresh', true);
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/academic/kelas')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: [
            {
              id: 'kls-1',
              namaKelas: 'A',
              kuota: 40,
              bobotPresensi: 15,
              bobotTugas: 25,
              bobotUts: 30,
              bobotUas: 30,
              metodePembelajaran: 'Tuweb / Tuton',
              hari: 'Senin',
              jamMulai: '08:00',
              jamSelesai: '10:30',
              lokasi: 'R.201',
              mataKuliah: { id: 'mk-1', kodeMk: 'MNJ101', namaMk: 'Pengantar Manajemen', sks: 3 },
              tahunAkademik: { id: 'ta-1', kode: '20261', nama: '2026/2027 Ganjil' },
              dosen: { id: 'dsn-1', nidn: '001122', user: { namaLengkap: 'Dr. Andi' } },
              _count: { enrollments: 5 },
              riwayat_nilai_mk: { status: 'MENGULANG', nilai_huruf: 'D' },
            },
          ],
        });
      }
      if (url.endsWith('/academic/krs/me')) {
        return jsonResponse({ success: true, message: 'OK', data: [] });
      }
      if (url.endsWith('/billing/student/summary')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            active_bill_total: 2500000,
            paid_bill_total: 0,
            transactions: [
              {
                id: 'tx-spp-1',
                orderId: 'SPP-20261-001',
                itemType: 'TUITION',
                itemId: 'ta-1',
                billingTitle: 'SPP Ganjil 2026',
                dueDate: '2020-01-01T00:00:00.000Z',
                amount: '2500000',
                status: 'pending',
                createdAt: '2026-08-01T00:00:00.000Z',
              },
            ],
          },
        });
      }
      return jsonResponse({ success: true, message: 'OK', data: null });
    });

    render(
      <MemoryRouter>
        <StudentKrsPage />
      </MemoryRouter>
    );

    expect(
      await screen.findByText(/Tagihan SPP Jatuh Tempo — Persetujuan KRS Diblokir/i)
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Bayar SPP di Billing/i })).toHaveAttribute(
      'href',
      '/dashboard/billing'
    );
    expect(screen.getByText(/Mengulang \(D\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Senin \(08:00–10:30\)/i)).toBeInTheDocument();
  });

  it('8) StudentKtpuPage warns on draft_krs_count and DashboardPage links TUITION bill to /dashboard/billing', async () => {
    setAuthTokens('jwt-mhs-access', 'jwt-mhs-refresh', true);
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/auth/me')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            id: '11111111-1111-4111-8111-111111111111',
            email: 'budi@stiepi.ac.id',
            namaLengkap: 'Budi Mahasiswa',
            noHp: null,
            avatarUrl: null,
            primaryRole: 'mahasiswa',
            isActive: true,
            mahasiswaProfile: {
              id: 'mhs-1',
              nim: '202601001',
              angkatan: 2026,
              statusAkademik: 'aktif',
              prodi: { id: 'p1', kodeProdi: 'MNJ', namaProdi: 'Manajemen', jenjang: 'S1' },
            },
          },
        });
      }
      if (url.endsWith('/academic/student/overview')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            min_attendance_percent: 75,
            draft_krs_count: 2,
            pending_tuition_count: 1,
            upcoming_tasks: [],
            upcoming_sessions: [],
            exams: [],
          },
        });
      }
      if (url.endsWith('/billing/transactions/me')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: [
            {
              id: 'tx-spp-2',
              orderId: 'SPP-20261-002',
              itemType: 'TUITION',
              amount: '2500000',
              status: 'pending',
              createdAt: '2026-08-01T00:00:00.000Z',
            },
          ],
        });
      }
      if (url.endsWith('/academic/krs/me')) {
        return jsonResponse({ success: true, message: 'OK', data: [] });
      }
      return jsonResponse({ success: true, message: 'OK', data: null });
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/dashboard/ktpu']}>
          <Routes>
            <Route path="/dashboard/ktpu" element={<StudentKtpuPage />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    expect(await screen.findByText(/2 mata kuliah berstatus draft/i)).toBeInTheDocument();
    cleanup();

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route path="/dashboard" element={<DashboardPage />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    expect(await screen.findByRole('link', { name: /Cek & Bayar Billing/i })).toHaveAttribute(
      'href',
      '/dashboard/billing'
    );
  });

  it('9) StudentClassLayout renders Mode E-Learning, Pendahuluan + Sesi 1 tabs, Progress Bar & Nilai & Progres tab', async () => {
    setAuthTokens('jwt-mhs-access', 'jwt-mhs-refresh', true);
    const kelasId = '550e8400-e29b-41d4-a716-446655440000';

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/auth/me')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            id: '11111111-1111-4111-8111-111111111111',
            email: 'budi@stiepi.ac.id',
            namaLengkap: 'Budi Mahasiswa',
            noHp: null,
            avatarUrl: null,
            primaryRole: 'mahasiswa',
            isActive: true,
            mahasiswaProfile: {
              id: 'mhs-1',
              nim: '202601001',
              angkatan: 2026,
              statusAkademik: 'aktif',
              prodi: { id: 'p1', kodeProdi: 'MNJ', namaProdi: 'Manajemen', jenjang: 'S1' },
            },
          },
        });
      }
      if (url.endsWith(`/learning/kelas/${kelasId}/sesi`)) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: [
            {
              id: 'sesi-0',
              pertemuanKe: 0,
              judul: 'Pendahuluan: RAT & Kontrak Tuton',
              deskripsi: 'Orientasi perkuliahan.',
              deliveryMode: 'ONLINE_ASYNC',
              unlockAt: null,
              lockAt: null,
              bahanAjars: [],
              tugasList: [],
              discussions: [],
              exams: [],
              student_progress: {
                presensi_status: null,
                presensi_done: false,
                accessed_material_ids: [],
                replied_discussion_ids: [],
                submitted_tugas_ids: [],
                attempted_exam_ids: [],
              },
            },
            {
              id: 'sesi-1',
              pertemuanKe: 1,
              judul: 'Sesi 1: Pengantar Tuton',
              deskripsi: 'Inisiasi 1.',
              deliveryMode: 'ONLINE_ASYNC',
              unlockAt: null,
              lockAt: null,
              bahanAjars: [
                {
                  id: 'mat-1',
                  judul: 'Modul Inisiasi 1',
                  tipe: 'pdf',
                  fileUrl: '/files/m1.pdf',
                  isLibraryMaster: false,
                },
              ],
              tugasList: [],
              discussions: [{ id: 'disc-1', nama: 'Forum Diskusi Sesi 1', tipe: 'forum_sesi' }],
              exams: [],
              student_progress: {
                presensi_status: 'hadir',
                presensi_done: true,
                accessed_material_ids: ['mat-1'],
                replied_discussion_ids: [],
                submitted_tugas_ids: [],
                attempted_exam_ids: [],
              },
            },
          ],
        });
      }
      if (url.endsWith(`/learning/kelas/${kelasId}/presensi/me`)) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            kelas_id: kelasId,
            total_sesi: 8,
            hadir_count: 1,
            izin_sakit_count: 0,
            attendance_percent: 12.5,
            records: [
              {
                id: 'pr-1',
                sesiId: 'sesi-1',
                status: 'hadir',
                recordedAt: '2026-10-01T08:00:00.000Z',
              },
            ],
          },
        });
      }
      if (url.endsWith('/academic/krs/me')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: [
            {
              id: 'enr-1',
              status: 'approved',
              enrolledAt: '2026-09-01T00:00:00.000Z',
              tutonActivatedAt: '2026-09-02T00:00:00.000Z',
              kelas: {
                id: kelasId,
                namaKelas: 'A',
                kuota: 40,
                bobotPresensi: 20,
                bobotTugas: 30,
                bobotUts: 25,
                bobotUas: 25,
                mataKuliah: { id: 'mk-1', kodeMk: 'MNJ101', namaMk: 'Pengantar Manajemen', sks: 3 },
                tahunAkademik: { id: 'ta-1', kode: '20261', nama: '2026/2027 Ganjil' },
                dosen: { id: 'd-1', nidn: '001122', user: { namaLengkap: 'Dr. Andi' } },
              },
            },
          ],
        });
      }
      if (url.endsWith(`/grading/kelas/${kelasId}/me`)) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            kelas: {
              id: kelasId,
              nama_kelas: 'A',
              kode_mk: 'MNJ101',
              nama_mk: 'Pengantar Manajemen',
              sks: 3,
            },
            weights: { presensi: 20, tugas: 30, uts: 25, uas: 25 },
            attendance: { hadir_count: 1, total_sesi_wajib: 8, percent: 12.5 },
            materials: { accessed_count: 1, total_materials: 2 },
            discussions: { replied_count: 1, total_forum_sesi: 5 },
            tugas: { submitted_count: 0, graded_count: 0, total_tugas: 3, avg_score: 0 },
            exams: { uts_score: 0, uas_score: 0, quiz_attempted_count: 0 },
            progress_percent: 33,
            progres_sementara: {
              skor_total: 2.5,
              nilai_huruf: 'E',
              bobot_mutu: 0,
              is_lulus: false,
            },
            nilai_akhir: null,
          },
        });
      }
      return jsonResponse({ success: true, message: 'OK', data: [] });
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={[`/elearning/kelas/${kelasId}/sesi`]}>
          <Routes>
            <Route path="/elearning" element={<ElearningLayout />}>
              <Route path="kelas/:kelasId" element={<StudentClassLayout />}>
                <Route path="sesi" element={<StudentSesiSection />} />
                <Route path="nilai" element={<StudentNilaiProgresSection />} />
              </Route>
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    expect(await screen.findByText(/Mode E-Learning/i)).toBeInTheDocument();
    expect(screen.queryByText(/Registrasi & Billing/i)).not.toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Kembali ke Portal Akademik/i }).length).toBeGreaterThan(
      0
    );
    expect(await screen.findByText(/Progress Penyelesaian Kelas Tuton/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Pendahuluan/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Sesi 1$/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Sesi 1$/i }));
    expect(await screen.findByText('Modul Inisiasi 1')).toBeInTheDocument();
    expect(screen.getByText(/Sudah Dibaca/i)).toBeInTheDocument();
    expect(screen.getByText('Forum Diskusi Sesi 1')).toBeInTheDocument();

    // Navigate to Nilai & Progres tab inside StudentClassLayout
    fireEvent.click(screen.getAllByRole('link', { name: /Nilai & Progres/i })[0]);
    expect(
      await screen.findByText(/Progress Penyelesaian Aktivitas Tuton/i)
    ).toBeInTheDocument();
    expect(screen.getByText('33%')).toBeInTheDocument();
    expect(screen.getByText(/Progres Nilai Sementara \(Berjalan\)/i)).toBeInTheDocument();
  });

  it('10) DashboardPage renders DosenBerandaView with live /academic/dosen/overview queues', async () => {
    setAuthTokens('jwt-dsn-access', 'jwt-dsn-refresh', true);
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/auth/me')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            id: '33333333-3333-4333-8333-333333333333',
            email: 'dosen@stiepi.ac.id',
            namaLengkap: 'Dr. Rina Dosen',
            noHp: null,
            avatarUrl: null,
            primaryRole: 'dosen',
            isActive: true,
            dosenProfile: { id: 'dsn-1', nidn: '009988' },
          },
        });
      }
      if (url.endsWith('/academic/dosen/overview')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            draft_krs_advisees_count: 4,
            submitted_tugas_count: 7,
            pending_dispensasi_count: 2,
            sesi_without_bap_count: 3,
            active_classes: [
              {
                id: 'kls-99',
                nama_kelas: 'A',
                kode_mk: 'AKT201',
                nama_mk: 'Akuntansi Biaya',
                sks: 3,
                tahun_akademik: '2026/2027 Ganjil',
                hari: 'Selasa',
                jam: '08:00 - 10:30',
                lokasi: 'R.102',
                metode: 'Tuweb / Tuton',
                enrolled_count: 28,
                total_sesi: 9,
                bap_filled_count: 5,
                mandatory_sesi_count: 8,
              },
            ],
            pending_submissions: [],
            pending_dispensations: [],
          },
        });
      }
      return jsonResponse({ success: true, message: 'OK', data: [] });
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route path="/dashboard" element={<DashboardPage />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    expect(await screen.findByText('4 Draft')).toBeInTheDocument();
    expect(screen.getByText('7 Berkas')).toBeInTheDocument();
    expect(screen.getByText('2 Ajuan')).toBeInTheDocument();
    expect(screen.getByText('3 Sesi')).toBeInTheDocument();
    expect(screen.getByText('Akuntansi Biaya')).toBeInTheDocument();
  });

  it('11) LecturerMaterialsSection triggers Tuton Template init and StudentDiskusiSection selects ?discussionId & switches rooms', async () => {
    setAuthTokens('jwt-test-access', 'jwt-test-refresh', true);
    const kelasId = '550e8400-e29b-41d4-a716-446655440000';
    let initTemplateCalled = false;

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.endsWith(`/learning/kelas/${kelasId}/init-tuton-template`) && init?.method === 'POST') {
        initTemplateCalled = true;
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            created_sessions_count: 9,
            existing_sessions_count: 0,
            created_discussions_count: 5,
          },
        });
      }
      if (url.endsWith('/academic/kelas')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: [
            {
              id: kelasId,
              namaKelas: 'A',
              kuota: 30,
              bobotPresensi: 20,
              bobotTugas: 30,
              bobotUts: 25,
              bobotUas: 25,
              mataKuliah: { id: 'mk-1', kodeMk: 'MNJ101', namaMk: 'Manajemen', sks: 3 },
              tahunAkademik: { id: 'ta-1', kode: '20261', nama: '2026/2027 Ganjil' },
              dosen: { id: 'd-1', nidn: '001122', user: { namaLengkap: 'Dr. Andi' } },
            },
          ],
        });
      }
      if (url.endsWith(`/learning/kelas/${kelasId}/sesi`)) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: [
            {
              id: 'sesi-0',
              pertemuanKe: 0,
              judul: 'Pendahuluan: RAT & Kontrak',
              deskripsi: null,
              deliveryMode: 'ONLINE_ASYNC',
              unlockAt: null,
              lockAt: null,
              bahanAjars: [],
              tugasList: [],
              discussions: [],
              exams: [],
            },
          ],
        });
      }
      if (url.endsWith(`/learning/kelas/${kelasId}/presensi/me`)) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            kelas_id: kelasId,
            total_sesi: 8,
            hadir_count: 1,
            izin_sakit_count: 0,
            attendance_percent: 12.5,
            records: [],
          },
        });
      }
      if (url.endsWith('/academic/krs/me')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: [
            {
              id: 'enr-1',
              status: 'approved',
              enrolledAt: '2026-09-01T00:00:00.000Z',
              tutonActivatedAt: '2026-09-02T00:00:00.000Z',
              kelas: {
                id: kelasId,
                namaKelas: 'A',
                kuota: 30,
                bobotPresensi: 20,
                bobotTugas: 30,
                bobotUts: 25,
                bobotUas: 25,
                mataKuliah: { id: 'mk-1', kodeMk: 'MNJ101', namaMk: 'Manajemen', sks: 3 },
                tahunAkademik: { id: 'ta-1', kode: '20261', nama: '2026/2027 Ganjil' },
                dosen: { id: 'd-1', nidn: '001122', user: { namaLengkap: 'Dr. Andi' } },
              },
            },
          ],
        });
      }
      if (url.endsWith(`/communication/kelas/${kelasId}/discussions`)) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: [
            { id: 'disc-1', nama: 'Forum Utama Kelas', tipe: 'grup_kelas' },
            { id: 'disc-4', nama: 'Forum Diskusi Sesi 4', tipe: 'forum_sesi' },
          ],
        });
      }
      if (url.includes('/communication/discussions/disc-4/messages')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: [
            {
              id: 'msg-4',
              message: 'Pesan Khusus Sesi 4',
              attachmentUrl: null,
              createdAt: '2026-10-04T08:00:00.000Z',
              sender: { id: 'u1', namaLengkap: 'Dosen Pengampu', primaryRole: 'dosen' },
            },
          ],
        });
      }
      if (url.includes('/communication/discussions/disc-1/messages')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: [
            {
              id: 'msg-1',
              message: 'Pesan Forum Utama',
              attachmentUrl: null,
              createdAt: '2026-10-01T08:00:00.000Z',
              sender: { id: 'u1', namaLengkap: 'Dosen Pengampu', primaryRole: 'dosen' },
            },
          ],
        });
      }
      return jsonResponse({ success: true, message: 'OK', data: [] });
    });

    render(
      <MemoryRouter initialEntries={[`/dashboard/dosen/kelas/${kelasId}/materi`]}>
        <Routes>
          <Route path="/dashboard/dosen/kelas/:kelasId" element={<LecturerClassLayout />}>
            <Route path="materi" element={<LecturerMaterialsSection />} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    const initBtn = await screen.findByRole('button', {
      name: /Inisialisasi Template Tuton \(0–8\)/i,
    });
    fireEvent.click(screen.getByRole('button', { name: /Unggah Bahan Ajar/i }));
    expect(screen.getByLabelText('Pilih Sesi Perkuliahan')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tutup dialog' }));
    fireEvent.click(initBtn);
    await waitFor(() => expect(initTemplateCalled).toBe(true));
    expect(await screen.findByText(/9 sesi & 5 forum diskusi dibuat/i)).toBeInTheDocument();
    cleanup();

    render(
      <MemoryRouter initialEntries={[`/dashboard/kelas/${kelasId}/diskusi?discussionId=disc-4`]}>
        <Routes>
          <Route path="/dashboard/kelas/:kelasId" element={<StudentClassLayout />}>
            <Route path="diskusi" element={<StudentDiskusiSection />} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText('Pesan Khusus Sesi 4')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Forum Utama Kelas/i }));
    expect(await screen.findByText('Pesan Forum Utama')).toBeInTheDocument();
  });

  it('12) LecturerDispensasiSection enforces extended_deadline_at when approving tugas dispensations', async () => {
    setAuthTokens('jwt-dosen-disp');
    const kelasId = '66666666-6666-4666-8666-666666666666';
    const dispId = '77777777-7777-4777-8777-777777777777';
    const reviewBodies: Array<Record<string, unknown>> = [];

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.endsWith(`/academic/kelas/${kelasId}`)) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            id: kelasId,
            namaKelas: 'A',
            kuota: 30,
            bobotPresensi: 20,
            bobotTugas: 30,
            bobotUts: 25,
            bobotUas: 25,
            mataKuliah: { id: 'mk-1', kodeMk: 'MNJ201', namaMk: 'Manajemen Risiko', sks: 3 },
            tahunAkademik: { id: 'ta-1', kode: '20261', nama: '2026/2027 Ganjil' },
            dosen: { id: 'd-1', nidn: '001122', user: { namaLengkap: 'Dr. Andi' } },
          },
        });
      }
      if (url.endsWith(`/dispensations/kelas/${kelasId}`)) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: [
            {
              id: dispId,
              targetType: 'tugas',
              targetId: 't-1',
              jenis: 'sakit',
              alasan: 'Sakit rawat jalan',
              buktiUrl: '/uploads/bukti.pdf',
              status: 'pending',
              target_judul: 'Tugas Analisis Kasus 1',
              target_deadline_at: '2026-12-01T23:59:00.000Z',
              mahasiswa: { nim: '202601001', user: { namaLengkap: 'Budi Mahasiswa' } },
            },
          ],
        });
      }
      if (url.endsWith(`/dispensations/${dispId}/review`) && init?.method === 'PATCH') {
        reviewBodies.push(JSON.parse(String(init.body)) as Record<string, unknown>);
        return jsonResponse({ success: true, message: 'OK', data: { status: 'approved' } });
      }
      return jsonResponse({ success: true, message: 'OK', data: [] });
    });

    render(
      <MemoryRouter initialEntries={[`/dashboard/dosen/kelas/${kelasId}/dispensasi`]}>
        <Routes>
          <Route path="/dashboard/dosen/kelas/:kelasId" element={<LecturerClassLayout />}>
            <Route path="dispensasi" element={<LecturerDispensasiSection />} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText(/Tugas Analisis Kasus 1/i)).toBeInTheDocument();

    // Clicking approve without filling extended deadline stops locally with Zod validation error
    fireEvent.click(screen.getByRole('button', { name: /Setujui/i }));
    expect(
      await screen.findByText(/Perpanjangan tenggat \(extended_deadline_at\) wajib diisi/i)
    ).toBeInTheDocument();
    expect(reviewBodies).toHaveLength(0);

    // Fill datetime-local and submit
    const deadlineInput = screen.getByLabelText(/Perpanjangan tenggat Tugas Analisis Kasus 1/i);
    fireEvent.change(deadlineInput, { target: { value: '2026-12-15T23:59' } });
    fireEvent.click(screen.getByRole('button', { name: /Setujui/i }));

    await waitFor(() => expect(reviewBodies).toHaveLength(1));
    expect(reviewBodies[0]).toMatchObject({ status: 'approved', target_type: 'tugas' });
    expect(typeof reviewBodies[0].extended_deadline_at).toBe('string');
  });

  it('13) StudentOnlineClassSection renders external fallback link and StudentLkamPage renders Yudisium Readiness panel', async () => {
    setAuthTokens('jwt-mhs-t3');
    const kelasId = '88888888-8888-4888-8888-888888888888';
    const liveId = '99999999-9999-4999-8999-999999999999';

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.endsWith(`/live-sessions/${liveId}/join`) && init?.method === 'POST') {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            mode: 'external',
            livekit_url: null,
            room_name: 'kelas-t3',
            token: null,
            external_join_url: 'https://meet.google.com/stiepi-live-fallback',
            is_host: false,
          },
        });
      }
      if (url.endsWith('/grading/lkam/me')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            mahasiswa: {
              nim: '202601001',
              nama_lengkap: 'Budi Mahasiswa',
              prodi: { kodeProdi: 'MNJ', namaProdi: 'Manajemen', jenjang: 'S1' },
              angkatan: 2026,
              status_akademik: 'aktif',
            },
            summary: {
              ipk: 3.75,
              total_sks_diambil: 144,
              total_sks_lulus: 144,
              total_mutu: 540,
              total_mk_diambil: 1,
            },
            transkrip: [
              {
                kode_mk: 'MNJ401',
                nama_mk: 'Skripsi Terpadu',
                sks: 144,
                tahun_akademik: '2026/2027 Ganjil',
                skor_total: 90,
                nilai_huruf: 'A',
                bobot_mutu: 4.0,
                is_lulus: true,
              },
            ],
          },
        });
      }
      if (url.endsWith('/grading/graduation-readiness/me')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            eligible_for_graduation: true,
            criteria: {
              sks: { met: true, current: 144, required: 144 },
              ipk: { met: true, current: 3.75, required: 2.0 },
              no_failing_grades: { met: true, unresolved_courses: [] },
              four_assets_certificates: {
                met: true,
                current: 2,
                required: 2,
                certificates: [],
              },
              tuition_clear: { met: true, pending_count: 0 },
            },
            blocking_reasons: [],
          },
        });
      }
      return jsonResponse({ success: true, message: 'OK', data: [] });
    });

    const handleJoinLive = vi.fn(async (sid: string) => {
      const res = await fetch(`/api/v1/live-sessions/${sid}/join`, { method: 'POST' });
      const body = (await res.json()) as {
        data: {
          mode: 'external';
          external_join_url: string;
          token: null;
        };
      };
      return body.data;
    });

    render(
      <MemoryRouter initialEntries={[`/dashboard/kelas/${kelasId}/online`]}>
        <Routes>
          <Route
            element={
              <Outlet
                context={{
                  kelasId,
                  kelasInfo: {
                    id: kelasId,
                    namaKelas: 'A',
                    kuota: 30,
                    bobotPresensi: 20,
                    bobotTugas: 30,
                    bobotUts: 25,
                    bobotUas: 25,
                    mataKuliah: { id: 'mk-1', kodeMk: 'MNJ101', namaMk: 'Manajemen Keuangan', sks: 3 },
                    tahunAkademik: { id: 'ta-1', kode: '20261', nama: '2026/2027 Ganjil' },
                    dosen: { id: 'd-1', nidn: '001122', user: { namaLengkap: 'Dr. Andi' } },
                  },
                  sesiList: [],
                  presensi: null,
                  tugasList: [],
                  liveSessions: [
                    {
                      id: liveId,
                      kelasId,
                      judul: 'Webinar Pasar Modal',
                      roomName: 'kelas-t3',
                      externalJoinUrl: 'https://meet.google.com/stiepi-live-fallback',
                      status: 'live',
                      startedAt: '2026-12-10T09:00:00.000Z',
                      endedAt: null,
                    },
                  ],
                  handleJoinLive,
                  refreshClassData: vi.fn().mockResolvedValue(undefined),
                  setPresensi: vi.fn(),
                  setError: vi.fn(),
                  setNotice: vi.fn(),
                }}
              />
            }
          >
            <Route path="/dashboard/kelas/:kelasId/online" element={<StudentOnlineClassSection />} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Webinar Pasar Modal')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Gabung & Catat Hadir/i }));
    await waitFor(() => expect(handleJoinLive).toHaveBeenCalledWith(liveId));
    expect(await screen.findByRole('link', { name: /Buka Meeting Eksternal/i })).toHaveAttribute(
      'href',
      'https://meet.google.com/stiepi-live-fallback'
    );
    cleanup();

    render(
      <MemoryRouter>
        <StudentLkamPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Status Kesiapan Yudisium')).toBeInTheDocument();
    expect(await screen.findByText('Memenuhi Syarat Yudisium')).toBeInTheDocument();
    expect(screen.getByText('144 / 144 SKS')).toBeInTheDocument();
    expect(screen.getByText('2 / 2 sertifikat')).toBeInTheDocument();
  });

  it('14) LecturerExamTab lists BankSoal and shows soft-archive notice when deleting used soal', async () => {
    setAuthTokens('jwt-dosen-exam');
    const kelasId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    const mkId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
    const soalId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
    const onNotice = vi.fn();
    const onError = vi.fn();
    let activeSoals = [
      {
        id: soalId,
        mataKuliahId: mkId,
        tipe: 'pg',
        pertanyaan: 'Apa definisi Return on Assets (ROA)?',
        kunciJawaban: 'A',
        bobotPoin: 10,
      },
    ];

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes(`/exams/bank-soal?mata_kuliah_id=${mkId}`)) {
        return jsonResponse({ success: true, message: 'OK', data: activeSoals });
      }
      if (url.endsWith(`/exams/bank-soal/${soalId}`) && init?.method === 'DELETE') {
        activeSoals = [];
        return jsonResponse({
          success: true,
          message: 'OK',
          data: { deleted: false, archived: true },
        });
      }
      return jsonResponse({ success: true, message: 'OK', data: [] });
    });

    render(
      <LecturerExamTab
        kelasId={kelasId}
        mataKuliahId={mkId}
        onError={onError}
        onNotice={onNotice}
      />
    );

    fireEvent.click(await screen.findByRole('button', { name: /2\. Bank Soal MK/i }));
    expect(await screen.findByText(/Apa definisi Return on Assets \(ROA\)\?/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Hapus soal 1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yakin?' }));

    await waitFor(() =>
      expect(onNotice).toHaveBeenCalledWith(expect.stringMatching(/diarsipkan \(soft-archive\)/i))
    );
    expect(onError).not.toHaveBeenCalledWith(expect.any(String));
  });

  it('15) PmbPage opens PaymentModal with Midtrans Snap redirectUrl after registration', async () => {
    const periodId = '11111111-1111-4111-8111-111111111111';
    const prodiId = '22222222-2222-4222-8222-222222222222';
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.endsWith('/pmb/periods')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: [
            {
              id: periodId,
              namaGelombang: 'Gelombang 1 T4',
              jalur: 'reguler',
              biayaPendaftaran: 250000,
              requiresCbt: true,
              openAt: '2026-01-01T00:00:00.000Z',
              closeAt: '2026-12-31T23:59:59.000Z',
            },
          ],
        });
      }
      if (url.endsWith('/pmb/prodi')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: [{ id: prodiId, kodeProdi: 'MNJ', namaProdi: 'Manajemen', jenjang: 'S1' }],
        });
      }
      if (url.endsWith('/pmb/register') && init?.method === 'POST') {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            applicant: { id: 'app-1', noPendaftaran: 'PMB-2026-ABC123', status: 'pending_payment' },
            transaction: {
              id: 'tx-pmb-1',
              orderId: 'PMB-TX-999',
              amount: 250000,
              status: 'pending',
              midtransPayloadJson: {
                snap_token: 'tok-pmb-1',
                redirect_url: 'https://app.sandbox.midtrans.com/snap/v2/vtweb/tok-pmb-1',
              },
            },
          },
        });
      }
      return jsonResponse({ success: true, message: 'OK', data: [] });
    });

    render(
      <MemoryRouter>
        <PmbPage />
      </MemoryRouter>
    );

    expect(await screen.findByText(/Gelombang 1 T4/i)).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText(/Contoh: Aulia Rahman/i), {
      target: { value: 'Rina Pendaftar' },
    });
    fireEvent.change(screen.getByPlaceholderText(/nama@email\.com/i), {
      target: { value: 'rina@example.com' },
    });
    fireEvent.change(screen.getByPlaceholderText(/0812xxxxxxxx/i), {
      target: { value: '081299998888' },
    });
    fireEvent.change(screen.getByPlaceholderText(/1371xxxxxxxxxxxx/i), {
      target: { value: '1371010101010001' },
    });
    fireEvent.change(screen.getByPlaceholderText(/SMAN 1 Padang/i), {
      target: { value: 'SMAN 2 Padang' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Kirim Pendaftaran PMB/i }));

    expect(await screen.findByText('PMB-2026-ABC123')).toBeInTheDocument();
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Bayar via Midtrans Snap/i })).toHaveAttribute(
      'href',
      'https://app.sandbox.midtrans.com/snap/v2/vtweb/tok-pmb-1'
    );
  });

  it('16) DashboardPage shows CBT launch button for PMB and TabBerkasTerunggah renders reviewer note', async () => {
    setAuthTokens('jwt-umum-t4');
    const cbtExamId = '33333333-3333-4333-8333-333333333333';

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/auth/me')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            id: 'u-umum-t4',
            email: 'calon@stiepi.ac.id',
            namaLengkap: 'Calon T4',
            noHp: '081234',
            avatarUrl: null,
            primaryRole: 'peserta_umum',
            isActive: true,
          },
        });
      }
      if (url.endsWith('/pmb/applicants/me')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: [
            {
              id: 'app-t4',
              noPendaftaran: 'PMB-2026-CBT1',
              status: 'selection_test',
              createdAt: '2026-12-01T00:00:00.000Z',
              period: {
                id: 'per-1',
                namaGelombang: 'Gelombang CBT 1',
                jalur: 'reguler',
                requiresCbt: true,
                exams: [
                  {
                    id: cbtExamId,
                    judul: 'CBT TPA & Keuangan',
                    jenis: 'pmb_seleksi',
                    windowStart: new Date(Date.now() - 3600_000).toISOString(),
                    windowEnd: new Date(Date.now() + 86400_000).toISOString(),
                    durasiMenit: 60,
                  },
                ],
              },
              prodiPilihan1: { kodeProdi: 'MNJ', namaProdi: 'Manajemen', jenjang: 'S1' },
            },
          ],
        });
      }
      return jsonResponse({ success: true, message: 'OK', data: [] });
    });

    render(
      <AuthProvider>
        <MemoryRouter>
          <DashboardPage />
        </MemoryRouter>
      </AuthProvider>
    );

    const cbtLink = await screen.findByRole('link', { name: /Mulai Tes Seleksi CBT/i });
    expect(cbtLink).toHaveAttribute('href', `/ujian/${cbtExamId}`);
    cleanup();

    render(
      <TabBerkasTerunggah
        onRefresh={vi.fn().mockResolvedValue(undefined)}
        detail={{
          id: 'mhs-1',
          nim: '202601001',
          angkatan: 2026,
          statusAkademik: 'aktif',
          layananStudi: 'Reguler',
          unitKampus: 'Padang',
          pokjar: null,
          masaRegistrasiAwal: '20261',
          user: {
            id: 'u1',
            email: 'm@stiepi.ac.id',
            namaLengkap: 'Budi',
            noHp: null,
            avatarUrl: null,
            primaryRole: 'mahasiswa',
            isActive: true,
          },
          prodi: {
            id: 'p1',
            kodeProdi: 'MNJ',
            namaProdi: 'Manajemen',
            jenjang: 'S1',
            fakultas: 'FEB',
          },
          dosenPa: null,
          biodata: null,
          documents: [
            {
              id: 'doc-1',
              mahasiswaId: 'mhs-1',
              jenisDokumen: 'IJAZAH',
              fileUrl: '/uploads/pmb/ijazah.pdf',
              status: 'revision_needed',
              catatan: 'Legalisir cap basah terpotong',
              verifiedAt: '2026-12-09T00:00:00.000Z',
              updatedAt: '2026-12-09T00:00:00.000Z',
            },
          ],
        }}
      />
    );

    expect(screen.getByText('Perlu Revisi')).toBeInTheDocument();
    expect(screen.getByText(/Catatan Verifikator: Legalisir cap basah terpotong/i)).toBeInTheDocument();
  });

  it('17) AdminDocsAndCalendarTab verifies student docs and manages calendar events; AdminPmbCbtSection creates PMB period', async () => {
    setAuthTokens('jwt-admin-t4');
    const taId = '44444444-4444-4444-8444-444444444444';
    const docId = '55555555-5555-4555-8555-555555555555';
    const evId = '66666666-6666-4666-8666-666666666666';
    const periodId = '77777777-7777-4777-8777-777777777777';
    const onError = vi.fn();
    const onNotice = vi.fn();
    let verifyCalled = false;
    let createCalCalled = false;
    let createPeriodCalled = false;

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes('/student/profile/documents/manage')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: [
            {
              id: docId,
              mahasiswaId: 'mhs-1',
              jenisDokumen: 'KTP',
              fileUrl: '/uploads/pmb/ktp.pdf',
              status: 'pending',
              catatan: null,
              verifiedAt: null,
              updatedAt: '2026-12-10T00:00:00.000Z',
              mahasiswa: {
                id: 'mhs-1',
                nim: '202601001',
                user: { namaLengkap: 'Budi', email: 'budi@stiepi.ac.id' },
                prodi: { kodeProdi: 'MNJ', namaProdi: 'Manajemen', jenjang: 'S1' },
              },
            },
          ],
        });
      }
      if (url.endsWith(`/student/profile/documents/${docId}/review`) && init?.method === 'PATCH') {
        verifyCalled = true;
        return jsonResponse({ success: true, message: 'OK', data: { id: docId, status: 'verified' } });
      }
      if (url.includes('/academic/calendar-events') && (!init?.method || init.method === 'GET')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            periods: [],
            selected_period_id: taId,
            events: [
              {
                id: evId,
                tahunAkademikId: taId,
                judul: 'Batas Akhir KRS',
                kategori: 'REGISTRASI',
                tanggalMulai: '2026-09-01',
                tanggalSelesai: '2026-09-07',
                deskripsi: null,
              },
            ],
          },
        });
      }
      if (url.endsWith('/academic/calendar-events') && init?.method === 'POST') {
        createCalCalled = true;
        return jsonResponse({ success: true, message: 'OK', data: { id: 'ev-new' } }, 201);
      }
      if (url.endsWith('/pmb/periods/manage')) {
        return jsonResponse({ success: true, message: 'OK', data: [] });
      }
      if (url.endsWith('/pmb/periods') && init?.method === 'POST') {
        createPeriodCalled = true;
        return jsonResponse(
          { success: true, message: 'OK', data: { id: periodId, namaGelombang: 'Gelombang Baru T4' } },
          201
        );
      }
      return jsonResponse({ success: true, message: 'OK', data: [] });
    });

    const tahuns = [
      {
        id: taId,
        kode: '20261',
        nama: '2026/2027 Ganjil',
        isActive: true,
        krsStartAt: '2026-08-20T00:00:00.000Z',
        krsEndAt: '2026-09-05T00:00:00.000Z',
      },
    ];

    render(<AdminDocsAndCalendarTab tahuns={tahuns} onError={onError} onNotice={onNotice} />);

    expect(await screen.findByText(/Budi \(202601001\)/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Verifikasi/i }));
    await waitFor(() => expect(verifyCalled).toBe(true));

    fireEvent.change(screen.getByPlaceholderText(/Judul agenda/i), {
      target: { value: 'Yudisium Periode 1' },
    });
    const dateInputs = document.querySelectorAll('input[type="date"]');
    fireEvent.change(dateInputs[0], { target: { value: '2026-12-20' } });
    fireEvent.change(dateInputs[1], { target: { value: '2026-12-21' } });
    fireEvent.click(screen.getByRole('button', { name: /Simpan Agenda Kalender/i }));
    await waitFor(() => expect(createCalCalled).toBe(true));
    cleanup();

    render(<AdminPmbCbtSection tahuns={tahuns} onError={onError} onNotice={onNotice} />);
    fireEvent.change(screen.getByPlaceholderText(/Nama Gelombang/i), {
      target: { value: 'Gelombang Baru T4' },
    });
    const dtInputs = document.querySelectorAll('input[type="datetime-local"]');
    fireEvent.change(dtInputs[0], { target: { value: '2026-06-01T08:00' } });
    fireEvent.change(dtInputs[1], { target: { value: '2026-08-01T17:00' } });
    fireEvent.click(screen.getByRole('button', { name: /Buat Gelombang PMB/i }));
    await waitFor(() => expect(createPeriodCalled).toBe(true));
  });

  it('25) Phase 1 Multi-Shell renders ElearningDashboardPage & ExamWorkspaceLayout free of PortalLayout sidebar', async () => {
    setAuthTokens('jwt-mhs-p1', 'jwt-mhs-p1-refresh', true);
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/auth/me')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            id: 'u-mhs-p1',
            email: 'mhs1@stiepi.ac.id',
            nama_lengkap: 'Aditiya Wijaya',
            primary_role: 'mahasiswa',
            mahasiswaProfile: { nim: '059300695', prodi: { namaProdi: 'Manajemen' } },
          },
        });
      }
      if (url.includes('/academic/krs/me')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: [
            {
              id: 'enr-p1',
              status: 'approved',
              enrolledAt: '2026-09-01T00:00:00.000Z',
              tutonActivatedAt: '2026-09-02T00:00:00.000Z',
              kelas: {
                id: 'kelas-p1',
                namaKelas: '627',
                kuota: 40,
                bobotPresensi: 15,
                bobotTugas: 25,
                bobotUts: 30,
                bobotUas: 30,
                metodePembelajaran: 'Tuweb / Tuton',
                mataKuliah: { id: 'mk-1', kodeMk: 'EMBS4103', namaMk: 'Organisasi', sks: 3 },
                tahunAkademik: { id: 'ta-1', kode: '20261', nama: '2026/2027 Ganjil' },
                dosen: { id: 'dsn-1', nidn: '001122', user: { namaLengkap: 'Dr. Romi' } },
              },
            },
          ],
        });
      }
      if (url.includes('/academic/student/overview')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            min_attendance_percent: 75,
            upcoming_tasks: [],
            upcoming_sessions: [
              {
                id: 'sesi-1',
                kelas_id: 'kelas-p1',
                kode_mk: 'EMBS4103',
                nama_mk: 'Organisasi',
                pertemuan_ke: 1,
                judul: 'Sesi 1',
                delivery_mode: 'ONLINE_ASYNC',
                unlock_at: null,
                lock_at: null,
                attended: true,
              },
            ],
            exams: [],
          },
        });
      }
      return jsonResponse({ success: true, message: 'OK', data: [] });
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/elearning']}>
          <Routes>
            <Route path="/elearning" element={<ElearningLayout />}>
              <Route index element={<ElearningDashboardPage />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    expect(await screen.findByText(/Ikhtisar Kelas \(1\)/i)).toBeInTheDocument();
    expect(screen.getByText('Organisasi')).toBeInTheDocument();
    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(screen.queryByText(/Registrasi & Billing/i)).not.toBeInTheDocument();
    cleanup();

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route path="/dashboard" element={<PortalLayout />}>
              <Route index element={<div>Konten Portal Akademik</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );
    expect(await screen.findByText('Registrasi & Billing')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Buka E-Learning/i })).toHaveAttribute(
      'href',
      '/elearning'
    );
    cleanup();

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/ujian/exam-1']}>
          <Routes>
            <Route path="/ujian/:examId" element={<ExamWorkspaceLayout />}>
              <Route index element={<div>Konten Ujian Fokus</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    expect(await screen.findByText(/STIEPI Exam Runner/i)).toBeInTheDocument();
    expect(screen.getByText('Konten Ujian Fokus')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Keluar Ruang Ujian/i })).toHaveAttribute(
      'href',
      '/elearning'
    );
  });

  it('26) Phase 2 StudentKrsPage renders SKS breakdown, Wilayah->Skema gate, exam slot clash & generates billing', async () => {
    setAuthTokens('jwt-mhs-p2', 'jwt-mhs-p2-refresh', true);
    let savedWilayah: string | null = null;
    let savedSkema: string | null = null;
    let generateBillingCalled = false;

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes('/academic/kelas')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: [
            {
              id: 'kelas-a',
              namaKelas: 'A',
              kuota: 40,
              bobotPresensi: 15,
              bobotTugas: 25,
              bobotUts: 30,
              bobotUas: 30,
              mataKuliah: {
                id: 'mk-a',
                kodeMk: 'EKMA4111',
                namaMk: 'Pengantar Bisnis',
                sks: 3,
                kodeWaktuUjian: '1.1',
              },
              tahunAkademik: { id: 'ta-1', kode: '20261', nama: '2026/2027 Ganjil' },
              dosen: { id: 'dsn-1', nidn: '001122', user: { namaLengkap: 'Dr. Romi' } },
            },
            {
              id: 'kelas-clash',
              namaKelas: 'B',
              kuota: 40,
              bobotPresensi: 15,
              bobotTugas: 25,
              bobotUts: 30,
              bobotUas: 30,
              mataKuliah: {
                id: 'mk-b',
                kodeMk: 'EKMA4116',
                namaMk: 'Manajemen Keuangan',
                sks: 3,
                kodeWaktuUjian: '1.1',
              },
              tahunAkademik: { id: 'ta-1', kode: '20261', nama: '2026/2027 Ganjil' },
              dosen: { id: 'dsn-1', nidn: '001122', user: { namaLengkap: 'Dr. Romi' } },
            },
          ],
        });
      }
      if (url.includes('/academic/krs/me')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: [
            {
              id: 'enr-a',
              status: 'draft',
              jenisPengambilan: 'PAKET',
              ikutTuton: true,
              enrolledAt: '2026-09-01T00:00:00.000Z',
              kelas: {
                id: 'kelas-a',
                namaKelas: 'A',
                kuota: 40,
                bobotPresensi: 15,
                bobotTugas: 25,
                bobotUts: 30,
                bobotUas: 30,
                mataKuliah: {
                  id: 'mk-a',
                  kodeMk: 'EKMA4111',
                  namaMk: 'Pengantar Bisnis',
                  sks: 3,
                  kodeWaktuUjian: '1.1',
                },
                tahunAkademik: { id: 'ta-1', kode: '20261', nama: '2026/2027 Ganjil' },
                dosen: { id: 'dsn-1', nidn: '001122', user: { namaLengkap: 'Dr. Romi' } },
              },
            },
          ],
        });
      }
      if (url.includes('/academic/krs/workspace')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            tahun_akademik: { id: 'ta-1', kode: '20261', nama: '2026/2027 Ganjil' },
            preferences: {
              skema_layanan: 'SIPAS_NON_TTM',
              wilayah_ujian: savedWilayah,
              skema_ujian: savedSkema,
              sks_maksimal: 24,
              layanan_studi: 'SIPAS',
              prodi: { kodeProdi: 'MNJ', namaProdi: 'Manajemen', jenjang: 'S1' },
            },
            sks_breakdown: {
              maks_sks: 24,
              sks_paket: 3,
              sks_reguler: 0,
              sks_ulang: 0,
              total_diambil: 3,
              sisa_sks: 21,
            },
            estimated_fee: 1_300_000,
            registration_billings: [],
          },
        });
      }
      if (url.includes('/academic/krs/preferences') && init?.method === 'PATCH') {
        const body = JSON.parse(String(init.body));
        savedWilayah = body.wilayah_ujian;
        savedSkema = body.skema_ujian;
        return jsonResponse({ success: true, message: 'OK', data: { id: 'mhs-1' } });
      }
      if (url.includes('/academic/krs/billing') && init?.method === 'POST') {
        generateBillingCalled = true;
        return jsonResponse(
          {
            success: true,
            message: 'OK',
            data: {
              idempotent: false,
              enrollment_count: 1,
              transaction: {
                id: 'tx-reg-1',
                orderId: 'REG-20261-ABC',
                itemType: 'TUITION',
                itemId: 'ta-1',
                billingTitle: 'Registrasi KRS 2026/2027 Ganjil',
                amount: '1300000',
                status: 'pending',
                createdAt: '2026-09-01T00:00:00.000Z',
              },
            },
          },
          201
        );
      }
      if (url.includes('/billing/student/summary')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: { active_bill_total: 0, paid_bill_total: 0, transactions: [] },
        });
      }
      return jsonResponse({ success: true, message: 'OK', data: [] });
    });

    render(
      <MemoryRouter>
        <StudentKrsPage />
      </MemoryRouter>
    );

    expect(await screen.findByText(/Informasi SKS & Layanan/i)).toBeInTheDocument();
    expect(screen.getByText(/Rp 1\.300\.000/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Bentrok Ujian/i })).toBeDisabled();

    const skemaSelect = screen.getByLabelText('Skema Ujian') as HTMLSelectElement;
    expect(skemaSelect).toBeDisabled();

    fireEvent.change(screen.getByLabelText('Wilayah Ujian'), {
      target: { value: '13 - UPBJJ Padang (Sumatera Barat)' },
    });
    expect(skemaSelect).not.toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: /Simpan Preferensi KRS/i }));
    await waitFor(() =>
      expect(screen.getByText(/Preferensi Wilayah Ujian & Skema Ujian berhasil disimpan/i)).toBeInTheDocument()
    );

    fireEvent.click(screen.getByRole('button', { name: /Terbitkan Billing Registrasi/i }));
    await waitFor(() => expect(generateBillingCalled).toBe(true));
  });

  it('27) Phase 2 StudentTutonConsentPage updates Bersedia/Tidak Tuton consent batch', async () => {
    setAuthTokens('jwt-mhs-p2', 'jwt-mhs-p2-refresh', true);
    let sentConsentPayload: Array<{ enrollment_id: string; ikut_tuton: boolean }> = [];

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes('/auth/me')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            id: 'u-mhs-p2',
            email: 'mhs1@stiepi.ac.id',
            nama_lengkap: 'Aditiya Wijaya',
            primary_role: 'mahasiswa',
            mahasiswaProfile: { nim: '059300695' },
          },
        });
      }
      if (url.includes('/academic/krs/tuton-consent') && (!init?.method || init.method === 'GET')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            sks_maksimal: 24,
            total_sks_diambil: 3,
            sisa_sks: 21,
            skema_layanan: 'SIPAS_NON_TTM',
            items: [
              {
                enrollment_id: 'enr-1',
                kelas_id: 'k-1',
                nomor_billing: 'REG-20261-001',
                billing_status: 'settlement',
                tanggal_registrasi: '2026-09-01T00:00:00.000Z',
                kode_mk: 'EKMA4111',
                nama_mk: 'Pengantar Bisnis',
                sks: 3,
                tahun_akademik: '2026/2027 Ganjil',
                status_mata_kuliah: 'approved',
                jenis_pengambilan: 'PAKET',
                ikut_tuton: true,
                tuton_activated_at: '2026-09-01T00:00:00.000Z',
              },
            ],
          },
        });
      }
      if (url.includes('/academic/krs/tuton-consent') && init?.method === 'PUT') {
        const body = JSON.parse(String(init.body));
        sentConsentPayload = body.items;
        return jsonResponse({ success: true, message: 'OK', data: { updated_count: 1 } });
      }
      return jsonResponse({ success: true, message: 'OK', data: [] });
    });

    render(
      <AuthProvider>
        <MemoryRouter>
          <StudentTutonConsentPage />
        </MemoryRouter>
      </AuthProvider>
    );

    expect(await screen.findByText('Pengantar Bisnis')).toBeInTheDocument();
    expect(screen.getByText('REG-20261-001')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Tidak' }));
    fireEvent.click(screen.getByRole('button', { name: /Simpan Kesediaan Tuton/i }));

    await waitFor(() =>
      expect(sentConsentPayload).toEqual([{ enrollment_id: 'enr-1', ikut_tuton: false }])
    );
  });

  it('28) Phase 3 Modular Sesi 0-8 renders Tata Tertib consent, locked SessionGateBanner, and Sesi 7 Tutor Feedback', async () => {
    setAuthTokens('jwt-mhs-p3', 'jwt-mhs-p3-refresh', true);
    let tataTertibAccepted = false;
    let feedbackSubmitted = false;

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes('/academic/krs/me')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: [
            {
              id: 'enr-p3',
              status: 'approved',
              enrolledAt: '2026-09-01T00:00:00.000Z',
              tutonActivatedAt: '2026-09-01T00:00:00.000Z',
              tataTertibAcceptedAt: tataTertibAccepted ? '2026-09-02T00:00:00.000Z' : null,
              kelas: {
                id: 'kelas-p3',
                namaKelas: '627',
                kuota: 40,
                bobotPresensi: 20,
                bobotTugas: 50,
                bobotUts: 0,
                bobotUas: 70,
                gradingMode: 'UT_TUTON',
                mataKuliah: { id: 'mk-p3', kodeMk: 'EMBS4103', namaMk: 'Organisasi', sks: 3 },
                tahunAkademik: { id: 'ta-1', kode: '20261', nama: '2026/2027 Ganjil' },
                dosen: { id: 'dsn-1', nidn: '001122', user: { namaLengkap: 'Dr. Romi' } },
              },
            },
          ],
        });
      }
      if (url.includes('/academic/krs/enr-p3/accept-tata-tertib') && init?.method === 'POST') {
        tataTertibAccepted = true;
        return jsonResponse({
          success: true,
          message: 'OK',
          data: { id: 'enr-p3', tataTertibAcceptedAt: '2026-09-02T00:00:00.000Z' },
        });
      }
      if (url.includes('/learning/kelas/kelas-p3/tutor-feedback') && init?.method === 'POST') {
        feedbackSubmitted = true;
        return jsonResponse(
          { success: true, message: 'OK', data: { submitted: true, submitted_at: '2026-09-10T00:00:00.000Z' } },
          201
        );
      }
      if (url.includes('/learning/kelas/kelas-p3/sesi')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: [
            {
              id: 's0',
              pertemuanKe: 0,
              judul: 'Pendahuluan Tuton',
              deskripsi: 'Orientasi',
              deliveryMode: 'ONLINE_ASYNC',
              unlockAt: null,
              lockAt: null,
              bahanAjars: [],
              tugasList: [],
              discussions: [],
              exams: [],
              student_progress: {
                enrollment_id: 'enr-p3',
                tata_tertib_accepted: tataTertibAccepted,
                tutor_feedback_submitted: feedbackSubmitted,
                enforce_session_gate: true,
                gate_status: { materials_unlocked: true, forum_unlocked: true, reason: null },
                presensi_status: null,
                presensi_done: false,
                accessed_material_ids: [],
                replied_discussion_ids: [],
                submitted_tugas_ids: [],
                attempted_exam_ids: [],
              },
            },
            {
              id: 's1',
              pertemuanKe: 1,
              judul: 'Sesi 1 Konsep Dasar',
              deskripsi: null,
              deliveryMode: 'ONLINE_ASYNC',
              unlockAt: null,
              lockAt: null,
              bahanAjars: [
                {
                  id: 'b1',
                  judul: 'Inisiasi 1',
                  tipe: 'pdf',
                  fileUrl: '/api/v1/storage/files/bahan-ajar/b1.pdf',
                  isLibraryMaster: false,
                },
              ],
              tugasList: [],
              discussions: [{ id: 'd1', nama: 'Diskusi 1', tipe: 'forum_sesi' }],
              exams: [],
              student_progress: {
                enrollment_id: 'enr-p3',
                tata_tertib_accepted: tataTertibAccepted,
                tutor_feedback_submitted: feedbackSubmitted,
                enforce_session_gate: true,
                gate_status: {
                  materials_unlocked: false,
                  forum_unlocked: false,
                  reason: tataTertibAccepted ? 'ATTENDANCE_REQUIRED' : 'TATA_TERTIB_REQUIRED',
                },
                presensi_status: null,
                presensi_done: false,
                accessed_material_ids: [],
                replied_discussion_ids: [],
                submitted_tugas_ids: [],
                attempted_exam_ids: [],
              },
            },
            {
              id: 's7',
              pertemuanKe: 7,
              judul: 'Sesi 7 Evaluasi',
              deskripsi: null,
              deliveryMode: 'ONLINE_ASYNC',
              unlockAt: null,
              lockAt: null,
              bahanAjars: [],
              tugasList: [],
              discussions: [],
              exams: [],
              student_progress: {
                enrollment_id: 'enr-p3',
                tata_tertib_accepted: tataTertibAccepted,
                tutor_feedback_submitted: feedbackSubmitted,
                enforce_session_gate: false,
                gate_status: { materials_unlocked: true, forum_unlocked: true, reason: null },
                presensi_status: 'hadir',
                presensi_done: true,
                accessed_material_ids: [],
                replied_discussion_ids: [],
                submitted_tugas_ids: [],
                attempted_exam_ids: [],
              },
            },
          ],
        });
      }
      if (url.includes('/learning/kelas/kelas-p3/presensi/me')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            kelas_id: 'kelas-p3',
            total_sesi: 8,
            hadir_count: 1,
            izin_sakit_count: 0,
            attendance_percent: 13,
            records: [],
          },
        });
      }
      return jsonResponse({ success: true, message: 'OK', data: [] });
    });

    render(
      <MemoryRouter initialEntries={['/elearning/kelas/kelas-p3/sesi']}>
        <Routes>
          <Route path="/elearning/kelas/:kelasId" element={<StudentClassLayout />}>
            <Route path="sesi" element={<StudentSesiSection />} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(
      await screen.findByText(/Tata Tertib & Etika Akademik Tutorial Online/i)
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Saya Setuju Tata Tertib Tuton/i }));
    await waitFor(() => expect(tataTertibAccepted).toBe(true));

    fireEvent.click(screen.getByRole('button', { name: /^Sesi 1$/i }));
    expect(
      await screen.findByText(/Materi & Forum Terkunci — Catat Kehadiran Sesi Dahulu/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Sesi 7$/i }));
    expect(await screen.findByText(/Angket Evaluasi Tutor Tuton \(Anonim\)/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Kirim Evaluasi Tutor Anonim/i }));
    await waitFor(() => expect(feedbackSubmitted).toBe(true));
  });

  it('29) Phase 3 StudentNilaiProgresSection displays UT_TUTON threshold & LecturerForumGradingPanel saves scores', async () => {
    setAuthTokens('jwt-dsn-p3', 'jwt-dsn-p3-refresh', true);
    let savedForumScore = false;
    const onError = vi.fn();
    const onNotice = vi.fn();

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes('/grading/kelas/kelas-p3/me')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            grading_mode: 'UT_TUTON',
            tuton_contribution_percent: 30,
            min_uas_for_tuton: 30,
            skor_diskusi: 90,
            skor_tuton: 87,
            uas_threshold_met: false,
            effective_tuton_weight: 0,
            kelas: {
              id: 'kelas-p3',
              nama_kelas: '627',
              kode_mk: 'EMBS4103',
              nama_mk: 'Organisasi',
              sks: 3,
            },
            weights: { presensi: 20, diskusi: 30, tugas: 50, uts: 0, uas: 100 },
            attendance: { hadir_count: 8, total_sesi_wajib: 8, percent: 100 },
            materials: { accessed_count: 8, total_materials: 8 },
            discussions: { replied_count: 5, graded_count: 5, total_forum_sesi: 5, avg_score: 90 },
            tugas: { submitted_count: 3, graded_count: 3, total_tugas: 3, avg_score: 80 },
            exams: { uts_score: 0, uas_score: 29, quiz_attempted_count: 0 },
            progress_percent: 100,
            progres_sementara: { skor_total: 29, nilai_huruf: 'E', bobot_mutu: 0, is_lulus: false },
            nilai_akhir: null,
          },
        });
      }
      if (url.includes('/communication/kelas/kelas-p3/discussions')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: [{ id: 'disc-1', nama: 'Forum Diskusi Sesi 1', tipe: 'forum_sesi' }],
        });
      }
      if (url.includes('/grading/kelas/kelas-p3/discussions/disc-1/scores')) {
        if (init?.method === 'PUT') {
          savedForumScore = true;
          return jsonResponse({ success: true, message: 'OK', data: { scored_count: 1 } });
        }
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            discussion: {
              id: 'disc-1',
              nama: 'Forum Diskusi Sesi 1',
              tipe: 'forum_sesi',
              lockAt: null,
              isGraded: false,
            },
            participants: [
              {
                enrollment_id: 'enr-1',
                nim: '059300695',
                nama_lengkap: 'Aditiya Wijaya',
                reply_count: 2,
                last_message: 'Tanggapan saya mengenai manajemen',
                last_replied_at: '2026-09-05T00:00:00.000Z',
                nilai: null,
                feedback_dosen: null,
                graded_at: null,
              },
            ],
          },
        });
      }
      if (url.includes('/learning/kelas/kelas-p3/tutor-feedback')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            total_respondents: 4,
            avg_penguasaan: 4.8,
            avg_respon: 4.5,
            avg_keaktifan: 4.9,
            comments: [],
          },
        });
      }
      return jsonResponse({ success: true, message: 'OK', data: [] });
    });

    render(
      <MemoryRouter initialEntries={['/elearning/kelas/kelas-p3/nilai']}>
        <Routes>
          <Route
            path="/elearning/kelas/:kelasId"
            element={
              <Outlet
                context={{
                  kelasId: 'kelas-p3',
                  kelasInfo: null,
                  sesiList: [],
                  presensi: null,
                  tugasList: [],
                  liveSessions: [],
                  handleJoinLive: async () => null,
                  refreshClassData: async () => {},
                  setPresensi: () => {},
                  setError: () => {},
                  setNotice: () => {},
                }}
              />
            }
          >
            <Route path="nilai" element={<StudentNilaiProgresSection />} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(
      await screen.findByText(/Skema Nilai UT Tuton \(20% Kehadiran \+ 30% Diskusi \+ 50% Tugas\)/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/UAS < 30 \(Tuton 0%\)/i)).toBeInTheDocument();
    cleanup();

    render(
      <LecturerDiscussionTab kelasId="kelas-p3" onError={onError} onNotice={onNotice} />
    );

    expect(await screen.findByText(/Rekap Evaluasi Tutor Anonim \(4 responden\)/i)).toBeInTheDocument();
    const scoreInput = await screen.findByLabelText('Nilai forum 059300695');
    fireEvent.change(scoreInput, { target: { value: '88' } });
    fireEvent.click(screen.getByRole('button', { name: /Simpan Nilai Forum/i }));
    await waitFor(() => expect(savedForumScore).toBe(true));
  });

  it('30) Phase 4 StudentLkamPage renders 8-Semester MyUT Curriculum (LL/BL, I/N/PI, **, 7-row summary) and Period toggle', async () => {
    setAuthTokens('jwt-mhs-lkam', 'refresh-mhs-lkam');
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/grading/lkam/me')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            mahasiswa: {
              nim: '059300695',
              nama_lengkap: 'Aditya Pratama',
              angkatan: 2024,
              prodi: 'S1 Manajemen',
              jenjang: 'S1',
              status_akademik: 'AKTIF',
              sks_alih_kredit: 6,
            },
            summary: {
              total_sks_diambil: 6,
              total_sks_lulus: 3,
              total_mk_diambil: 2,
              ipk: 2.0,
              predikat: 'Memuaskan',
            },
            semesters: [
              {
                semester: 1,
                total_sks: 6,
                sks_lulus: 3,
                total_mutu: 12,
                courses: [
                  {
                    mata_kuliah_id: 'mk-1',
                    kode_mk: 'EMBS4101',
                    nama_mk: 'Pengantar Bisnis',
                    sks: 3,
                    status_mk: 'I',
                    kode_setara_lama: 'EKMA4111',
                    has_double_star: true,
                    nilai_huruf: 'A',
                    bobot_mutu: 4,
                    mutu: 12,
                    ket: 'LL',
                    in_progress: false,
                  },
                  {
                    mata_kuliah_id: 'mk-2',
                    kode_mk: 'EMBS4102',
                    nama_mk: 'Matematika Ekonomi',
                    sks: 3,
                    status_mk: 'PI',
                    kode_setara_lama: null,
                    has_double_star: false,
                    nilai_huruf: null,
                    bobot_mutu: null,
                    mutu: 0,
                    ket: 'BL',
                    in_progress: true,
                  },
                ],
              },
              ...Array.from({ length: 7 }, (_, i) => ({
                semester: i + 2,
                total_sks: 0,
                sks_lulus: 0,
                total_mutu: 0,
                courses: [],
              })),
            ],
            seven_row_summary: [
              { no: 1, label: 'Jumlah SKS yang sudah ditempuh pada program studi ini', value: '6' },
              { no: 2, label: 'Jumlah SKS alih kredit', value: '6' },
              { no: 3, label: 'Total SKS ditempuh keseluruhan', value: '12' },
              { no: 4, label: 'Jumlah SKS lulus minimal kelulusan', value: '144' },
              { no: 5, label: 'Sisa SKS yang wajib ditempuh', value: '141' },
              { no: 6, label: 'Jumlah Nilai Mutu x SKS keseluruhan', value: '12.00' },
              { no: 7, label: 'Indeks Prestasi Kumulatif (IPK)', value: '2.00' },
            ],
            transkrip: [
              {
                kode_mk: 'EMBS4101',
                nama_mk: 'Pengantar Bisnis',
                sks: 3,
                tahun_akademik: '2025/2026 Ganjil',
                skor_total: 88,
                nilai_huruf: 'A',
                bobot_mutu: 4,
                is_lulus: true,
              },
            ],
          },
        });
      }
      if (url.includes('/grading/graduation-readiness/me')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            eligible_for_graduation: false,
            criteria: {
              sks: { met: false, current: 3, required: 144 },
              ipk: { met: true, current: 2.0, required: 2.0 },
              no_failing_grades: { met: false, unresolved_courses: ['EMBS4102'] },
              four_assets_certificates: { met: false, current: 0, required: 1 },
              tuition_clear: { met: true, pending_count: 0 },
            },
            blocking_reasons: ['Total SKS lulus belum mencapai 144 SKS'],
          },
        });
      }
      return jsonResponse({ success: true, message: 'OK', data: [] });
    });

    render(
      <MemoryRouter initialEntries={['/dashboard/lkam']}>
        <StudentLkamPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Pengantar Bisnis')).toBeInTheDocument();
    expect(screen.getByText('**')).toBeInTheDocument();
    expect(screen.getByText('Rekapitulasi Kemajuan Studi (7 Rumus LKAM)')).toBeInTheDocument();
    expect(screen.getByText('Sem 1 (2)')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Belum Lulus (BL)' }));
    expect(screen.getByText('Matematika Ekonomi')).toBeInTheDocument();
    expect(screen.queryByText('Pengantar Bisnis')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Per Masa Registrasi' }));
    expect(await screen.findByText(/MASA REGISTRASI \/\/ 2025\/2026 Ganjil/i)).toBeInTheDocument();
  });

  it('31) Phase 4 PerpustakaanPage deduplicates linked BMPs, shows Rak Saya (KRS) tab, and renders RBV preview links in detail modal', async () => {
    setAuthTokens('jwt-mhs-lib', 'refresh-mhs-lib');
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/auth/me')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            id: 'mhs-lib-1',
            email: 'mhs1@stiepi.ac.id',
            nama_lengkap: 'Aditya Mahasiswa',
            no_hp: '0812',
            avatar_url: null,
            primary_role: 'mahasiswa',
            is_active: true,
          },
        });
      }
      if (url.includes('/public-docs?type=EBOOK_UMUM')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: [
            {
              id: 'doc-bmp-1',
              judul: 'BMP Manajemen Pemasaran EKMA4216',
              deskripsi: 'Buku Materi Pokok Resmi STIEPI',
              tipe: 'EBOOK_UMUM',
              file_url: 'https://pustaka.ut.ac.id/bmp/ekma4216.pdf',
              is_published: true,
              kode_bahan_ajar: 'EKMA4216',
              edisi: '3',
              jumlah_modul: 9,
              isbn: '978-602-1234-56-7',
              tinjauan_url: 'https://pustaka.ut.ac.id/tinjauan/ekma4216',
              daftar_isi_url: 'https://pustaka.ut.ac.id/daftar-isi/ekma4216',
              updated_at: '2026-06-01T00:00:00Z',
            },
          ],
        });
      }
      if (url.includes('/public-docs/library')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: [
            {
              id: 'pubdoc-doc-bmp-1',
              sourceKind: 'PUBLIC_DOCUMENT',
              judul: 'BMP Manajemen Pemasaran EKMA4216',
              tipe: 'EBOOK_UMUM',
              isLibraryMaster: true,
              accessLevel: 'PUBLIC',
              canRead: true,
              inMyKrs: true,
              viewCount: 15,
              authorName: 'Tim Akademik STIEPI',
              fileUrl: 'https://pustaka.ut.ac.id/bmp/ekma4216.pdf',
              updatedAt: '2026-06-01T00:00:00Z',
              kodeBahanAjar: 'EKMA4216',
              edisi: '3',
              jumlahModul: 9,
              isbn: '978-602-1234-56-7',
              tinjauanUrl: 'https://pustaka.ut.ac.id/tinjauan/ekma4216',
              daftarIsiUrl: 'https://pustaka.ut.ac.id/daftar-isi/ekma4216',
              mataKuliah: { id: 'mk-mkt', kodeMk: 'EMBS4216', namaMk: 'Manajemen Pemasaran', sks: 3 },
              linkedCourses: [{ id: 'mk-mkt', kodeMk: 'EMBS4216', namaMk: 'Manajemen Pemasaran', sks: 3 }],
            },
          ],
        });
      }
      return jsonResponse({ success: true, message: 'OK', data: [] });
    });

    render(
      <MemoryRouter initialEntries={['/perpustakaan']}>
        <AuthProvider>
          <PerpustakaanPage />
        </AuthProvider>
      </MemoryRouter>
    );

    const bmpHeadings = await screen.findAllByRole('heading', {
      name: 'BMP Manajemen Pemasaran EKMA4216',
    });
    expect(bmpHeadings).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: /Rak Saya \(KRS\)/i }));
    expect(await screen.findByText('Buku Saya (Sesuai KRS Aktif)')).toBeInTheDocument();
    expect(screen.getByText('1 Judul KRS')).toBeInTheDocument();

    fireEvent.click(bmpHeadings[0]!);
    expect(await screen.findByText('Pratinjauan Terbuka Pustaka (RBV / BMP)')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Pratinjauan Tinjauan Mata Kuliah' })).toHaveAttribute(
      'href',
      'https://pustaka.ut.ac.id/tinjauan/ekma4216'
    );
    expect(screen.getByRole('link', { name: 'Lihat Daftar Isi BMP' })).toHaveAttribute(
      'href',
      'https://pustaka.ut.ac.id/daftar-isi/ekma4216'
    );
    expect(screen.getByText(/EKMA4216 · Edisi 3/)).toBeInTheDocument();
  });
});
