import type {
  AiStudyQueryInput,
  CreateDispensasiInput,
  EnrollKrsInput,
  PraAsesmenStatus,
  SaveExamAnswerInput,
  SendChatMessageInput,
  SubmitPraAsesmenInput,
  SubmitTugasInput,
} from '@mystiepi/shared';
import { apiRequest, type SkemaSertifikasiItem } from './api';

export interface KelasKuliahItem {
  id: string;
  namaKelas: string;
  kuota: number;
  isActive?: boolean;
  bobotPresensi: number;
  bobotTugas: number;
  bobotUts: number;
  bobotUas: number;
  mataKuliah: {
    id: string;
    kodeMk: string;
    namaMk: string;
    sks: number;
    prodi?: {
      id: string;
      kodeProdi: string;
      namaProdi: string;
      jenjang: string;
    } | null;
  };
  tahunAkademik: { id: string; kode: string; nama: string };
  dosen: {
    id: string;
    nidn: string;
    user: { namaLengkap: string };
  };
  _count?: { enrollments: number };
}

export interface KrsEnrollmentItem {
  id: string;
  status: 'draft' | 'approved' | 'dropped';
  enrolledAt: string;
  tutonActivatedAt?: string | null;
  kelas: KelasKuliahItem;
}

export interface StudentBillingSummary {
  active_bill_total: number;
  paid_bill_total: number;
  transactions: Array<{
    id: string;
    orderId: string;
    itemType: string;
    itemId: string;
    billingTitle?: string | null;
    dueDate?: string | null;
    amount: string;
    status: string;
    paymentType?: string | null;
    paidAt?: string | null;
    createdAt: string;
    tahunAkademik?: { id: string; kode: string; nama: string } | null;
  }>;
}

export interface SesiKuliahItem {
  id: string;
  pertemuanKe: number;
  judul: string;
  deskripsi: string | null;
  deliveryMode: 'ONLINE_ASYNC' | 'ONLINE_SYNC' | 'OFFLINE_CAMPUS';
  unlockAt: string | null;
  lockAt: string | null;
  requires_pin?: boolean;
  bahanAjars?: Array<{
    id: string;
    judul: string;
    tipe: string;
    fileUrl: string;
    isLibraryMaster: boolean;
  }>;
  tugasList?: Array<{
    id: string;
    judul: string;
    deadlineAt: string;
    allowLate: boolean;
  }>;
}

export interface PresensiSummary {
  kelas_id: string;
  total_sesi: number;
  hadir_count: number;
  terlambat_count?: number;
  izin_sakit_count: number;
  attendance_percent: number;
  policy?: {
    min_attendance_percent: number;
    attendance_open_before_min: number;
    attendance_tolerance_min: number;
  };
  records: Array<{
    id: string;
    sesiId: string;
    status: 'hadir' | 'terlambat' | 'izin' | 'sakit' | 'alpha';
    lateMinutes?: number;
    recordedAt: string;
  }>;
}

export interface TugasItem {
  id: string;
  sesiId?: string | null;
  judul: string;
  instruksi: string;
  lampiranUrl?: string | null;
  deadlineAt: string;
  hardCutoffAt: string | null;
  allowLate: boolean;
}

export interface TugasSubmissionItem {
  id: string;
  tugasId: string;
  fileUrl: string;
  fileHash: string;
  submittedAt: string;
  isLate: boolean;
  status: string;
  nilai: string | null;
  feedbackDosen: string | null;
}

export interface BahanAjarItem {
  id: string;
  judul: string;
  tipe: string;
  fileUrl: string;
  mataKuliah?: { id: string; kodeMk: string; namaMk: string };
}

export interface DispensationItem {
  id: string;
  targetType: 'sesi' | 'tugas' | 'exam';
  targetId: string;
  jenis: 'sakit' | 'izin' | 'dinas_kerja';
  alasan: string;
  status: 'pending' | 'approved' | 'rejected';
  catatanReviewer: string | null;
  createdAt: string;
}

export interface AnnouncementItem {
  id: string;
  judul: string;
  konten: string;
  kelasId: string | null;
  createdAt: string;
}

export interface LiveSessionItem {
  id: string;
  kelasId: string;
  judul: string;
  roomName: string;
  status: 'scheduled' | 'live' | 'ended';
  startedAt: string | null;
  endedAt: string | null;
}

export interface StudentOverviewResponse {
  min_attendance_percent: number;
  upcoming_tasks: Array<{
    id: string;
    kelas_id: string;
    kode_mk: string;
    nama_mk: string;
    judul: string;
    deadline_at: string;
    allow_late: boolean;
  }>;
  upcoming_sessions: Array<{
    id: string;
    kelas_id: string;
    kode_mk: string;
    nama_mk: string;
    pertemuan_ke: number;
    judul: string;
    delivery_mode: 'ONLINE_ASYNC' | 'ONLINE_SYNC' | 'OFFLINE_CAMPUS';
    unlock_at: string | null;
    lock_at: string | null;
    attended: boolean;
  }>;
  exams: Array<{
    id: string;
    kelas_id: string;
    kode_mk: string;
    nama_mk: string;
    sks: number;
    nama_kelas: string;
    judul: string;
    tipe: 'quiz' | 'uts' | 'uas';
    window_start: string;
    window_end: string;
    durasi_menit: number;
    attendance_percent: number;
    eligible_by_attendance: boolean;
    attempt: {
      id: string;
      status: string;
      skor_akhir: string | null;
    } | null;
  }>;
}

export interface DiscussionRoomItem {
  id: string;
  nama: string;
  tipe: string;
}

export interface ChatMessageItem {
  id: string;
  message: string | null;
  attachmentUrl: string | null;
  createdAt: string;
  sender: { id: string; namaLengkap: string; primaryRole: string };
}

export interface ExamItem {
  id: string;
  judul: string;
  jenis: string;
  durasiMenit: number;
  windowStart: string;
  windowEnd: string;
}

export interface ExamAttemptStartResult {
  attempt: {
    id: string;
    examId: string;
    status: string;
    startedAt: string;
    expiresAt: string;
    jawabanJson?: Record<string, string> | null;
    skorAkhir: string | null;
  };
  questions: Array<{
    id: string;
    tipe: 'pg' | 'esai' | 'studi_kasus';
    pertanyaan: string;
    opsi_json: Record<string, string> | null;
    bobot_poin: number;
  }>;
}

export interface FourAssetsSummary {
  asset_1_academic_degree: {
    ipk: number;
    total_sks_lulus: number;
  };
  asset_2_professional_credentials: {
    earned_count: number;
    required_minimum: number;
    is_graduation_requirement_met: boolean;
    certificates: Array<{
      nomor_sertifikat: string;
      nama_skema: string;
      certificate_type: string;
      issued_at: string;
    }>;
  };
}

export interface MyCertificateItem {
  id: string;
  skemaId: string;
  nomorSertifikat: string;
  certificateType: string;
  verificationToken: string;
  status: 'active' | 'revoked';
  issuedAt: string;
  skema: {
    kodeSkema: string;
    namaSkema: string;
    academyCategory: string;
  };
}

export interface MyEnrollmentItem {
  id: string;
  skemaId: string;
  status: 'pending_payment' | 'active' | 'cancelled';
  praAsesmenStatus: PraAsesmenStatus;
  portfolioUrl: string | null;
  selfAssessmentNotes: string | null;
  praAsesmenNote: string | null;
  createdAt: string;
  skema: SkemaSertifikasiItem & {
    exams?: Array<{
      id: string;
      judul: string;
      jenis: string;
      windowStart: string;
      windowEnd: string;
      durasiMenit: number;
    }>;
  };
  trainingAttendance?: {
    id: string;
    status: string;
    notes: string | null;
    verifiedAt: string | null;
  } | null;
  transaction?: {
    id: string;
    orderId: string;
    amount: string | number;
    status: string;
    paymentType?: string | null;
    paidAt?: string | null;
    midtransPayloadJson?: {
      snap_token?: string;
      redirect_url?: string;
    } | null;
  } | null;
}

export interface LkamResult {
  mahasiswa?: {
    nim: string;
    nama_lengkap: string;
    prodi: { kodeProdi: string; namaProdi: string; jenjang: string };
    angkatan: number;
    status_akademik: string;
  };
  summary: {
    ipk: number;
    total_sks_lulus: number;
    total_mk_diambil: number;
  };
  transkrip: Array<{
    kode_mk: string;
    nama_mk: string;
    sks: number;
    tahun_akademik_id?: string;
    tahun_akademik_kode?: string;
    tahun_akademik: string;
    skor_total: number;
    nilai_huruf: string;
    bobot_mutu: number;
    is_lulus: boolean;
  }>;
}

export interface IpsResult {
  mahasiswa: {
    nim: string;
    nama_lengkap: string;
    prodi: { kodeProdi: string; namaProdi: string; jenjang: string };
    angkatan: number;
    status_akademik: string;
  };
  periods: Array<{ id: string; kode: string; nama: string }>;
  selected_period_id: string | null;
  summary: {
    ips: number;
    total_sks_diambil: number;
    total_sks_lulus: number;
    total_mutu: number;
    total_mk_diambil: number;
  };
  grades: LkamResult['transkrip'];
}

export interface AcademicCalendarEventItem {
  id: string;
  tahunAkademikId: string;
  judul: string;
  kategori: 'REGISTRASI' | 'PEMBAYARAN' | 'PERKULIAHAN' | 'UJIAN' | 'YUDISIUM' | 'UMUM';
  tanggalMulai: string;
  tanggalSelesai: string;
  deskripsi: string | null;
}

export interface AcademicCalendarResponse {
  periods: Array<{
    id: string;
    kode: string;
    nama: string;
    isActive: boolean;
    krsStartAt: string;
    krsEndAt: string;
  }>;
  selected_period_id: string | null;
  events: AcademicCalendarEventItem[];
}

export interface StudentScheduleItem {
  enrollment_id: string;
  kelas_id: string;
  nama_kelas: string;
  semester_paket: number;
  masa: string;
  kode_tutor: string;
  nama_tutor: string;
  email_tutor: string;
  kode_mk: string;
  nama_mk: string;
  sks: number;
  metode: string;
  lokasi: string;
  unit_kampus: string;
  tanggal_mulai: string | null;
  hari: string;
  jam: string;
  next_live_session: {
    id: string;
    judul: string;
    roomName: string;
    scheduledAt: string;
    status: string;
  } | null;
  nim: string;
  nama_mahasiswa: string;
}

export interface StudentScheduleResponse {
  mahasiswa: { nim: string; nama_lengkap: string; unit_kampus: string | null };
  periods: Array<{ id: string; kode: string; nama: string; isActive: boolean }>;
  selected_period_id: string | null;
  schedules: StudentScheduleItem[];
}

export const studentApi = {
  // Academic & KRS
  listKelas: () => apiRequest<KelasKuliahItem[]>('/academic/kelas', { auth: true }),
  getMyKrs: () => apiRequest<KrsEnrollmentItem[]>('/academic/krs/me', { auth: true }),
  activateTuton: (enrollmentId: string) =>
    apiRequest<{ id: string; tutonActivatedAt: string }>(
      `/academic/krs/${enrollmentId}/activate-tuton`,
      { method: 'PATCH', auth: true }
    ),
  getStudentBillingSummary: () =>
    apiRequest<StudentBillingSummary>('/billing/student/summary', { auth: true }),
  enrollKrs: (payload: EnrollKrsInput) =>
    apiRequest<KrsEnrollmentItem>('/academic/krs/enroll', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),

  // Learning, Sesi, Presensi, Tugas, RBV
  listSesiByKelas: (kelasId: string) =>
    apiRequest<SesiKuliahItem[]>(`/learning/kelas/${kelasId}/sesi`, { auth: true }),
  getMyPresensi: (kelasId: string) =>
    apiRequest<PresensiSummary>(`/learning/kelas/${kelasId}/presensi/me`, { auth: true }),
  recordPresensi: (kelasId: string, sesiId: string, pin?: string) =>
    apiRequest<unknown>(`/learning/kelas/${kelasId}/presensi`, {
      method: 'POST',
      auth: true,
      body: JSON.stringify({
        sesi_id: sesiId,
        status: 'hadir',
        ...(pin?.trim() ? { pin: pin.trim() } : {}),
      }),
    }),
  listTugasByKelas: (kelasId: string) =>
    apiRequest<TugasItem[]>(`/learning/kelas/${kelasId}/tugas`, { auth: true }),
  getMySubmission: (tugasId: string) =>
    apiRequest<TugasSubmissionItem | null>(`/learning/tugas/${tugasId}/my-submission`, {
      auth: true,
    }).catch(() => null),
  uploadTugasFile: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiRequest<{ file_url: string; sha256: string }>('/storage/upload/tugas', {
      method: 'POST',
      auth: true,
      body: fd,
    });
  },
  submitTugas: (tugasId: string, payload: SubmitTugasInput) =>
    apiRequest<TugasSubmissionItem>(`/learning/tugas/${tugasId}/submit`, {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  listRbv: () => apiRequest<BahanAjarItem[]>('/learning/rbv', { auth: true }),

  // Dispensasi
  listMyDispensations: () =>
    apiRequest<DispensationItem[]>('/dispensations/me', { auth: true }),
  uploadDispensationFile: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiRequest<{ file_url: string; sha256: string }>('/storage/upload/dispensasi', {
      method: 'POST',
      auth: true,
      body: fd,
    });
  },
  createDispensation: (payload: CreateDispensasiInput) =>
    apiRequest<DispensationItem>('/dispensations', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),

  // Diskusi & AI Study Assistant
  listDiscussionsByKelas: (kelasId: string) =>
    apiRequest<DiscussionRoomItem[]>(`/communication/kelas/${kelasId}/discussions`, {
      auth: true,
    }),
  listMessages: (discussionId: string) =>
    apiRequest<ChatMessageItem[]>(`/communication/discussions/${discussionId}/messages`, {
      auth: true,
    }),
  postMessage: (discussionId: string, payload: SendChatMessageInput) =>
    apiRequest<ChatMessageItem>(`/communication/discussions/${discussionId}/messages`, {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  askAiStudyAssistant: (payload: AiStudyQueryInput) =>
    apiRequest<{ answer: string; citations?: unknown[] }>('/ai/study-assistant', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),

  // Ujian
  listExamsByKelas: (kelasId: string) =>
    apiRequest<ExamItem[]>(`/exams/kelas/${kelasId}`, { auth: true }),
  listExamsBySkema: (skemaId: string) =>
    apiRequest<ExamItem[]>(`/exams/skema/${skemaId}`, { auth: true }),
  startExamAttempt: (examId: string) =>
    apiRequest<ExamAttemptStartResult>(`/exams/${examId}/start`, {
      method: 'POST',
      auth: true,
    }),
  saveExamAnswer: (attemptId: string, payload: SaveExamAnswerInput) =>
    apiRequest<unknown>(`/exams/attempts/${attemptId}/answer`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),
  submitExamAttempt: (attemptId: string) =>
    apiRequest<{ status: string; skorAkhir: string | null }>(
      `/exams/attempts/${attemptId}/submit`,
      { method: 'POST', auth: true }
    ),

  // LKAM & Academy (Pelatihan Online/Offline -> LSP)
  getStudentOverview: () =>
    apiRequest<StudentOverviewResponse>('/academic/student/overview', { auth: true }),
  listAnnouncements: (kelasId?: string) =>
    apiRequest<AnnouncementItem[]>(
      `/academic/announcements${kelasId ? `?kelas_id=${encodeURIComponent(kelasId)}` : ''}`,
      { auth: true }
    ),
  listCalendarEvents: (tahunAkademikId?: string) =>
    apiRequest<AcademicCalendarResponse>(
      `/academic/calendar-events${tahunAkademikId ? `?tahun_akademik_id=${encodeURIComponent(tahunAkademikId)}` : ''}`,
      { auth: true }
    ),
  getStudentSchedule: (tahunAkademikId?: string) =>
    apiRequest<StudentScheduleResponse>(
      `/academic/student/schedule${tahunAkademikId ? `?tahun_akademik_id=${encodeURIComponent(tahunAkademikId)}` : ''}`,
      { auth: true }
    ),
  listLiveSessions: (kelasId: string) =>
    apiRequest<LiveSessionItem[]>(`/live-sessions/kelas/${kelasId}`, { auth: true }),
  joinLiveSession: (sessionId: string) =>
    apiRequest<{ token: string; ws_url?: string; room_name?: string }>(
      `/live-sessions/${sessionId}/join`,
      { method: 'POST', auth: true }
    ),
  getMyLkam: () => apiRequest<LkamResult>('/grading/lkam/me', { auth: true }),
  getMyIps: (tahunAkademikId?: string) =>
    apiRequest<IpsResult>(
      `/grading/ips/me${tahunAkademikId ? `?tahun_akademik_id=${encodeURIComponent(tahunAkademikId)}` : ''}`,
      { auth: true }
    ),
  getFourAssetsMe: () =>
    apiRequest<FourAssetsSummary>('/certifications/four-assets/me', { auth: true }),
  listMyCertificates: () =>
    apiRequest<MyCertificateItem[]>('/certifications/me', { auth: true }),
  listMyEnrollments: () =>
    apiRequest<MyEnrollmentItem[]>('/certifications/enrollments/me', { auth: true }),
  submitPraAsesmen: (enrollmentId: string, payload: SubmitPraAsesmenInput) =>
    apiRequest<unknown>(`/certifications/enrollments/${enrollmentId}/pra-asesmen`, {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  listSkemas: (filters?: { program_kind?: string; delivery_mode?: string }) => {
    const params = new URLSearchParams();
    if (filters?.program_kind) params.set('program_kind', filters.program_kind);
    if (filters?.delivery_mode) params.set('delivery_mode', filters.delivery_mode);
    const qs = params.toString();
    return apiRequest<SkemaSertifikasiItem[]>(
      `/certifications/skemas${qs ? `?${qs}` : ''}`,
      { auth: true }
    );
  },
  enrollFreeSkema: (skemaId: string, referralCode?: string) =>
    apiRequest<unknown>('/certifications/enroll', {
      method: 'POST',
      auth: true,
      body: JSON.stringify({
        skema_id: skemaId,
        ...(referralCode?.trim() ? { referral_code: referralCode.trim() } : {}),
      }),
    }),
  checkoutPaidSkema: (skemaId: string, referralCode?: string) =>
    apiRequest<{
      transaction: { id: string; orderId: string; amount: string | number; status: string };
      payment?: {
        mode: 'free' | 'midtrans_snap' | 'manual_or_sandbox';
        snap_token?: string;
        redirect_url?: string;
        sandbox_enabled: boolean;
      };
    }>('/billing/checkout/certification', {
      method: 'POST',
      auth: true,
      body: JSON.stringify({
        skema_id: skemaId,
        ...(referralCode?.trim() ? { referral_code: referralCode.trim() } : {}),
      }),
    }),
};
