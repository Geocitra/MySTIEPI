import type {
  AiStudyQueryInput,
  CreateDispensasiInput,
  EnrollKrsInput,
  SaveExamAnswerInput,
  SendChatMessageInput,
  StudyServiceScheme,
  SubmitPraAsesmenInput,
  SubmitTugasInput,
  SubmitTutorFeedbackInput,
  UpdateKrsPreferencesInput,
  UpdateTutonConsentInput,
} from '@mystiepi/shared';
import { apiRequest, type SkemaSertifikasiItem } from '../api';
import type {
  AcademicCalendarResponse,
  ExamAttemptStartResult,
  ExamItem,
  FourAssetsSummary,
  GraduationReadinessResult,
  IpsResult,
  LkamResult,
  MyCertificateItem,
  MyEnrollmentItem,
  StudentScheduleResponse,
} from './examLkamTypes';
import type {
  KelasKuliahItem,
  KrsBillingGenerateResponse,
  KrsEnrollmentItem,
  KrsWorkspaceMeta,
  StudentBillingSummary,
  TutonConsentResponse,
} from './krsTypes';
import type {
  AnnouncementItem,
  BahanAjarItem,
  ChatMessageItem,
  DiscussionRoomItem,
  DispensationItem,
  LiveSessionItem,
  PresensiSummary,
  SesiKuliahItem,
  StudentClassGradingSummary,
  StudentOverviewResponse,
  TugasItem,
  TugasSubmissionItem,
} from './learningTypes';

export const studentApi = {
  // Academic & KRS
  listKelas: () => apiRequest<KelasKuliahItem[]>('/academic/kelas', { auth: true }),
  getMyKrs: () => apiRequest<KrsEnrollmentItem[]>('/academic/krs/me', { auth: true }),
  getKrsWorkspace: () => apiRequest<KrsWorkspaceMeta>('/academic/krs/workspace', { auth: true }),
  updateKrsPreferences: (payload: UpdateKrsPreferencesInput) =>
    apiRequest<{
      id: string;
      wilayahUjian: string | null;
      skemaUjian: string | null;
      skemaLayanan: StudyServiceScheme;
      sksMaksimal: number;
    }>('/academic/krs/preferences', {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),
  generateKrsBilling: () =>
    apiRequest<KrsBillingGenerateResponse>('/academic/krs/billing', {
      method: 'POST',
      auth: true,
    }),
  getTutonConsent: () =>
    apiRequest<TutonConsentResponse>('/academic/krs/tuton-consent', { auth: true }),
  updateTutonConsent: (payload: UpdateTutonConsentInput) =>
    apiRequest<{ updated_count: number }>('/academic/krs/tuton-consent', {
      method: 'PUT',
      auth: true,
      body: JSON.stringify(payload),
    }),
  activateTuton: (enrollmentId: string) =>
    apiRequest<{ id: string; tutonActivatedAt: string }>(
      `/academic/krs/${enrollmentId}/activate-tuton`,
      { method: 'PATCH', auth: true }
    ),
  acceptTataTertib: (enrollmentId: string) =>
    apiRequest<{ id: string; tataTertibAcceptedAt: string }>(
      `/academic/krs/${enrollmentId}/accept-tata-tertib`,
      { method: 'POST', auth: true }
    ),
  submitTutorFeedback: (kelasId: string, payload: SubmitTutorFeedbackInput) =>
    apiRequest<{ submitted: boolean; submitted_at: string }>(
      `/learning/kelas/${kelasId}/tutor-feedback`,
      { method: 'POST', auth: true, body: JSON.stringify(payload) }
    ),
  getStudentBillingSummary: () =>
    apiRequest<StudentBillingSummary>('/billing/student/summary', { auth: true }),
  enrollKrs: (payload: EnrollKrsInput) =>
    apiRequest<KrsEnrollmentItem>('/academic/krs/enroll', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  dropDraftKrs: (enrollmentId: string) =>
    apiRequest<unknown>(`/academic/krs/${enrollmentId}/status`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify({ status: 'dropped' }),
    }),

  // Learning, Sesi, Presensi, Tugas, RBV
  listSesiByKelas: (kelasId: string) =>
    apiRequest<SesiKuliahItem[]>(`/learning/kelas/${kelasId}/sesi`, { auth: true }),
  getMyPresensi: (kelasId: string) =>
    apiRequest<PresensiSummary>(`/learning/kelas/${kelasId}/presensi/me`, { auth: true }),
  uploadPresensiSelfie: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiRequest<{ file_url: string; sha256: string }>('/storage/upload/presensi', {
      method: 'POST',
      auth: true,
      body: fd,
    });
  },
  recordPresensi: (
    kelasId: string,
    sesiId: string,
    pin?: string,
    proof?: {
      latitude?: number;
      longitude?: number;
      location_accuracy_m?: number;
      selfie_url?: string;
    }
  ) =>
    apiRequest<unknown>(`/learning/kelas/${kelasId}/presensi`, {
      method: 'POST',
      auth: true,
      body: JSON.stringify({
        sesi_id: sesiId,
        status: 'hadir',
        ...(pin?.trim() ? { pin: pin.trim() } : {}),
        ...(proof?.latitude !== undefined ? { latitude: proof.latitude } : {}),
        ...(proof?.longitude !== undefined ? { longitude: proof.longitude } : {}),
        ...(proof?.location_accuracy_m !== undefined
          ? { location_accuracy_m: proof.location_accuracy_m }
          : {}),
        ...(proof?.selfie_url ? { selfie_url: proof.selfie_url } : {}),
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
  trackBahanAjarAccess: (bahanAjarId: string) =>
    apiRequest<{ id: string; accessCount: number }>(
      `/learning/bahan-ajar/${bahanAjarId}/track-access`,
      { method: 'POST', auth: true }
    ),
  getClassGradingSummary: (kelasId: string) =>
    apiRequest<StudentClassGradingSummary>(`/grading/kelas/${kelasId}/me`, { auth: true }),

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
    apiRequest<{
      mode?: 'livekit' | 'external';
      livekit_url?: string | null;
      room_name?: string;
      token: string | null;
      external_join_url?: string | null;
      is_host?: boolean;
    }>(`/live-sessions/${sessionId}/join`, { method: 'POST', auth: true }),
  getMyLkam: () => apiRequest<LkamResult>('/grading/lkam/me', { auth: true }),
  getGraduationReadiness: () =>
    apiRequest<GraduationReadinessResult>('/grading/graduation-readiness/me', { auth: true }),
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
