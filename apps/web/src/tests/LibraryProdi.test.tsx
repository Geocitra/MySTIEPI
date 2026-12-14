import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { clearAuthTokens, setAuthTokens } from '../lib/api';
import { DrmViolationModal } from '../components/library/DrmViolationModal';
import { useReaderDrmGuard } from '../components/library/useReaderDrmGuard';
import { PerpustakaanPage } from '../pages/PerpustakaanPage';

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('PHASE-B PerpustakaanPage Prodi RBAC, Semester Filter & URL Sync', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    clearAuthTokens();
    localStorage.clear();
  });

  it('filters by Prodi & Semester, toggles KRS Aktif vs Prodi Saya, shows Prodi lock badge, and syncs URL params', async () => {
    setAuthTokens('jwt-mhs-pb', 'refresh-mhs-pb');
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/auth/me')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            id: 'mhs-pb-1',
            email: 'mhs1@stiepi.ac.id',
            nama_lengkap: 'Aditya Mahasiswa',
            no_hp: '0812',
            avatar_url: null,
            primary_role: 'mahasiswa',
            is_active: true,
          },
        });
      }
      if (url.includes('/public-docs/library')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: [
            {
              id: 'pubdoc-mnj-1',
              judul: 'BMP Pengantar Manajemen',
              kodeBahanAjar: 'EKMA4116',
              edisi: '3',
              jumlahModul: 9,
              isbn: '978-602-1111-11-1',
              tinjauanUrl: null,
              daftarIsiUrl: null,
              tipe: 'PDF',
              source: 'BMP_DOCUMENT',
              authorName: 'Tim Akademik STIEPI',
              fileUrl: '/api/v1/storage/files/public-docs/mnj1.pdf',
              viewCount: 5,
              canRead: true,
              inMyProdi: true,
              inMyKrs: false,
              createdAt: '2026-06-01T00:00:00Z',
              updatedAt: '2026-06-01T00:00:00Z',
              linkedCourses: [
                {
                  id: 'mk-1',
                  kodeMk: 'EKMA4116',
                  namaMk: 'Manajemen',
                  sks: 3,
                  semesterPaket: 1,
                  prodi: { id: 'prodi-mnj', kodeProdi: 'MNJ', namaProdi: 'Manajemen', jenjang: 'S1' },
                },
              ],
            },
            {
              id: 'pubdoc-akt-2',
              judul: 'BMP Akuntansi Biaya',
              kodeBahanAjar: 'EKMA4315',
              edisi: '2',
              jumlahModul: 9,
              isbn: null,
              tinjauanUrl: null,
              daftarIsiUrl: null,
              tipe: 'PDF',
              source: 'BMP_DOCUMENT',
              authorName: 'Tim Akademik STIEPI',
              fileUrl: '/api/v1/storage/files/public-docs/akt2.pdf',
              viewCount: 2,
              canRead: false,
              inMyProdi: false,
              inMyKrs: false,
              createdAt: '2026-06-01T00:00:00Z',
              updatedAt: '2026-06-01T00:00:00Z',
              linkedCourses: [
                {
                  id: 'mk-2',
                  kodeMk: 'EKMA4315',
                  namaMk: 'Akuntansi Biaya',
                  sks: 3,
                  semesterPaket: 2,
                  prodi: { id: 'prodi-akt', kodeProdi: 'AKT', namaProdi: 'Akuntansi', jenjang: 'S1' },
                },
              ],
            },
            {
              id: 'pubdoc-akt-krs',
              judul: 'BMP Auditing Lanjutan',
              kodeBahanAjar: 'EKSI4310',
              edisi: '1',
              jumlahModul: 6,
              isbn: null,
              tinjauanUrl: null,
              daftarIsiUrl: null,
              tipe: 'PDF',
              source: 'BMP_DOCUMENT',
              authorName: 'Tim Akademik STIEPI',
              fileUrl: '/api/v1/storage/files/public-docs/akt-krs.pdf',
              viewCount: 1,
              canRead: true,
              inMyProdi: false,
              inMyKrs: true,
              createdAt: '2026-06-01T00:00:00Z',
              updatedAt: '2026-06-01T00:00:00Z',
              linkedCourses: [
                {
                  id: 'mk-3',
                  kodeMk: 'EKSI4310',
                  namaMk: 'Auditing',
                  sks: 3,
                  semesterPaket: 3,
                  prodi: { id: 'prodi-akt', kodeProdi: 'AKT', namaProdi: 'Akuntansi', jenjang: 'S1' },
                },
              ],
            },
          ],
        });
      }
      return jsonResponse({ success: true, message: 'OK', data: [] });
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/perpustakaan?tab=categories&prodi=prodi-mnj']}>
          <PerpustakaanPage />
        </MemoryRouter>
      </AuthProvider>
    );

    // Prodi filter dari URL menyaring hanya buku MNJ
    await waitFor(() => {
      expect(screen.getByText('BMP Pengantar Manajemen')).toBeInTheDocument();
    });
    expect(screen.queryByText('BMP Akuntansi Biaya')).not.toBeInTheDocument();

    // Pilih scope Materi Kuliah (RBV) agar tidak tercampur 36 E-Book Umum, lalu reset ke Semua Prodi
    fireEvent.click(screen.getByRole('button', { name: /Materi Kuliah · Khusus Mahasiswa/i }));
    fireEvent.change(screen.getByLabelText('Filter Program Studi'), {
      target: { value: 'ALL' },
    });
    await waitFor(() => {
      expect(screen.getByText('BMP Akuntansi Biaya')).toBeInTheDocument();
    });
    expect(screen.getByText(/Khusus S1 Akuntansi/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Filter Semester'), {
      target: { value: '2' },
    });
    expect(screen.getByText('BMP Akuntansi Biaya')).toBeInTheDocument();
    expect(screen.queryByText('BMP Pengantar Manajemen')).not.toBeInTheDocument();

    // Reset semester lalu pindah ke Rak Saya (KRS) dan toggle KRS Aktif vs Prodi Saya
    fireEvent.change(screen.getByLabelText('Filter Semester'), {
      target: { value: 'ALL' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Rak Saya \(KRS\)/i }));
    await waitFor(() => {
      expect(screen.getByText('BMP Auditing Lanjutan')).toBeInTheDocument();
    });
    expect(screen.queryByText('BMP Pengantar Manajemen')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Prodi Saya/i }));
    await waitFor(() => {
      expect(screen.getByText('BMP Pengantar Manajemen')).toBeInTheDocument();
    });
    expect(screen.getByText('BMP Auditing Lanjutan')).toBeInTheDocument();
    expect(screen.queryByText('BMP Akuntansi Biaya')).not.toBeInTheDocument();
  });

  it('shows DRM violation popup on Ctrl+Shift+I, F12, Ctrl+P, and contextmenu', () => {
    function DrmHarness() {
      const { violation, dismissViolation } = useReaderDrmGuard(true);
      return (
        <div>
          <div data-testid="reader-body" className={violation ? 'blur-md' : ''}>
            Konten Flipbook
          </div>
          <DrmViolationModal violation={violation} onDismiss={dismissViolation} />
        </div>
      );
    }

    render(
      <MemoryRouter>
        <DrmHarness />
      </MemoryRouter>
    );

    fireEvent.keyDown(window, { key: 'I', ctrlKey: true, shiftKey: true });
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(screen.getByText('Aktivitas Pengembang Terdeteksi')).toBeInTheDocument();
    expect(screen.getByTestId('reader-body')).toHaveClass('blur-md');

    fireEvent.click(screen.getByRole('button', { name: /Lanjutkan Baca/i }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'F12' });
    expect(screen.getByText('Aktivitas Pengembang Terdeteksi')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Lanjutkan Baca/i }));

    fireEvent.keyDown(window, { key: 'p', ctrlKey: true });
    expect(screen.getByText('Aksi Cetak & Simpan Dilarang')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Lanjutkan Baca/i }));

    fireEvent.contextMenu(window);
    expect(screen.getByText('Menu Konteks Dinonaktifkan')).toBeInTheDocument();
  });
});
