import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BenchmarkShowcaseSection } from '../components/sections/BenchmarkShowcaseSection';
import { ProtectedRoute } from '../components/auth/ProtectedRoute';
import { AuthProvider } from '../context/AuthContext';
import { clearAuthTokens, setAuthTokens } from '../lib/api';
import { AdminAkademikPage } from '../pages/admin/AdminAkademikPage';
import { DashboardPage } from '../pages/DashboardPage';
import { LoginPage } from '../pages/LoginPage';
import { LspPage } from '../pages/LspPage';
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
