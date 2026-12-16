import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LecturerAttendanceRosterCard } from '../components/lecturer/LecturerAttendanceRosterCard';
import { LecturerExamResultsSection } from '../components/lecturer/LecturerExamResultsSection';
import { toLocalInputValue } from '../lib/dateTime';
import { lecturerApi } from '../lib/lecturerApi';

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
});
