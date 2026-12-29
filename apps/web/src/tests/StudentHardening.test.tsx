import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  formatAcademyCategory,
  formatBahanAjarType,
  formatDispensasiJenis,
  formatDispensasiTarget,
  formatExamType,
  formatJenisPengambilan,
  formatSubmissionStatus,
  formatTargetAudience,
} from '../lib/uiLabels';
import { StudentBillingPage } from '../pages/student/StudentBillingPage';
import { StudentKrsPage } from '../pages/student/StudentKrsPage';
import { ExamRunnerPage } from '../pages/student/ExamRunnerPage';
import { StudentDispensasiSection } from '../pages/student/sections/StudentDispensasiSection';
import { StudentMateriSection } from '../pages/student/sections/StudentMateriSection';
import { StudentTanyaAiSection } from '../pages/student/sections/StudentTanyaAiSection';
import { StudentTugasSection } from '../pages/student/sections/StudentTugasSection';
import { StudentSubModulList } from '../components/student/sesi/StudentSubModulList';
import { StudentPresensiModal } from '../components/student/sesi/StudentPresensiModal';
import { LecturerAttendanceRosterCard } from '../components/lecturer/LecturerAttendanceRosterCard';

const mockStudentApi = vi.hoisted(() => ({
  listKelas: vi.fn(),
  getMyKrs: vi.fn(),
  getStudentBillingSummary: vi.fn(),
  getKrsWorkspace: vi.fn(),
  dropDraftKrs: vi.fn(),
  startExamAttempt: vi.fn(),
  submitExamAttempt: vi.fn(),
  saveExamAnswer: vi.fn(),
  createDispensation: vi.fn(),
  uploadDispensationFile: vi.fn(),
  listMyDispensations: vi.fn(),
  submitTugas: vi.fn(),
  uploadTugasFile: vi.fn(),
  listMyTugasSubmissions: vi.fn(),
  listRbv: vi.fn(),
  trackBahanAjarAccess: vi.fn(),
  askAiStudyAssistant: vi.fn(),
  uploadPresensiSelfie: vi.fn(),
}));

const mockDownloadAuthenticatedFile = vi.hoisted(() => vi.fn());

const mockClassContext = vi.hoisted(() => ({
  kelasId: '11111111-1111-4111-8111-111111111111',
  sesiList: [
    {
      id: '22222222-2222-4222-8222-222222222222',
      pertemuanKe: 1,
      judul: 'Pengantar Ekonomi',
    },
  ],
  tugasList: [
    {
      id: '33333333-3333-4333-8333-333333333333',
      sesiId: '22222222-2222-4222-8222-222222222222',
      judul: 'Tugas Analisis 1',
      deskripsi: 'Uraikan konsep dasar.',
      deadline: new Date(Date.now() + 86_400_000).toISOString(),
      lampiranUrl: '/api/v1/storage/tugas-1.pdf',
    },
  ],
  submissions: {},
  dispensasiList: [],
  setDispensasiList: vi.fn(),
  refreshClassData: vi.fn().mockResolvedValue(undefined),
  setError: vi.fn(),
  setNotice: vi.fn(),
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'u1', role: 'mahasiswa', namaLengkap: 'Mahasiswa Uji', email: 'mhs@stiepi.ac.id' },
  }),
  useOptionalAuth: () => ({
    user: { id: 'u1', role: 'mahasiswa', namaLengkap: 'Mahasiswa Uji', email: 'mhs@stiepi.ac.id' },
  }),
}));

vi.mock('../lib/studentApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/studentApi')>();
  return {
    ...actual,
    studentApi: {
      ...actual.studentApi,
      ...mockStudentApi,
    },
  };
});

vi.mock('../lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/api')>();
  return {
    ...actual,
    downloadAuthenticatedFile: mockDownloadAuthenticatedFile,
  };
});

vi.mock('../pages/student/StudentClassLayout', () => ({
  useStudentClassContext: () => mockClassContext,
}));

describe('StudentHardening', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('memetakan label mahasiswa non-teknis secara konsisten via uiLabels', () => {
    expect(formatJenisPengambilan('PAKET')).toBe('Paket Semester (SIPAS)');
    expect(formatJenisPengambilan('REGULER')).toBe('Reguler Non-Paket');
    expect(formatSubmissionStatus('submitted')).toBe('Menunggu Penilaian');
    expect(formatSubmissionStatus('graded')).toBe('Sudah Dinilai');
    expect(formatBahanAjarType('video')).toBe('Video Pembelajaran');
    expect(formatExamType('uas')).toBe('UAS');
    expect(formatDispensasiTarget('sesi')).toBe('Presensi Sesi');
    expect(formatDispensasiJenis('sakit')).toBe('Sakit');
    expect(formatAcademyCategory('BUSINESS_MGMT')).toBe('Bisnis & Manajemen');
    expect(formatTargetAudience('ALL')).toBe('Mahasiswa & Umum');
  });

  it('StudentKrsPage: meminta konfirmasi 2-klik sebelum Batalkan Draft & menampilkan peringatan partial error', async () => {
    mockStudentApi.listKelas.mockResolvedValue({ data: [] });
    mockStudentApi.getMyKrs.mockResolvedValue({
      data: [
        {
          id: 'krs-1',
          status: 'draft',
          jenisPengambilan: 'REGULER',
          registrationTx: { orderId: 'ORD-01', status: 'pending' },
          kelas: {
            id: 'kelas-1',
            namaKelas: 'A',
            hari: 'Senin',
            jamMulai: '08:00',
            jamSelesai: '10:00',
            metodePembelajaran: 'tuton',
            mataKuliah: { kodeMk: 'EKMA4111', namaMk: 'Pengantar Bisnis', sks: 3 },
            tahunAkademik: { nama: '2025/2026 Genap' },
            dosen: { user: { namaLengkap: 'Dr. Budi' } },
          },
        },
      ],
    });
    mockStudentApi.getStudentBillingSummary.mockRejectedValue(new Error('Ringkasan tagihan timeout'));
    mockStudentApi.getKrsWorkspace.mockResolvedValue({ data: null });
    mockStudentApi.dropDraftKrs.mockResolvedValue({ data: { ok: true } });

    render(
      <MemoryRouter>
        <StudentKrsPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Sebagian data pendukung belum dapat dimuat/i)).toBeTruthy();
    });
    expect(screen.getByText(/Ringkasan tagihan timeout/i)).toBeTruthy();
    expect(screen.getByText('Reguler Non-Paket')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Batalkan Draft/i }));
    expect(mockStudentApi.dropDraftKrs).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /^Ya, Batalkan$/i }));
    await waitFor(() => {
      expect(mockStudentApi.dropDraftKrs).toHaveBeenCalledWith('krs-1');
    });
  });

  it('ExamRunnerPage: meminta konfirmasi 2-klik sebelum mengumpulkan ujian', async () => {
    mockStudentApi.startExamAttempt.mockResolvedValue({
      data: {
        attempt: {
          id: 'att-1',
          status: 'in_progress',
          startedAt: new Date().toISOString(),
          expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
        },
        exam: {
          id: 'exam-1',
          judul: 'UAS Ekonomi',
          jenis: 'uas',
          durasiMenit: 60,
          kelasId: 'kelas-1',
        },
        questions: [
          {
            id: 'soal-1',
            urutan: 1,
            tipe: 'pg',
            bobot_poin: 100,
            pertanyaan: 'Apa itu inflasi?',
            opsi_json: { a: 'Kenaikan harga umum', b: 'Penurunan harga' },
          },
        ],
        savedAnswers: {},
      },
    });
    mockStudentApi.submitExamAttempt.mockResolvedValue({
      data: { status: 'submitted', skorAkhir: '90' },
    });

    render(
      <MemoryRouter initialEntries={['/elearning/ujian/exam-1']}>
        <Routes>
          <Route path="/elearning/ujian/:examId" element={<ExamRunnerPage />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Apa itu inflasi?')).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /Selesaikan & Kumpulkan Ujian/i }));
    expect(mockStudentApi.submitExamAttempt).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /Ya, Kumpulkan Ujian/i }));
    await waitFor(() => {
      expect(mockStudentApi.submitExamAttempt).toHaveBeenCalledWith('att-1');
    });
  });

  it('StudentBillingPage: menampilkan empty-state pencarian bila query tidak cocok', async () => {
    mockStudentApi.getStudentBillingSummary.mockResolvedValue({
      data: {
        paidTotal: 1500000,
        pendingTotal: 0,
        sppBills: [],
        transactions: [
          {
            id: 'tx-1',
            orderId: 'INV-2026-001',
            itemType: 'spp',
            billingTitle: 'SPP Semester 1',
            amount: 1500000,
            status: 'paid',
            createdAt: new Date().toISOString(),
          },
        ],
      },
    });

    render(
      <MemoryRouter>
        <StudentBillingPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('SPP Semester 1')).toBeTruthy();
    });

    const searchInput = screen.getByPlaceholderText(/Cari nomor billing atau keterangan/i);
    fireEvent.change(searchInput, { target: { value: 'TIDAK-ADA-999' } });

    expect(
      screen.getByText(/Tidak ada data billing pada kategori ini/i)
    ).toBeTruthy();
  });

  it('StudentDispensasiSection: membuka modal & mengunci tombol submit saat pengiriman berlangsung', async () => {
    let resolveSubmit!: (val: { data: Record<string, unknown> }) => void;
    mockStudentApi.createDispensation.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSubmit = resolve;
        })
    );
    mockStudentApi.uploadDispensationFile.mockResolvedValue({
      data: { file_url: 'https://cdn.local/surat-izin.pdf' },
    });
    mockStudentApi.listMyDispensations.mockResolvedValue({ data: [] });

    render(
      <MemoryRouter>
        <StudentDispensasiSection />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /Ajukan Izin \/ Dispensasi/i }));
    const selects = document.querySelectorAll('select');
    fireEvent.change(selects[selects.length - 1], {
      target: { value: '33333333-3333-4333-8333-333333333333' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Jelaskan alasan izin\/dispensasi/i), {
      target: { value: 'Sedang dirawat inap dan melampirkan surat keterangan dokter.' },
    });

    const dispFileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(dispFileInput, {
      target: { files: [new File(['bukti'], 'surat.pdf', { type: 'application/pdf' })] },
    });
    await waitFor(() => {
      expect(screen.getByText(/surat-izin\.pdf/i)).toBeTruthy();
    });

    const submitBtn = screen.getByRole('button', { name: /Kirim Pengajuan Izin/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect((screen.getByRole('button', { name: /Mengirim\.\.\./i }) as HTMLButtonElement).disabled).toBe(
        true
      );
    });
    expect(mockStudentApi.createDispensation).toHaveBeenCalledTimes(1);

    resolveSubmit({ data: {} });
  });

  it('StudentTugasSection: mengunci submit tugas & menampilkan error saat unduh lampiran gagal', async () => {
    mockDownloadAuthenticatedFile.mockRejectedValue(new Error('Berkas tidak ditemukan di server'));
    mockStudentApi.uploadTugasFile.mockResolvedValue({
      data: { file_url: 'https://cdn.local/jawaban.pdf', sha256: 'a'.repeat(64) },
    });
    mockStudentApi.listMyTugasSubmissions?.mockResolvedValue?.({ data: [] });
    let resolveSubmitTugas!: (val: { data: Record<string, unknown> }) => void;
    mockStudentApi.submitTugas.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSubmitTugas = resolve;
        })
    );

    const { container } = render(
      <MemoryRouter>
        <StudentTugasSection />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /Unduh Lampiran Soal/i }));
    await waitFor(() => {
      expect(mockClassContext.setError).toHaveBeenCalledWith('Berkas tidak ditemukan di server');
    });

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['isi jawaban'], 'jawaban.pdf', { type: 'application/pdf' });
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Kumpulkan Sekarang/i })).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: /Kumpulkan Sekarang/i }));

    await waitFor(() => {
      expect((screen.getByRole('button', { name: /Mengirim\.\.\./i }) as HTMLButtonElement).disabled).toBe(
        true
      );
    });
    expect(mockStudentApi.submitTugas).toHaveBeenCalledTimes(1);

    resolveSubmitTugas({ data: {} });
  });

  it('StudentSubModulList: merender sub-modul, badge tipe materi, materi tambahan, dan status terkunci', () => {
    const mockOpen = vi.fn().mockResolvedValue(undefined);
    render(
      <StudentSubModulList
        sesi={
          {
            id: 'sesi-1',
            pertemuanKe: 1,
            judul: 'Sesi 1',
            deskripsi: null,
            deliveryMode: 'ONLINE_ASYNC',
            unlockAt: null,
            lockAt: null,
            subModuls: [
              {
                id: 'sm-1',
                sesiId: 'sesi-1',
                judul: 'Konsep Dasar Ekonomi',
                deskripsi: 'Ringkasan sub-modul 1',
                urutan: 1,
                bahanAjars: [
                  {
                    id: 'b-1',
                    judul: 'Modul PDF 1',
                    tipe: 'pdf',
                    fileUrl: '/api/v1/storage/files/m1.pdf',
                    subModulId: 'sm-1',
                    isLibraryMaster: false,
                  },
                ],
              },
            ],
            bahanAjars: [
              {
                id: 'b-2',
                judul: 'Lampiran Lepas',
                tipe: 'slide',
                fileUrl: '/api/v1/storage/files/m2.pdf',
                subModulId: null,
                isLibraryMaster: false,
              },
            ],
          } as never
        }
        accessedSet={new Set(['b-1'])}
        materialsLocked={true}
        onOpenMaterial={mockOpen}
      />
    );

    expect(screen.getByText('Konsep Dasar Ekonomi')).toBeTruthy();
    expect(screen.getByText('Ringkasan sub-modul 1')).toBeTruthy();
    expect(screen.getByText('Modul PDF')).toBeTruthy();
    expect(screen.getByText(/Materi Tambahan Sesi \(1\)/i)).toBeTruthy();
    expect(screen.getByText(/Catat presensi sesi ini terlebih dahulu/i)).toBeTruthy();
  });

  it('StudentMateriSection: menampilkan sub-modul per sesi & membuka VideoPlayerModal saat video diklik', async () => {
    mockStudentApi.listRbv.mockResolvedValue({ data: [] });
    mockStudentApi.trackBahanAjarAccess.mockResolvedValue({ data: { ok: true } });

    mockClassContext.sesiList = [
      {
        id: 'sesi-1',
        pertemuanKe: 1,
        judul: 'Manajemen Strategis',
        subModuls: [
          {
            id: 'sm-1',
            sesiId: 'sesi-1',
            judul: 'Kerangka Manajemen',
            deskripsi: 'Pengantar sub-modul',
            urutan: 1,
            bahanAjars: [
              {
                id: 'vid-1',
                judul: 'Video Pengantar Strategi',
                tipe: 'video',
                fileUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
                subModulId: 'sm-1',
                isLibraryMaster: false,
              },
            ],
          },
        ],
        bahanAjars: [],
        student_progress: {
          presensi_status: 'hadir',
          presensi_done: true,
          accessed_material_ids: [],
          replied_discussion_ids: [],
          submitted_tugas_ids: [],
          attempted_exam_ids: [],
          gate_status: { materials_unlocked: true, forum_unlocked: true, reason: null },
        },
      } as never,
    ];

    render(
      <MemoryRouter>
        <StudentMateriSection />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Materi & Sub-Modul per Sesi \(1\)/i)).toBeTruthy();
    });
    expect(screen.getByText('Kerangka Manajemen')).toBeTruthy();
    expect(screen.getByText('Video Pembelajaran')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Video Pengantar Strategi/i }));
    await waitFor(() => {
      expect(mockStudentApi.trackBahanAjarAccess).toHaveBeenCalledWith('vid-1');
    });
    await waitFor(() => {
      expect(screen.getByTitle('Video Pengantar Strategi')).toBeTruthy();
    });
  });

  it('StudentTanyaAiSection: mendukung thread chat AI, quick-prompt, sitasi, dan reset percakapan', async () => {
    const bahanUuid = '44444444-4444-4444-8444-444444444444';
    mockStudentApi.listRbv.mockResolvedValue({
      data: [{ id: bahanUuid, judul: 'Modul Akuntansi Biaya', tipe: 'pdf', fileUrl: '/m.pdf' }],
    });
    mockStudentApi.askAiStudyAssistant.mockResolvedValue({
      data: {
        answer: 'Ringkasan utama: biaya tetap tidak berubah terhadap volume produksi.',
        citations: [{ title: 'Modul Akuntansi Biaya', source: 'RBV (pdf)' }],
      },
    });

    render(
      <MemoryRouter initialEntries={[`/elearning/kelas/11111111-1111-4111-8111-111111111111/tanya-ai?bahanId=${bahanUuid}`]}>
        <StudentTanyaAiSection />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Modul Akuntansi Biaya \(Modul PDF\)/i)).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /Ringkas poin utama materi ini/i }));

    await waitFor(() => {
      expect(mockStudentApi.askAiStudyAssistant).toHaveBeenCalledWith({
        kelas_id: '11111111-1111-4111-8111-111111111111',
        bahan_ajar_id: bahanUuid,
        prompt: 'Ringkas poin utama materi ini',
      });
    });

    await waitFor(() => {
      expect(screen.getByText(/biaya tetap tidak berubah/i)).toBeTruthy();
    });
    expect(screen.getByText(/Modul Akuntansi Biaya • RBV \(pdf\)/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Percakapan Baru/i }));
    expect(screen.queryByText(/biaya tetap tidak berubah/i)).toBeNull();
  });

  it('StudentPresensiModal: mengambil koordinat GPS, mengunggah foto selfie & mengirim payload presensi', async () => {
    const getCurrentPosition = vi.fn((success: (pos: GeolocationPosition) => void) => {
      success({
        coords: { latitude: -0.9035, longitude: 100.3519, accuracy: 18 } as GeolocationCoordinates,
        timestamp: Date.now(),
        toJSON: () => ({}),
      });
    });
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition },
    });

    mockStudentApi.uploadPresensiSelfie.mockResolvedValue({
      data: { file_url: '/api/v1/storage/files/presensi/selfie-1.jpg', sha256: 'a'.repeat(64) },
    });
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    const { container } = render(
      <StudentPresensiModal
        open={true}
        sesi={{ id: 'sesi-1', pertemuanKe: 1, judul: 'Kuliah Perdana' } as never}
        requireSelfie={true}
        requireLocation={true}
        initialPin=""
        submitting={false}
        onClose={vi.fn()}
        onSubmit={onSubmit}
      />
    );

    await waitFor(() => {
      expect(screen.getByText(/-0\.9035, 100\.3519/i)).toBeTruthy();
    });

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, {
      target: { files: [new File(['img'], 'selfie.jpg', { type: 'image/jpeg' })] },
    });

    await waitFor(() => {
      expect(screen.getByAltText('Preview selfie presensi')).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /Kirim Presensi/i }));
    await waitFor(() => {
      expect(mockStudentApi.uploadPresensiSelfie).toHaveBeenCalledTimes(1);
      expect(onSubmit).toHaveBeenCalledWith({
        sesiId: 'sesi-1',
        latitude: -0.9035,
        longitude: 100.3519,
        location_accuracy_m: 18,
        selfie_url: '/api/v1/storage/files/presensi/selfie-1.jpg',
      });
    });
  });

  it('LecturerAttendanceRosterCard: menampilkan tombol Lihat Bukti & detail koordinat pada modal', () => {
    render(
      <LecturerAttendanceRosterCard
        loading={false}
        bulkUploading={false}
        onDownloadCsvTemplate={vi.fn()}
        onUploadCsv={vi.fn()}
        onManualStatus={vi.fn()}
        rosterData={{
          sesi: {
            id: 'sesi-1',
            kelasId: 'kelas-1',
            pertemuanKe: 1,
            judul: 'Sesi 1',
            deliveryMode: 'OFFLINE_CAMPUS',
            unlockAt: null,
            lockAt: null,
            attendancePin: null,
            bapSummary: null,
            bapRecordedAt: null,
          },
          roster: [
            {
              mahasiswa_id: 'm1',
              nim: '2611001',
              nama_lengkap: 'Aulia Putri',
              email: 'aulia@stiepi.ac.id',
              presensi: {
                id: 'p1',
                status: 'hadir',
                sumber: 'akses_materi',
                lateMinutes: 0,
                latitude: -0.9035,
                longitude: 100.3519,
                locationAccuracyM: 15,
                distanceFromCampusM: 42,
                selfieUrl: '/api/v1/storage/files/presensi/selfie-1.jpg',
                recordedAt: new Date().toISOString(),
              },
            },
          ],
        }}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Lihat Bukti/i }));
    expect(screen.getByText(/Bukti Presensi — Aulia Putri/i)).toBeTruthy();
    expect(screen.getByText(/42 meter/i)).toBeTruthy();
  });
});
