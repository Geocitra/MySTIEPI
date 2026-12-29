import type {
  AssignDosenPaInput,
  AssignSkemaAssessorInput,
  ConvertPmbToMahasiswaInput,
  CreateAcademicCalendarEventInput,
  CreateAnnouncementInput,
  CreateBankSoalInput,
  CreateCmsPostInput,
  CreateDosenInput,
  CreateExamInput,
  CreateInstrukturAsesorInput,
  CreateKelasKuliahInput,
  CreateMahasiswaInput,
  CreateMataKuliahInput,
  CreatePmbPeriodInput,
  CreateProdiInput,
  CreatePublicDocumentInput,
  CreateSkemaSertifikasiInput,
  CreateTahunAkademikInput,
  EnrollKrsInput,
  GradeAssessorAttemptInput,
  MahasiswaDocStatus,
  ReopenNilaiInput,
  RespondTicketInput,
  ReviewDataChangeRequestInput,
  ReviewMahasiswaDocumentInput,
  ReviewPmbApplicantInput,
  RevokeCertificateInput,
  SiadakImportKrsInput,
  UpdateAcademicPolicyInput,
  UpdateKelasKuliahInput,
  UpdateSkemaSertifikasiInput,
  UpdateUserStatusInput,
  UserRole,
} from '@mystiepi/shared';
import { apiRequest, type PmbPeriodItem, type ProdiItem } from '../api';
import type { ClassEnrollmentItem, SkemaEnrollmentItem } from '../lecturerApi';
import type {
  AcademicCalendarResponse,
  AnnouncementItem,
  ExamItem,
  KelasKuliahItem,
} from '../studentApi';
import type {
  AcademicPolicyItem,
  AcademyOverviewResponse,
  AdminBankSoalItem,
  AdminBapRecapItem,
  AdminBillingTransactionItem,
  AdminCertificateItem,
  AdminDataChangeItem,
  AdminExamAttemptItem,
  AdminMahasiswaDocumentItem,
  AdminOverviewResponse,
  AdminRescheduledSesiItem,
  AdminSkemaItem,
  AdminTicketItem,
  AdminTuitionCreatePayload,
  AdminTuitionTransactionItem,
  AdminUserItem,
  MataKuliahItem,
  PmbApplicantAdminItem,
  SkemaAssessorItem,
  TahunAkademikItem,
} from './types';

export const adminApi = {
  // Master Akademik
  listProdi: () => apiRequest<ProdiItem[]>('/academic/prodi', { auth: true }),
  createProdi: (payload: CreateProdiInput) =>
    apiRequest<ProdiItem>('/academic/prodi', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  listTahunAkademik: () =>
    apiRequest<TahunAkademikItem[]>('/academic/tahun-akademik', { auth: true }),
  createTahunAkademik: (payload: CreateTahunAkademikInput) =>
    apiRequest<TahunAkademikItem>('/academic/tahun-akademik', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  activateTahunAkademik: (id: string) =>
    apiRequest<TahunAkademikItem>(`/academic/tahun-akademik/${id}/activate`, {
      method: 'PATCH',
      auth: true,
    }),
  getAcademicPolicy: () =>
    apiRequest<AcademicPolicyItem>('/academic/policy', { auth: true }),
  updateAcademicPolicy: (payload: UpdateAcademicPolicyInput) =>
    apiRequest<AcademicPolicyItem>('/academic/policy', {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),
  getAdminOverview: () =>
    apiRequest<AdminOverviewResponse>('/academic/admin/overview', { auth: true }),
  getAdminBapRecap: () =>
    apiRequest<AdminBapRecapItem[]>('/learning/admin/bap-recap', { auth: true }),
  listAdminRescheduledSessions: () =>
    apiRequest<AdminRescheduledSesiItem[]>('/learning/admin/rescheduled-sessions', { auth: true }),
  listAnnouncements: () =>
    apiRequest<AnnouncementItem[]>('/academic/announcements', { auth: true }),
  createAnnouncement: (payload: CreateAnnouncementInput) =>
    apiRequest<AnnouncementItem>('/academic/announcements', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  listEnrollmentsByKelas: (kelasId: string) =>
    apiRequest<ClassEnrollmentItem[]>(`/academic/kelas/${kelasId}/enrollments`, { auth: true }),
  reopenNilai: (nilaiId: string, payload: ReopenNilaiInput) =>
    apiRequest<unknown>(`/grading/nilai/${nilaiId}/reopen`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),
  listMataKuliah: () => apiRequest<MataKuliahItem[]>('/academic/mata-kuliah', { auth: true }),
  createMataKuliah: (payload: CreateMataKuliahInput) =>
    apiRequest<MataKuliahItem>('/academic/mata-kuliah', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  listKelas: (includeInactive = true) =>
    apiRequest<KelasKuliahItem[]>(
      `/academic/kelas${includeInactive ? '?include_inactive=true' : ''}`,
      { auth: true }
    ),
  createKelas: (payload: CreateKelasKuliahInput) =>
    apiRequest<KelasKuliahItem>('/academic/kelas', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  updateKelas: (kelasId: string, payload: UpdateKelasKuliahInput) =>
    apiRequest<KelasKuliahItem>(`/academic/kelas/${kelasId}`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),
  enrollStudentByAdmin: (payload: EnrollKrsInput) =>
    apiRequest<unknown>('/academic/krs/enroll', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  siadakImportKrs: (payload: SiadakImportKrsInput) =>
    apiRequest<{ importedCount?: number }>('/academic/krs/siadak-import', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),

  // Users
  listUsers: (role?: UserRole) =>
    apiRequest<AdminUserItem[]>(
      `/users?limit=50${role ? `&role=${encodeURIComponent(role)}` : ''}`,
      { auth: true }
    ),
  createMahasiswa: (payload: CreateMahasiswaInput) =>
    apiRequest<unknown>('/users/mahasiswa', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  createDosen: (payload: CreateDosenInput) =>
    apiRequest<unknown>('/users/dosen', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  updateUserStatus: (userId: string, payload: UpdateUserStatusInput) =>
    apiRequest<unknown>(`/users/${userId}/status`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),
  assignDosenPa: (userId: string, payload: AssignDosenPaInput) =>
    apiRequest<unknown>(`/users/mahasiswa/${userId}/dosen-pa`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),

  // PMB & Portal
  listAllPmbPeriods: () => apiRequest<PmbPeriodItem[]>('/pmb/periods/manage', { auth: true }),
  createPmbPeriod: (payload: CreatePmbPeriodInput) =>
    apiRequest<PmbPeriodItem>('/pmb/periods', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  listBankSoalsByPmbPeriod: (pmbPeriodId: string) =>
    apiRequest<AdminBankSoalItem[]>(
      `/exams/bank-soal?pmb_period_id=${encodeURIComponent(pmbPeriodId)}`,
      { auth: true }
    ),
  listExamsByPmbPeriod: (pmbPeriodId: string) =>
    apiRequest<ExamItem[]>(`/exams/pmb-period/${encodeURIComponent(pmbPeriodId)}`, { auth: true }),
  listPmbApplicants: () =>
    apiRequest<PmbApplicantAdminItem[]>('/pmb/applicants', { auth: true }),
  reviewPmbApplicant: (applicantId: string, payload: ReviewPmbApplicantInput) =>
    apiRequest<unknown>(`/pmb/applicants/${applicantId}/review`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),
  convertPmbToMahasiswa: (applicantId: string, payload: ConvertPmbToMahasiswaInput) =>
    apiRequest<unknown>(`/pmb/applicants/${applicantId}/convert`, {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  listTickets: () => apiRequest<AdminTicketItem[]>('/tickets', { auth: true }),
  respondTicket: (ticketId: string, payload: RespondTicketInput) =>
    apiRequest<unknown>(`/tickets/${ticketId}/respond`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),
  listStudentRequests: () =>
    apiRequest<AdminDataChangeItem[]>('/student-requests', { auth: true }),
  reviewStudentRequest: (requestId: string, payload: ReviewDataChangeRequestInput) =>
    apiRequest<unknown>(`/student-requests/${requestId}/review`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),
  listMahasiswaDocuments: (status?: MahasiswaDocStatus) =>
    apiRequest<AdminMahasiswaDocumentItem[]>(
      `/student/profile/documents/manage${status ? `?status=${encodeURIComponent(status)}` : ''}`,
      { auth: true }
    ),
  reviewMahasiswaDocument: (docId: string, payload: ReviewMahasiswaDocumentInput) =>
    apiRequest<AdminMahasiswaDocumentItem>(`/student/profile/documents/${docId}/review`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),
  listCalendarEvents: (tahunAkademikId?: string) =>
    apiRequest<AcademicCalendarResponse>(
      `/academic/calendar-events${tahunAkademikId ? `?tahun_akademik_id=${encodeURIComponent(tahunAkademikId)}` : ''}`,
      { auth: true }
    ),
  createCalendarEvent: (payload: CreateAcademicCalendarEventInput) =>
    apiRequest<unknown>('/academic/calendar-events', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  deleteCalendarEvent: (eventId: string) =>
    apiRequest<unknown>(`/academic/calendar-events/${eventId}`, {
      method: 'DELETE',
      auth: true,
    }),

  // Public Docs & CMS
  uploadPublicDoc: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiRequest<{ file_url: string; sha256: string }>('/storage/upload/public-docs', {
      method: 'POST',
      auth: true,
      body: fd,
    });
  },
  createPublicDocument: (payload: CreatePublicDocumentInput) =>
    apiRequest<unknown>('/public-docs/documents', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  createCmsPost: (payload: CreateCmsPostInput) =>
    apiRequest<unknown>('/public-docs/posts', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),

  // Academy & LSP
  getAcademyOverview: () =>
    apiRequest<AcademyOverviewResponse>('/certifications/manage/overview', { auth: true }),
  listAllSkemasManage: () =>
    apiRequest<AdminSkemaItem[]>('/certifications/skemas/manage', { auth: true }),
  createSkema: (payload: CreateSkemaSertifikasiInput) =>
    apiRequest<AdminSkemaItem>('/certifications/skemas', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  updateSkema: (skemaId: string, payload: UpdateSkemaSertifikasiInput) =>
    apiRequest<AdminSkemaItem>(`/certifications/skemas/${skemaId}`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),
  togglePublishSkema: (skemaId: string, isPublished: boolean) =>
    apiRequest<AdminSkemaItem>(`/certifications/skemas/${skemaId}/publish`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify({ is_published: isPublished }),
    }),
  assignSkemaAssessor: (skemaId: string, payload: AssignSkemaAssessorInput) =>
    apiRequest<SkemaAssessorItem>(`/certifications/skemas/${skemaId}/assessors`, {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  removeSkemaAssessor: (skemaId: string, userId: string) =>
    apiRequest<unknown>(`/certifications/skemas/${skemaId}/assessors/${userId}`, {
      method: 'DELETE',
      auth: true,
    }),
  listManageCertificates: (params?: { skema_id?: string; status?: string; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.skema_id) qs.set('skema_id', params.skema_id);
    if (params?.status) qs.set('status', params.status);
    if (params?.search) qs.set('search', params.search);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest<AdminCertificateItem[]>(`/certifications/manage/certificates${suffix}`, {
      auth: true,
    });
  },
  previewAcademicCode: (params: Record<string, string | number | undefined>) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    }
    return apiRequest<{ code: string; breakdown: string; suggested_name?: string }>(
      `/academic/code-preview?${qs.toString()}`,
      { auth: true }
    );
  },
  revokeCertificate: (certId: string, payload: RevokeCertificateInput) =>
    apiRequest<unknown>(`/certifications/${certId}/revoke`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),
  issueCertificate: (attemptId: string) =>
    apiRequest<unknown>(`/certifications/attempts/${attemptId}/issue`, {
      method: 'POST',
      auth: true,
    }),
  listBankSoalsBySkema: (skemaId: string) =>
    apiRequest<AdminBankSoalItem[]>(`/exams/bank-soal?skema_id=${encodeURIComponent(skemaId)}`, {
      auth: true,
    }),
  createBankSoal: (payload: CreateBankSoalInput) =>
    apiRequest<AdminBankSoalItem>('/exams/bank-soal', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  deleteBankSoal: (soalId: string) =>
    apiRequest<{ deleted: boolean; archived: boolean }>(`/exams/bank-soal/${soalId}`, {
      method: 'DELETE',
      auth: true,
    }),
  listExamsBySkema: (skemaId: string) =>
    apiRequest<ExamItem[]>(`/exams/skema/${skemaId}`, { auth: true }),
  createExam: (payload: CreateExamInput) =>
    apiRequest<ExamItem>('/exams', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  listExamAttempts: (examId: string) =>
    apiRequest<AdminExamAttemptItem[]>(`/exams/${examId}/attempts`, { auth: true }),
  reviewExamAttempt: (attemptId: string, payload: GradeAssessorAttemptInput) =>
    apiRequest<unknown>(`/exams/attempts/${attemptId}/review`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),
  listSkemaEnrollments: (skemaId: string) =>
    apiRequest<SkemaEnrollmentItem[]>(`/certifications/skemas/${skemaId}/enrollments`, {
      auth: true,
    }),
  listAdminTransactions: (status?: string) =>
    apiRequest<AdminBillingTransactionItem[]>(
      `/billing/admin/transactions${status ? `?status=${encodeURIComponent(status)}` : ''}`,
      { auth: true }
    ),
  listAdminTuition: (status?: string) =>
    apiRequest<AdminTuitionTransactionItem[]>(
      `/billing/admin/tuition${status ? `?status=${encodeURIComponent(status)}` : ''}`,
      { auth: true }
    ),
  createTuitionBills: (payload: AdminTuitionCreatePayload) =>
    apiRequest<{
      total_targets: number;
      created_count: number;
      skipped_count: number;
      bills: Array<{ id: string; orderId: string }>;
    }>('/billing/admin/tuition', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  confirmTransactionManual: (transactionId: string) =>
    apiRequest<unknown>(`/billing/admin/transactions/${transactionId}/confirm`, {
      method: 'PATCH',
      auth: true,
    }),
  markCommissionPaid: (transactionId: string) =>
    apiRequest<unknown>(`/billing/admin/commissions/${transactionId}/pay`, {
      method: 'PATCH',
      auth: true,
    }),
  createInstrukturAsesor: (payload: CreateInstrukturAsesorInput) =>
    apiRequest<unknown>('/users/instruktur-asesor', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
};
