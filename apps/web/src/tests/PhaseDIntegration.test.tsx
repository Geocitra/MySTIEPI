import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DosenBerandaView } from '../components/dashboard/DosenBerandaView';
import { AuthProvider } from '../context/AuthContext';
import { clearAuthTokens, setAuthTokens } from '../lib/api';
import { ExamRunnerPage } from '../pages/student/ExamRunnerPage';
import { StudentClassLayout } from '../pages/student/StudentClassLayout';
import { StudentSesiSection } from '../pages/student/sections/StudentSesiSection';
import { ProfilePage } from '../pages/ProfilePage';

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('PHASE-D Frontend Integration & UX Fixes', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    clearAuthTokens();
    localStorage.clear();
  });

  it('DosenBerandaView links directly to /dashboard/dosen/perwalian (no dead /advisees link)', () => {
    render(
      <MemoryRouter>
        <DosenBerandaView
          fallbackClasses={[]}
          overview={{
            draft_krs_advisees_count: 3,
            submitted_tugas_count: 1,
            pending_dispensasi_count: 0,
            sesi_without_bap_count: 0,
            active_classes: [],
            pending_submissions: [],
            pending_dispensations: [],
          }}
        />
      </MemoryRouter>
    );

    const perwalianLink = screen.getByRole('link', { name: /3 Draft/i });
    expect(perwalianLink).toHaveAttribute('href', '/dashboard/dosen/perwalian');
  });

  it('ExamRunnerPage links mahasiswa back to /elearning and auto-tracks tab_switch_increment', async () => {
    setAuthTokens('jwt-mhs-pd', 'refresh-mhs-pd');
    const savedPayloads: Array<{ tab_switch_increment?: number }> = [];

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes('/auth/me')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            id: 'mhs-pd-1',
            email: 'mhs1@stiepi.ac.id',
            nama_lengkap: 'Aditya Mahasiswa',
            no_hp: '0812',
            avatar_url: null,
            primary_role: 'mahasiswa',
            is_active: true,
          },
        });
      }
      if (url.includes('/exams/exam-1/start')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            attempt: {
              id: 'att-1',
              expiresAt: new Date(Date.now() + 600_000).toISOString(),
              jawabanJson: {},
            },
            exam: { id: 'exam-1', judul: 'UAS Manajemen' },
            questions: [
              {
                id: '00000000-0000-4000-8000-000000000001',
                tipe: 'pg',
                pertanyaan: 'Apa fungsi manajemen?',
                bobotPoin: 10,
                opsiJson: { A: 'POAC', B: 'Lainnya' },
              },
            ],
          },
        });
      }
      if (url.includes('/exams/attempts/att-1/answer')) {
        savedPayloads.push(JSON.parse(String(init?.body ?? '{}')) as { tab_switch_increment?: number });
        return jsonResponse({ success: true, message: 'OK', data: {} });
      }
      return jsonResponse({ success: true, message: 'OK', data: {} });
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/ujian/exam-1']}>
          <Routes>
            <Route path="/ujian/:examId" element={<ExamRunnerPage />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Apa fungsi manajemen?')).toBeInTheDocument();
    });

    const backLink = screen.getByRole('link', { name: /Kembali ke E-Learning/i });
    expect(backLink).toHaveAttribute('href', '/elearning');

    // Simulasikan perpindahan tab (document.hidden = true) lalu jawab soal
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });

    fireEvent.change(screen.getByPlaceholderText(/Tuliskan jawaban esai Anda/i), {
      target: { value: 'POAC' },
    });
    await waitFor(() => {
      expect(savedPayloads.length).toBeGreaterThanOrEqual(1);
    });
    expect(savedPayloads[0]?.tab_switch_increment).toBe(1);
  });

  it('ProfilePage allows non-mahasiswa (dosen) to edit Nama Lengkap & No. Handphone', async () => {
    setAuthTokens('jwt-dsn-pd', 'refresh-dsn-pd');
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/auth/me')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            id: 'dsn-pd-1',
            email: 'dosen1@stiepi.ac.id',
            nama_lengkap: 'Dr. Budi Dosen',
            no_hp: '0811111111',
            avatar_url: null,
            primary_role: 'dosen',
            is_active: true,
            dosenProfile: { nidn: '001122', prodi: { namaProdi: 'Manajemen' } },
          },
        });
      }
      return jsonResponse({ success: true, message: 'OK', data: {} });
    });

    render(
      <AuthProvider>
        <MemoryRouter>
          <ProfilePage />
        </MemoryRouter>
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Simpan Profil/i })).toBeInTheDocument();
    });
    expect(screen.getAllByText(/Dr\. Budi Dosen/i).length).toBeGreaterThan(0);
  });

  it('WAVE2-A StudentSesiSection opens the requested ?section=1 tab directly', async () => {
    setAuthTokens('jwt-mhs-sec', 'refresh-mhs-sec');
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/auth/me')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: {
            id: 'mhs-sec-1',
            email: 'mhs@stiepi.ac.id',
            nama_lengkap: 'Aulia Putri',
            primary_role: 'mahasiswa',
            is_active: true,
            mahasiswaProfile: { id: 'mp-1', nim: '202601001', angkatan: 2026, statusAkademik: 'aktif' },
          },
        });
      }
      if (url.includes('/academic/krs/me')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: [
            {
              id: 'enr-1',
              status: 'approved',
              ikutTuton: true,
              tutonActivatedAt: '2026-10-01T00:00:00.000Z',
              kelas: {
                id: 'kls-1',
                namaKelas: 'A',
                kuota: 40,
                mataKuliah: { id: 'mk-1', kodeMk: 'MNJ101', namaMk: 'Pengantar Manajemen', sks: 3 },
                tahunAkademik: { id: 'ta-1', kode: '20261', nama: 'Ganjil 2026' },
                dosen: { id: 'd-1', nidn: '001', user: { namaLengkap: 'Dr. Budi' } },
              },
            },
          ],
        });
      }
      if (url.includes('/learning/kelas/kls-1/sesi')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: [
            {
              id: 'sesi-0',
              pertemuanKe: 0,
              judul: 'Pendahuluan Kelas',
              deskripsi: 'Orientasi',
              deliveryMode: 'ONLINE_ASYNC',
              unlockAt: null,
              lockAt: null,
              student_progress: {
                tata_tertib_accepted: true,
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
              judul: 'Konsep Dasar Manajemen',
              deskripsi: 'Materi Sesi 1',
              deliveryMode: 'ONLINE_ASYNC',
              unlockAt: null,
              lockAt: null,
              student_progress: {
                tata_tertib_accepted: true,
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
      if (url.includes('/learning/kelas/kls-1/presensi/me')) {
        return jsonResponse({
          success: true,
          message: 'OK',
          data: { kelas_id: 'kls-1', total_sesi: 1, hadir_count: 1, izin_sakit_count: 0, attendance_percent: 100, records: [] },
        });
      }
      if (url.includes('/learning/kelas/kls-1/tugas') || url.includes('/academic/announcements') || url.includes('/live-sessions')) {
        return jsonResponse({ success: true, message: 'OK', data: [] });
      }
      return jsonResponse({ success: true, message: 'OK', data: {} });
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/elearning/kelas/kls-1/sesi?section=1']}>
          <Routes>
            <Route path="/elearning/kelas/:kelasId" element={<StudentClassLayout />}>
              <Route path="sesi" element={<StudentSesiSection />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Konsep Dasar Manajemen')).toBeInTheDocument();
    });
    expect(screen.queryByText('Pendahuluan Kelas')).not.toBeInTheDocument();
  });
});
