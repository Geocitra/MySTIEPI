import type {
  ControlSesiAttendanceInput,
  CreateAnnouncementInput,
  CreateBahanAjarInput,
  CreateBankSoalInput,
  CreateDiscussionInput,
  CreateExamInput,
  CreateLiveSessionInput,
  CreateSesiKuliahInput,
  CreateTugasInput,
  GradeAssessorAttemptInput,
  GradeTugasInput,
  PraAsesmenStatus,
  PresensiStatus,
  RecordTrainingAttendanceInput,
  ReviewDispensasiInput,
  ReviewPraAsesmenInput,
  SaveBapInput,
  SendChatMessageInput,
  UpsertNilaiAkhirInput,
} from '@mystiepi/shared';
import { apiRequest, type SkemaSertifikasiItem } from './api';
import type {
  AnnouncementItem,
  ChatMessageItem,
  DiscussionRoomItem,
  DispensationItem,
  ExamItem,
  KelasKuliahItem,
  LiveSessionItem,
  SesiKuliahItem,
  TugasItem,
} from './studentApi';

export interface ClassEnrollmentItem {
  id: string;
  status: 'draft' | 'approved' | 'dropped';
  mahasiswa: {
    id: string;
    nim: string;
    user: { namaLengkap: string; email: string };
  };
  nilaiAkhir?: {
    id: string;
    skorPresensi: string;
    skorTugas: string;
    skorUts: string;
    skorUas: string;
    skorTotal: string;
    nilaiHuruf: string;
    isFinalized: boolean;
  } | null;
}

export interface TugasSubmissionAdminItem {
  id: string;
  fileUrl: string;
  fileHash: string;
  submittedAt: string;
  isLate: boolean;
  status: 'submitted' | 'graded' | 'revision_needed';
  nilai: string | null;
  feedbackDosen: string | null;
  mahasiswa: {
    id: string;
    nim: string;
    user: { namaLengkap: string };
  };
}

export interface ClassDispensationItem extends DispensationItem {
  targetType: 'sesi' | 'tugas' | 'exam';
  jenis: 'sakit' | 'izin' | 'dinas_kerja';
  buktiUrl: string;
  mahasiswa?: {
    nim: string;
    user: { namaLengkap: string };
  };
}

export interface SuggestedGradesResult {
  skor_presensi: number;
  skor_tugas: number;
  skor_uts: number;
  skor_uas: number;
}

export interface SesiAttendanceRosterResult {
  sesi: {
    id: string;
    kelasId: string;
    pertemuanKe: number;
    judul: string;
    deliveryMode: 'ONLINE_ASYNC' | 'ONLINE_SYNC' | 'OFFLINE_CAMPUS';
    unlockAt: string | null;
    lockAt: string | null;
    attendancePin: string | null;
    bapSummary: string | null;
    bapRecordedAt: string | null;
  };
  roster: Array<{
    mahasiswa_id: string;
    nim: string;
    nama_lengkap: string;
    email: string;
    presensi: {
      id: string;
      status: PresensiStatus;
      sumber: string;
      lateMinutes: number;
      recordedAt: string;
    } | null;
  }>;
}

export interface AdviseeItem {
  id: string;
  nim: string;
  angkatan: number;
  statusAkademik: string;
  user: { namaLengkap: string; email: string };
  prodi: { kodeProdi: string; namaProdi: string; jenjang: string };
  enrollments: Array<{
    id: string;
    status: 'draft' | 'approved' | 'dropped';
    enrolledAt: string;
    kelas: {
      id: string;
      namaKelas: string;
      mataKuliah: { kodeMk: string; namaMk: string; sks: number };
      tahunAkademik: { kode: string; nama: string; isActive: boolean };
    };
  }>;
}

export interface SkemaEnrollmentItem {
  id: string;
  status: string;
  praAsesmenStatus?: PraAsesmenStatus;
  portfolioUrl?: string | null;
  selfAssessmentNotes?: string | null;
  praAsesmenNote?: string | null;
  praAsesmenVerifiedAt?: string | null;
  createdAt: string;
  user: {
    id: string;
    namaLengkap: string;
    email: string;
    primaryRole: string;
    mahasiswaProfile?: { nim: string } | null;
  };
  trainingAttendance?: {
    id: string;
    status: string;
    notes: string | null;
    verifiedAt: string | null;
  } | null;
}

export interface ExamAttemptAdminItem {
  id: string;
  attemptNo: number;
  status: string;
  skorAkhir: string | null;
  isPassed: boolean | null;
  catatanAsesor: string | null;
  submittedAt: string | null;
  user: {
    id: string;
    namaLengkap: string;
    email: string;
    mahasiswaProfile?: { nim: string } | null;
  };
  certificate?: {
    id: string;
    nomorSertifikat: string;
    status: string;
  } | null;
}

export interface AssessorSkemaItem extends SkemaSertifikasiItem {
  _count?: {
    enrollments: number;
    exams: number;
  };
}

export interface AssessorOverviewResponse {
  assigned_skemas: number;
  training_skemas: number;
  lsp_skemas: number;
  pending_pra_asesmen: number;
  pending_uji_reviews: number;
}

export interface ExamAttemptReviewDetail {
  attempt: {
    id: string;
    attemptNo: number;
    status: string;
    skorAkhir: string | null;
    isPassed: boolean | null;
    catatanAsesor: string | null;
    tabSwitchCount: number;
    submittedAt: string | null;
    user: {
      id: string;
      namaLengkap: string;
      email: string;
      mahasiswaProfile?: { nim: string } | null;
    };
    certificate?: {
      id: string;
      nomorSertifikat: string;
      status: string;
    } | null;
  };
  exam: {
    id: string;
    judul: string;
    jenis: string;
    passingGrade: string | number;
  };
  scoring_summary: {
    earned_pg_points: number;
    total_points: number;
    manual_points_pool: number;
    has_manual_questions: boolean;
  };
  items: Array<{
    soal_id: string;
    tipe: 'pg' | 'esai' | 'studi_kasus';
    pertanyaan: string;
    opsi_json: Record<string, string> | null;
    kunci_jawaban: string;
    bobot_poin: number;
    jawaban_peserta: string;
  }>;
}

export const lecturerApi = {
  // Kelas & Enrollments
  listKelas: () => apiRequest<KelasKuliahItem[]>('/academic/kelas', { auth: true }),
  listEnrollmentsByKelas: (kelasId: string) =>
    apiRequest<ClassEnrollmentItem[]>(`/academic/kelas/${kelasId}/enrollments`, { auth: true }),
  listAdvisees: () => apiRequest<AdviseeItem[]>('/academic/pa/advisees', { auth: true }),
  updateKrsStatus: (enrollmentId: string, status: 'approved' | 'dropped') =>
    apiRequest<unknown>(`/academic/krs/${enrollmentId}/status`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify({ status }),
    }),

  // Sesi & Bahan Ajar RBV
  listSesiByKelas: (kelasId: string) =>
    apiRequest<SesiKuliahItem[]>(`/learning/kelas/${kelasId}/sesi`, { auth: true }),
  createSesi: (kelasId: string, payload: CreateSesiKuliahInput) =>
    apiRequest<SesiKuliahItem>(`/learning/kelas/${kelasId}/sesi`, {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  getSesiPresensiRoster: (sesiId: string) =>
    apiRequest<SesiAttendanceRosterResult>(`/learning/sesi/${sesiId}/presensi`, { auth: true }),
  controlSesiAttendance: (sesiId: string, payload: ControlSesiAttendanceInput) =>
    apiRequest<{ marked_alpha_count: number }>(`/learning/sesi/${sesiId}/attendance-control`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),
  saveSesiBap: (sesiId: string, payload: SaveBapInput) =>
    apiRequest<unknown>(`/learning/sesi/${sesiId}/bap`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),
  recordPresensiManual: (
    kelasId: string,
    payload: { sesi_id: string; mahasiswa_id: string; status: PresensiStatus }
  ) =>
    apiRequest<unknown>(`/learning/kelas/${kelasId}/presensi`, {
      method: 'POST',
      auth: true,
      body: JSON.stringify({ ...payload, sumber: 'manual_dosen' }),
    }),
  listLiveSessions: (kelasId: string) =>
    apiRequest<LiveSessionItem[]>(`/live-sessions/kelas/${kelasId}`, { auth: true }),
  createLiveSession: (kelasId: string, payload: CreateLiveSessionInput) =>
    apiRequest<LiveSessionItem>(`/live-sessions/kelas/${kelasId}`, {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  endLiveSession: (sessionId: string) =>
    apiRequest<unknown>(`/live-sessions/${sessionId}/end`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify({}),
    }),

  // Diskusi & Pengumuman Kelas
  listDiscussionsByKelas: (kelasId: string) =>
    apiRequest<DiscussionRoomItem[]>(`/communication/kelas/${kelasId}/discussions`, { auth: true }),
  createDiscussion: (kelasId: string, payload: CreateDiscussionInput) =>
    apiRequest<DiscussionRoomItem>(`/communication/kelas/${kelasId}/discussions`, {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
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
  listAnnouncements: (kelasId: string) =>
    apiRequest<AnnouncementItem[]>(
      `/academic/announcements?kelas_id=${encodeURIComponent(kelasId)}`,
      { auth: true }
    ),
  createAnnouncement: (payload: CreateAnnouncementInput) =>
    apiRequest<AnnouncementItem>('/academic/announcements', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  uploadBahanAjarFile: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiRequest<{ file_url: string; sha256: string }>('/storage/upload/bahan-ajar', {
      method: 'POST',
      auth: true,
      body: fd,
    });
  },
  createBahanAjar: (payload: CreateBahanAjarInput) =>
    apiRequest<unknown>('/learning/bahan-ajar', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),

  // Tugas & Submissions
  listTugasByKelas: (kelasId: string) =>
    apiRequest<TugasItem[]>(`/learning/kelas/${kelasId}/tugas`, { auth: true }),
  uploadTugasAttachment: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiRequest<{ file_url: string; sha256: string }>('/storage/upload/tugas', {
      method: 'POST',
      auth: true,
      body: fd,
    });
  },
  createTugas: (kelasId: string, payload: CreateTugasInput) =>
    apiRequest<TugasItem>(`/learning/kelas/${kelasId}/tugas`, {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  listSubmissionsByTugas: (tugasId: string) =>
    apiRequest<TugasSubmissionAdminItem[]>(`/learning/tugas/${tugasId}/submissions`, {
      auth: true,
    }),
  gradeSubmission: (submissionId: string, payload: GradeTugasInput) =>
    apiRequest<unknown>(`/learning/submissions/${submissionId}/grade`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),

  // Dispensasi Kelas
  listDispensationsByKelas: (kelasId: string) =>
    apiRequest<ClassDispensationItem[]>(`/dispensations/kelas/${kelasId}`, { auth: true }),
  reviewDispensation: (dispensationId: string, payload: ReviewDispensasiInput) =>
    apiRequest<unknown>(`/dispensations/${dispensationId}/review`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),

  // Gradebook
  getSuggestedGrades: (enrollmentId: string) =>
    apiRequest<SuggestedGradesResult>(`/grading/enrollments/${enrollmentId}/suggested`, {
      auth: true,
    }),
  upsertNilaiAkhir: (enrollmentId: string, payload: UpsertNilaiAkhirInput) =>
    apiRequest<{ id: string }>(`/grading/enrollments/${enrollmentId}/nilai`, {
      method: 'PUT',
      auth: true,
      body: JSON.stringify(payload),
    }),
  finalizeNilaiAkhir: (nilaiId: string) =>
    apiRequest<unknown>(`/grading/nilai/${nilaiId}/finalize`, {
      method: 'PATCH',
      auth: true,
    }),

  // Instruktur & Asesor LSP
  listPublishedSkemas: () => apiRequest<SkemaSertifikasiItem[]>('/certifications/skemas', { auth: true }),
  listMyAssessorSkemas: () =>
    apiRequest<AssessorSkemaItem[]>('/certifications/assessor/skemas/me', { auth: true }),
  getAssessorOverview: () =>
    apiRequest<AssessorOverviewResponse>('/certifications/assessor/overview', { auth: true }),
  reviewPraAsesmen: (enrollmentId: string, payload: ReviewPraAsesmenInput) =>
    apiRequest<unknown>(`/certifications/enrollments/${enrollmentId}/pra-asesmen/review`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),
  getExamAttemptReviewDetail: (attemptId: string) =>
    apiRequest<ExamAttemptReviewDetail>(`/exams/attempts/${attemptId}/review-detail`, {
      auth: true,
    }),
  listSkemaEnrollments: (skemaId: string) =>
    apiRequest<SkemaEnrollmentItem[]>(`/certifications/skemas/${skemaId}/enrollments`, {
      auth: true,
    }),
  recordTrainingAttendance: (enrollmentId: string, payload: RecordTrainingAttendanceInput) =>
    apiRequest<unknown>(`/certifications/enrollments/${enrollmentId}/attendance`, {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  listExamsBySkema: (skemaId: string) =>
    apiRequest<ExamItem[]>(`/exams/skema/${skemaId}`, { auth: true }),
  listExamsByKelas: (kelasId: string) =>
    apiRequest<ExamItem[]>(`/exams/kelas/${kelasId}`, { auth: true }),
  createBankSoal: (payload: CreateBankSoalInput) =>
    apiRequest<{ id: string }>('/exams/bank-soal', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  createExam: (payload: CreateExamInput) =>
    apiRequest<ExamItem>('/exams', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  listExamAttempts: (examId: string) =>
    apiRequest<ExamAttemptAdminItem[]>(`/exams/${examId}/attempts`, { auth: true }),
  reviewAssessorAttempt: (attemptId: string, payload: GradeAssessorAttemptInput) =>
    apiRequest<unknown>(`/exams/attempts/${attemptId}/review`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),
  issueCertificate: (attemptId: string) =>
    apiRequest<{ nomorSertifikat: string }>(`/certifications/attempts/${attemptId}/issue`, {
      method: 'POST',
      auth: true,
    }),
};
