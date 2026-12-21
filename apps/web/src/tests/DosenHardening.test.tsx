import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { LecturerAttendanceRosterCard } from '../components/lecturer/LecturerAttendanceRosterCard';
import { LecturerAttendanceTab } from '../components/lecturer/LecturerAttendanceTab';
import { LecturerBahanAjarCard } from '../components/lecturer/LecturerBahanAjarCard';
import { LecturerExamResultsSection } from '../components/lecturer/LecturerExamResultsSection';
import { LecturerSessionStepper } from '../components/lecturer/LecturerSessionStepper';
import { StudentSubModulList } from '../components/student/sesi/StudentSubModulList';
import { BookPageTransitionOverlay } from '../components/ui/BookPageTransitionOverlay';
import { toLocalInputValue } from '../lib/dateTime';
import { lecturerApi } from '../lib/lecturerApi';
import {
  formatDeliveryMode,
  formatDispensasiStatus,
  formatExamAttemptStatus,
  formatGradingMode,
  formatKrsStatus,
  formatLiveStatus,
  formatPresensiSource,
  formatSoalType,
} from '../lib/uiLabels';

describe('DOSEN-PHASE-4 - Frontend Hardening & Bug Fixes', () => {
  it('formats local datetime-local input values without UTC shift', () => {
    const d = new Date(2026, 11, 16, 14, 30);
    expect(toLocalInputValue(d.toISOString())).toBe('2026-12-16T14:30');
    expect(toLocalInputValue(null)).toBe('');
  });

  it('forwards overrideReason when lecturer updates manual attendance status', () => {
    const onManualStatus = vi.fn();
    render(
      <LecturerAttendanceRosterCard
        rosterData={{
          sesi: {
            id: 's1',
            kelasId: 'k1',
            pertemuanKe: 1,
            judul: 'Sesi 1',
            deliveryMode: 'OFFLINE_CAMPUS',
            attendancePin: null,
            unlockAt: null,
            lockAt: null,
            bapSummary: null,
            bapRecordedAt: null,
          },
          roster: [
            {
              mahasiswa_id: 'm1',
              nim: '261101001',
              nama_lengkap: 'Budi Santoso',
              email: 'budi@stiepi.ac.id',
              presensi: null,
            },
          ],
        }}
        loading={false}
        bulkUploading={false}
        onDownloadCsvTemplate={() => {}}
        onUploadCsv={() => {}}
        onManualStatus={onManualStatus}
      />
    );

    const reasonInput = screen.getByPlaceholderText(/Hadir fisik di kelas/i);
    fireEvent.change(reasonInput, { target: { value: 'Hadir fisik HP mati' } });
    fireEvent.click(screen.getByRole('button', { name: 'Hadir' }));
    expect(onManualStatus).toHaveBeenCalledWith('m1', 'hadir', 'Hadir fisik HP mati');
  });

  it('loads and displays student essay answers on Lihat Jawaban click', async () => {
    const spy = vi.spyOn(lecturerApi, 'getExamAttemptReviewDetail').mockResolvedValue({
      success: true,
      message: 'ok',
      data: {
        attempt: {
          id: 'att-1',
          attemptNo: 1,
          status: 'submitted',
          skorAkhir: null,
          isPassed: null,
          catatanAsesor: null,
          tabSwitchCount: 0,
          submittedAt: new Date().toISOString(),
          user: { id: 'u1', namaLengkap: 'Siti Aminah', email: 'siti@stiepi.ac.id' },
        },
        exam: {
          id: 'ex-1',
          judul: 'UAS Manajemen',
          jenis: 'uas',
          passingGrade: 60,
        },
        scoring_summary: {
          earned_pg_points: 0,
          total_points: 50,
          manual_points_pool: 50,
          has_manual_questions: true,
        },
        items: [
          {
            soal_id: 'q1',
            tipe: 'esai',
            pertanyaan: 'Jelaskan manajemen risiko bank.',
            opsi_json: null,
            bobot_poin: 50,
            kunci_jawaban: '',
            jawaban_peserta: 'Manajemen risiko adalah identifikasi dan mitigasi risiko.',
          },
        ],
      },
    });

    render(
      <LecturerExamResultsSection
        activeSubTab="ujian"
        bankSoals={[]}
        exams={[
          {
            id: 'ex-1',
            judul: 'UAS Manajemen',
            jenis: 'uas',
            windowStart: new Date().toISOString(),
            windowEnd: new Date().toISOString(),
            durasiMenit: 90,
          },
        ]}
        selectedExamId="ex-1"
        attempts={[
          {
            id: 'att-1',
            attemptNo: 1,
            status: 'submitted',
            skorAkhir: null,
            isPassed: null,
            catatanAsesor: null,
            submittedAt: new Date().toISOString(),
            user: { id: 'u1', namaLengkap: 'Siti Aminah', email: 'siti@stiepi.ac.id' },
          },
        ]}
        scoreInputs={{}}
        onDeleteSoal={() => {}}
        onSelectExamId={() => {}}
        onScoreInputChange={() => {}}
        onReviewAttempt={() => {}}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Lihat Jawaban/i }));
    await waitFor(() => {
      expect(
        screen.getByText(/Manajemen risiko adalah identifikasi dan mitigasi risiko/i)
      ).toBeInTheDocument();
    });
    spy.mockRestore();
  });

  it('formats lecturer enums into plain Indonesian labels via uiLabels', () => {
    expect(formatDeliveryMode('ONLINE_ASYNC')).toContain('Belajar Mandiri');
    expect(formatGradingMode('UT_TUTON')).toContain('Bobot Tuton');
    expect(formatSoalType('studi_kasus')).toBe('Studi Kasus');
    expect(formatDispensasiStatus('pending')).toBe('Menunggu Keputusan');
    expect(formatKrsStatus('dropped')).toBe('Dibatalkan');
    expect(formatLiveStatus('live')).toBe('Sedang Berlangsung');
    expect(formatPresensiSource('akses_materi')).toBe('Otomatis Belajar Mandiri');
    expect(formatExamAttemptStatus('submitted')).toBe('Menunggu Koreksi');
  });

  it('requires 2-click inline confirmation before deleting bank soal', () => {
    const onDeleteSoal = vi.fn();
    render(
      <LecturerExamResultsSection
        activeSubTab="bank_soal"
        bankSoals={[
          {
            id: 'q1',
            tipe: 'pg',
            pertanyaan: 'Apa fungsi bank sentral?',
            kunciJawaban: 'A',
            bobotPoin: 10,
            isArchived: false,
          },
        ]}
        exams={[]}
        selectedExamId=""
        attempts={[]}
        scoreInputs={{}}
        onDeleteSoal={onDeleteSoal}
        onSelectExamId={() => {}}
        onScoreInputChange={() => {}}
        onReviewAttempt={() => {}}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Hapus soal 1/i }));
    expect(onDeleteSoal).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Yakin?' }));
    expect(onDeleteSoal).toHaveBeenCalledWith('q1');
  });

  it('switches cleanly across 3 sub-tabs in LecturerAttendanceTab', async () => {
    const rosterSpy = vi.spyOn(lecturerApi, 'getSesiPresensiRoster').mockResolvedValue({
      success: true,
      message: 'ok',
      data: {
        sesi: {
          id: 's1',
          kelasId: 'k1',
          pertemuanKe: 1,
          judul: 'Pengantar',
          deliveryMode: 'ONLINE_ASYNC',
          attendancePin: null,
          unlockAt: null,
          lockAt: null,
          bapSummary: null,
          bapRecordedAt: null,
        },
        stats: {
          enrolled_count: 0,
          hadir_count: 0,
          terlambat_count: 0,
          izin_count: 0,
          sakit_count: 0,
          alpha_count: 0,
          belum_absen_count: 0,
          attendance_percent: 0,
        },
        roster: [],
      },
    });
    const liveSpy = vi.spyOn(lecturerApi, 'listLiveSessions').mockResolvedValue({
      success: true,
      message: 'ok',
      data: [],
    });
    const matrixSpy = vi.spyOn(lecturerApi, 'getKelasPresensiMatrix').mockResolvedValue({
      success: true,
      message: 'ok',
      data: {
        min_attendance_percent: 75,
        sessions: [],
        students: [],
        class_summary: {
          enrolled_count: 0,
          total_sesi: 0,
          avg_attendance_percent: 0,
          below_threshold_count: 0,
        },
      },
    });

    render(
      <LecturerAttendanceTab
        kelasId="k1"
        sesiList={[
          {
            id: 's1',
            pertemuanKe: 1,
            judul: 'Pengantar',
            deskripsi: null,
            deliveryMode: 'ONLINE_ASYNC',
            unlockAt: null,
            lockAt: null,
            bahanAjars: [],
          },
        ]}
        onRefreshClass={async () => {}}
        onError={() => {}}
        onNotice={() => {}}
      />
    );

    expect(screen.getByText(/Kontrol Buka\/Tutup Presensi/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /2\. Kelas Tatap Muka Maya/i }));
    expect(screen.getByRole('heading', { name: /Live Con-Call/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /3\. Rekap Matriks & BAP/i }));
    expect(screen.getByText(/Berita Acara Perkuliahan \(BAP\)/i)).toBeInTheDocument();

    rosterSpy.mockRestore();
    liveSpy.mockRestore();
    matrixSpy.mockRestore();
  });

  it('switches active session in LecturerSessionStepper', () => {
    const onSelectSesi = vi.fn();
    render(
      <LecturerSessionStepper
        sesiList={[
          {
            id: 's0',
            pertemuanKe: 0,
            judul: 'Pendahuluan',
            deskripsi: null,
            deliveryMode: 'ONLINE_ASYNC',
            unlockAt: null,
            lockAt: null,
            bahanAjars: [],
          },
          {
            id: 's1',
            pertemuanKe: 1,
            judul: 'Konsep Dasar',
            deskripsi: null,
            deliveryMode: 'ONLINE_ASYNC',
            unlockAt: null,
            lockAt: null,
            bahanAjars: [],
          },
        ]}
        selectedSesiId="s0"
        initializingTuton={false}
        onSelectSesi={onSelectSesi}
        onOpenCreateSesi={() => {}}
        onInitTutonTemplate={() => {}}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Sesi 1/i }));
    expect(onSelectSesi).toHaveBeenCalledWith('s1');
  });

  it('shows BookPageTransitionOverlay briefly when route pathname changes', async () => {
    function RouteTester() {
      const navigate = useNavigate();
      return (
        <>
          <BookPageTransitionOverlay durationMs={200} />
          <button type="button" onClick={() => navigate('/next')}>
            Pindah
          </button>
        </>
      );
    }

    render(
      <MemoryRouter initialEntries={['/start']}>
        <Routes>
          <Route path="*" element={<RouteTester />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.queryByText(/Membuka Halaman/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Pindah' }));
    expect(screen.getByText(/Membuka Halaman/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByText(/Membuka Halaman/i)).not.toBeInTheDocument();
    });
  });

  it('isolates materials to active session in LecturerBahanAjarCard and renders grouped Sub-Moduls in StudentSubModulList', () => {
    render(
      <LecturerBahanAjarCard
        mataKuliahId="mk-1"
        defaultSesiId="s1"
        sesiList={[
          {
            id: 's1',
            pertemuanKe: 1,
            judul: 'Ekonomi Negara',
            deskripsi: null,
            deliveryMode: 'ONLINE_ASYNC',
            unlockAt: null,
            lockAt: null,
            subModuls: [
              {
                id: 'sm-1',
                sesiId: 's1',
                judul: 'Ekonomi Keuangan Negara',
                deskripsi: 'Membahas APBN',
                urutan: 0,
                bahanAjars: [
                  {
                    id: 'b1',
                    judul: 'Video APBN',
                    tipe: 'video',
                    fileUrl: 'https://youtu.be/abc',
                    subModulId: 'sm-1',
                    isLibraryMaster: false,
                  },
                ],
              },
            ],
            bahanAjars: [
              {
                id: 'b1',
                judul: 'Video APBN',
                tipe: 'video',
                fileUrl: 'https://youtu.be/abc',
                subModulId: 'sm-1',
                isLibraryMaster: false,
              },
            ],
          },
          {
            id: 's2',
            pertemuanKe: 2,
            judul: 'Pasar Modal',
            deskripsi: null,
            deliveryMode: 'ONLINE_ASYNC',
            unlockAt: null,
            lockAt: null,
            subModuls: [],
            bahanAjars: [
              {
                id: 'b2',
                judul: 'Materi Sesi 2 Rahasia',
                tipe: 'pdf',
                fileUrl: '/api/v1/storage/files/s2.pdf',
                isLibraryMaster: false,
              },
            ],
          },
        ]}
        onRefresh={async () => {}}
        onError={() => {}}
        onNotice={() => {}}
      />
    );

    expect(screen.getByText('Ekonomi Keuangan Negara')).toBeInTheDocument();
    expect(screen.getByText('Video APBN')).toBeInTheDocument();
    expect(screen.queryByText('Materi Sesi 2 Rahasia')).not.toBeInTheDocument();

    render(
      <StudentSubModulList
        sesi={{
          id: 's1',
          pertemuanKe: 1,
          judul: 'Ekonomi Negara',
          deskripsi: null,
          deliveryMode: 'ONLINE_ASYNC',
          unlockAt: null,
          lockAt: null,
          subModuls: [
            {
              id: 'sm-1',
              sesiId: 's1',
              judul: 'Ekonomi Keuangan Negara',
              deskripsi: 'Membahas APBN',
              urutan: 0,
              bahanAjars: [
                {
                  id: 'b1',
                  judul: 'Video APBN',
                  tipe: 'video',
                  fileUrl: 'https://youtu.be/abc',
                  subModulId: 'sm-1',
                  isLibraryMaster: false,
                },
                {
                  id: 'b3',
                  judul: 'Modul APBN.pdf',
                  tipe: 'pdf',
                  fileUrl: '/api/v1/storage/files/apbn.pdf',
                  subModulId: 'sm-1',
                  isLibraryMaster: false,
                },
              ],
            },
          ],
          bahanAjars: [],
        }}
        accessedSet={new Set(['b1'])}
        materialsLocked={false}
        onOpenMaterial={async () => {}}
      />
    );

    expect(screen.getByText('Sudah Dibaca ✓')).toBeInTheDocument();
    expect(screen.getByText('Modul APBN.pdf')).toBeInTheDocument();
  });
});
