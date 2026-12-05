import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BenchmarkShowcaseSection } from '../components/sections/BenchmarkShowcaseSection';
import { Navbar } from '../components/sections/Navbar';
import { ProtectedRoute } from '../components/auth/ProtectedRoute';
import { AuthProvider } from '../context/AuthContext';
import { clearAuthTokens, setAuthTokens } from '../lib/api';
import { AdminAkademikPage } from '../pages/admin/AdminAkademikPage';
import { DashboardPage } from '../pages/DashboardPage';
import { LoginPage } from '../pages/LoginPage';
import { LiteraPage } from '../pages/LiteraPage';
import { LspPage } from '../pages/LspPage';
import { PerpustakaanPage } from '../pages/PerpustakaanPage';
import { StudentOnlineClassSection } from '../pages/student/sections/StudentOnlineClassSection';
import { StudentAcademyPage } from '../pages/student/StudentAcademyPage';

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

    expect(screen.getByText(/Belum terhubung ke Zoom, Google Meet/i)).toBeInTheDocument();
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
        return jsonResponse({ success: true, message: 'OK', data: { items: [], meta: { total: 0 } } });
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
      <MemoryRouter>
        <AdminAkademikPage />
      </MemoryRouter>
    );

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
});
