import type {
  AssignDosenPaInput,
  AssignSkemaAssessorInput,
  ConvertPmbToMahasiswaInput,
  CreateAnnouncementInput,
  CreateBankSoalInput,
  CreateCmsPostInput,
  CreateDosenInput,
  CreateExamInput,
  CreateInstrukturAsesorInput,
  CreateKelasKuliahInput,
  CreateMahasiswaInput,
  CreateMataKuliahInput,
  CreateProdiInput,
  CreatePublicDocumentInput,
  CreateSkemaSertifikasiInput,
  CreateTahunAkademikInput,
  DataChangeStatus,
  EnrollKrsInput,
  ReopenNilaiInput,
  RespondTicketInput,
  ReviewDataChangeRequestInput,
  ReviewPmbApplicantInput,
  RevokeCertificateInput,
  SiadakImportKrsInput,
  SkemaAssignmentRole,
  UpdateKelasKuliahInput,
  UpdateSkemaSertifikasiInput,
  UpdateUserStatusInput,
  UserRole,
} from '@mystiepi/shared';
import { apiRequest, type ProdiItem, type SkemaSertifikasiItem } from './api';
import type { ClassEnrollmentItem, SkemaEnrollmentItem } from './lecturerApi';
import type { AnnouncementItem, ExamItem, KelasKuliahItem } from './studentApi';

export interface TahunAkademikItem {
  id: string;
  kode: string;
  nama: string;
  isActive: boolean;
  krsStartAt: string;
  krsEndAt: string;
}

export interface MataKuliahItem {
  id: string;
  kodeMk: string;
  namaMk: string;
  sks: number;
  semesterPaket: number;
  prodi?: { id: string; kodeProdi: string; namaProdi: string };
}

export interface AdminUserItem {
  id: string;
  email: string;
  namaLengkap: string;
  noHp: string | null;
  primaryRole: UserRole;
  isActive: boolean;
  mahasiswaProfile?: { id: string; nim: string; angkatan: number; statusAkademik: string } | null;
  dosenProfile?: { id: string; nidn: string; isAsesor: boolean } | null;
  publicParticipantProfile?: { id: string; instansi: string | null } | null;
}

export interface AdminOverviewResponse {
  pmb_pending_count: number;
  tickets_open_count: number;
  data_change_pending_count: number;
  active_kelas_count: number;
  active_tahun_akademik: { id: string; kode: string; nama: string } | null;
}

export interface AdminBapRecapItem {
  kelas_id: string;
  kode_mk: string;
  nama_mk: string;
  nama_kelas: string;
  dosen_nama: string;
  dosen_nidn: string;
  enrolled_count: number;
  total_sesi: number;
  bap_filled_count: number;
  latest_bap: {
    pertemuan_ke: number;
    judul: string;
    bap_summary: string;
    bap_recorded_at: string;
  } | null;
}

export interface PmbApplicantAdminItem {
  id: string;
  noPendaftaran: string;
  namaLengkap: string;
  email: string;
  noHp: string;
  status: string;
  isRpl?: boolean;
  asalPerguruanTinggi?: string | null;
  ktpUrl?: string | null;
  ijazahUrl?: string | null;
  pasFotoUrl?: string | null;
  transkripRplUrl?: string | null;
  cbtScore?: string | number | null;
  interviewScore?: string | number | null;
  catatanSeleksi?: string | null;
  prodiPilihan1?: { id: string; namaProdi: string; jenjang: string };
  prodiPilihan2?: { id: string; namaProdi: string; jenjang: string } | null;
  period?: {
    id: string;
    namaGelombang: string;
    jalur: string;
    requiresCbt?: boolean;
    biayaDaftarUlang?: string | number;
  };
}

export interface AdminTicketItem {
  id: string;
  ticketNumber: string;
  kategori: string;
  subjek: string;
  deskripsi: string;
  status: string;
  isAnonymous: boolean;
  pemohonNama: string | null;
  pemohonEmail: string | null;
  responseText: string | null;
  createdAt: string;
}

export interface AdminDataChangeItem {
  id: string;
  fieldChangesJson: Record<string, string | null | undefined>;
  reason: string;
  buktiUrl: string;
  status: DataChangeStatus;
  catatanReviewer: string | null;
  createdAt: string;
  mahasiswa?: {
    nim: string;
    user?: { namaLengkap: string };
  };
}

export interface SkemaAssessorItem {
  id: string;
  skemaId: string;
  userId: string;
  assignmentRole: SkemaAssignmentRole;
  user: {
    id: string;
    namaLengkap: string;
    email: string;
    primaryRole: UserRole;
  };
}

export interface AdminSkemaItem extends SkemaSertifikasiItem {
  assessors?: SkemaAssessorItem[];
  _count?: {
    enrollments: number;
    certificates: number;
    bankSoals?: number;
    exams?: number;
  };
}

export interface AdminCertificateItem {
  id: string;
  nomorSertifikat: string;
  verificationToken: string;
  certificateType: string;
  issuerName: string;
  status: 'active' | 'revoked';
  revokeReason: string | null;
  issuedAt: string;
  expiredAt: string | null;
  pdfUrl: string | null;
  user: {
    id: string;
    namaLengkap: string;
    email: string;
    mahasiswaProfile?: { nim: string } | null;
  };
  skema: {
    id: string;
    kodeSkema: string;
    namaSkema: string;
    programKind: string;
  };
}

export interface AcademyOverviewResponse {
  total_skemas: number;
  published_skemas: number;
  active_enrollments: number;
  pending_assessor_reviews: number;
  active_certificates: number;
  revoked_certificates: number;
  settled_transactions: number;
  eligible_commissions: number;
}

export interface AdminBankSoalItem {
  id: string;
  skemaId: string | null;
  tipe: 'pg' | 'esai' | 'studi_kasus';
  pertanyaan: string;
  opsiJson: Record<string, string> | null;
  kunciJawaban: string;
  bobotPoin: number;
  createdAt: string;
}

export interface AdminExamAttemptItem {
  id: string;
  attemptNo: number;
  status: string;
  skorAkhir: string | number | null;
  isPassed: boolean | null;
  catatanAsesor: string | null;
  startedAt: string;
  submittedAt: string | null;
  user: {
    id: string;
    namaLengkap: string;
    email: string;
  };
}

export interface AdminBillingTransactionItem {
  id: string;
  orderId: string;
  itemType: string;
  itemId: string;
  amount: string | number;
  status: string;
  paymentType: string | null;
  referralCode: string | null;
  commissionAmount: string | number;
  commissionStatus: string;
  paidAt: string | null;
  createdAt: string;
  user?: { id: string; namaLengkap: string; email: string } | null;
  growthPartnerUser?: { id: string; namaLengkap: string; email: string } | null;
}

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
  getAdminOverview: () =>
    apiRequest<AdminOverviewResponse>('/academic/admin/overview', { auth: true }),
  getAdminBapRecap: () =>
    apiRequest<AdminBapRecapItem[]>('/learning/admin/bap-recap', { auth: true }),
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
    apiRequest<{ items: AdminUserItem[]; meta: { total: number } }>(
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
  listSkemaAssessors: (skemaId: string) =>
    apiRequest<SkemaAssessorItem[]>(`/certifications/skemas/${skemaId}/assessors`, { auth: true }),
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
    apiRequest<unknown>(`/exams/bank-soal/${soalId}`, {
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
  listSkemaEnrollments: (skemaId: string) =>
    apiRequest<SkemaEnrollmentItem[]>(`/certifications/skemas/${skemaId}/enrollments`, {
      auth: true,
    }),
  listAdminTransactions: (status?: string) =>
    apiRequest<AdminBillingTransactionItem[]>(
      `/billing/admin/transactions${status ? `?status=${encodeURIComponent(status)}` : ''}`,
      { auth: true }
    ),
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
