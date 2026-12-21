import type {
  BatchScoreForumInput,
  BulkImportPresensiInput,
  ControlSesiAttendanceInput,
  CreateAnnouncementInput,
  CreateBahanAjarInput,
  CreateBankSoalInput,
  CreateDiscussionInput,
  CreateExamInput,
  CreateLiveSessionInput,
  CreateSesiKuliahInput,
  CreateSubModulInput,
  CreateTugasInput,
  GradeAssessorAttemptInput,
  GradeTugasInput,
  InitTutonTemplateInput,
  PresensiStatus,
  RecordTrainingAttendanceInput,
  RescheduleSesiKuliahInput,
  ReviewDispensasiInput,
  ReviewPraAsesmenInput,
  SaveBapInput,
  SendChatMessageInput,
  UpdateDiscussionInput,
  UpdateBahanAjarInput,
  UpdateSesiKuliahInput,
  UpdateSubModulInput,
  UpsertNilaiAkhirInput,
} from '@mystiepi/shared';
import { apiRequest } from '../api';
import type {
  AnnouncementItem,
  ChatMessageItem,
  DiscussionRoomItem,
  ExamItem,
  KelasKuliahItem,
  LiveSessionItem,
  SesiKuliahItem,
  TugasItem,
} from '../studentApi';
import type {
  AdviseeItem,
  AssessorOverviewResponse,
  AssessorSkemaItem,
  ClassDispensationItem,
  ClassEnrollmentItem,
  DiscussionGradingParticipantsResponse,
  DosenOverviewResponse,
  ExamAttemptAdminItem,
  ExamAttemptReviewDetail,
  KelasAttendanceMatrixResult,
  LecturerBankSoalItem,
  SesiAttendanceRosterResult,
  SkemaEnrollmentItem,
  SuggestedGradesResult,
  TugasSubmissionAdminItem,
  TutorFeedbackLecturerSummary,
} from './types';

export const lecturerApi = {
  // Kelas & Enrollments
  getDosenOverview: () =>
    apiRequest<DosenOverviewResponse>('/academic/dosen/overview', { auth: true }),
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
  initTutonTemplate: (kelasId: string, payload?: Partial<InitTutonTemplateInput>) =>
    apiRequest<{
      created_sessions_count: number;
      existing_sessions_count: number;
      created_discussions_count: number;
    }>(`/learning/kelas/${kelasId}/init-tuton-template`, {
      method: 'POST',
      auth: true,
      body: JSON.stringify({
        include_pendahuluan: payload?.include_pendahuluan ?? true,
        delivery_mode: payload?.delivery_mode ?? 'ONLINE_ASYNC',
      }),
    }),
  updateSesi: (sesiId: string, payload: UpdateSesiKuliahInput) =>
    apiRequest<SesiKuliahItem>(`/learning/sesi/${sesiId}`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),
  deleteSesi: (sesiId: string) =>
    apiRequest<{ deleted_id: string }>(`/learning/sesi/${sesiId}`, {
      method: 'DELETE',
      auth: true,
    }),
  rescheduleSesi: (sesiId: string, payload: RescheduleSesiKuliahInput) =>
    apiRequest<{ sesi: SesiKuliahItem; cleared_presensi_count: number }>(
      `/learning/sesi/${sesiId}/reschedule`,
      {
        method: 'POST',
        auth: true,
        body: JSON.stringify(payload),
      }
    ),
  getSesiPresensiRoster: (sesiId: string) =>
    apiRequest<SesiAttendanceRosterResult>(`/learning/sesi/${sesiId}/presensi`, { auth: true }),
  getKelasPresensiMatrix: (kelasId: string) =>
    apiRequest<KelasAttendanceMatrixResult>(`/learning/kelas/${kelasId}/presensi-matrix`, {
      auth: true,
    }),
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
    payload: { sesi_id: string; mahasiswa_id: string; status: PresensiStatus; override_reason?: string }
  ) =>
    apiRequest<unknown>(`/learning/kelas/${kelasId}/presensi`, {
      method: 'POST',
      auth: true,
      body: JSON.stringify({ ...payload, sumber: 'manual_dosen' }),
    }),
  bulkImportPresensi: (sesiId: string, payload: BulkImportPresensiInput) =>
    apiRequest<{
      total: number;
      imported_count: number;
      error_count: number;
      errors: Array<{ row_index: number; nim: string; reason: string }>;
    }>(`/learning/sesi/${sesiId}/presensi/bulk`, {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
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
  updateDiscussion: (discussionId: string, payload: UpdateDiscussionInput) =>
    apiRequest<DiscussionRoomItem>(`/communication/discussions/${discussionId}`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),
  getDiscussionScores: (kelasId: string, discussionId: string) =>
    apiRequest<DiscussionGradingParticipantsResponse>(
      `/grading/kelas/${kelasId}/discussions/${discussionId}/scores`,
      { auth: true }
    ),
  saveDiscussionScores: (kelasId: string, discussionId: string, payload: BatchScoreForumInput) =>
    apiRequest<{ scored_count: number }>(
      `/grading/kelas/${kelasId}/discussions/${discussionId}/scores`,
      { method: 'PUT', auth: true, body: JSON.stringify(payload) }
    ),
  getTutorFeedbackSummary: (kelasId: string) =>
    apiRequest<TutorFeedbackLecturerSummary>(`/learning/kelas/${kelasId}/tutor-feedback`, {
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
  updateBahanAjar: (bahanId: string, payload: UpdateBahanAjarInput) =>
    apiRequest<unknown>(`/learning/bahan-ajar/${bahanId}`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),
  deleteBahanAjar: (bahanId: string) =>
    apiRequest<{ deleted_id: string }>(`/learning/bahan-ajar/${bahanId}`, {
      method: 'DELETE',
      auth: true,
    }),
  createSubModul: (sesiId: string, payload: CreateSubModulInput) =>
    apiRequest<{ id: string }>(`/learning/sesi/${sesiId}/sub-moduls`, {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  updateSubModul: (subModulId: string, payload: UpdateSubModulInput) =>
    apiRequest<{ id: string }>(`/learning/sub-moduls/${subModulId}`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),
  deleteSubModul: (subModulId: string) =>
    apiRequest<{ deleted_id: string }>(`/learning/sub-moduls/${subModulId}`, {
      method: 'DELETE',
      auth: true,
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
  listBankSoalsByMk: (mataKuliahId: string) =>
    apiRequest<LecturerBankSoalItem[]>(
      `/exams/bank-soal?mata_kuliah_id=${encodeURIComponent(mataKuliahId)}`,
      { auth: true }
    ),
  createBankSoal: (payload: CreateBankSoalInput) =>
    apiRequest<{ id: string }>('/exams/bank-soal', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  deleteBankSoal: (soalId: string) =>
    apiRequest<{ deleted: boolean; archived: boolean }>(`/exams/bank-soal/${soalId}`, {
      method: 'DELETE',
      auth: true,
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
