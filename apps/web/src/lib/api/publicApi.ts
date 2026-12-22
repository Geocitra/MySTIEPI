import type {
  CmsPostType,
  CreateLibraryAnnotationInput,
  CreateTicketInput,
  ProgramKind,
  RegisterPmbApplicantInput,
  TrainingDeliveryMode,
} from '@mystiepi/shared';
import { apiRequest, getAccessToken } from './core';
import type {
  CertificateVerifyResult,
  CmsPostItem,
  LibraryAnnotationItem,
  PmbPeriodItem,
  PmbTrackResult,
  ProdiItem,
  PublicChatResponse,
  PublicDocumentItem,
  PublicTicketTrackResult,
  SkemaSertifikasiItem,
} from './types';

export const publicApi = {
  publicChat: (message: string) =>
    apiRequest<PublicChatResponse>('/ai/public-chat', {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),
  listProdi: () => apiRequest<ProdiItem[]>('/pmb/prodi').catch(() => null),
  listPmbPeriods: () => apiRequest<PmbPeriodItem[]>('/pmb/periods').catch(() => null),
  registerPmb: (payload: RegisterPmbApplicantInput) =>
    apiRequest<{
      applicant: { id: string; noPendaftaran: string; status: string };
      transaction: {
        id: string;
        orderId: string;
        amount: string | number;
        status?: string;
        midtransPayloadJson?: { snap_token?: string; redirect_url?: string } | null;
      };
    }>('/pmb/register', { method: 'POST', auth: true, body: JSON.stringify(payload) }),
  trackPmb: (noPendaftaran: string) =>
    apiRequest<PmbTrackResult>(`/pmb/track/${encodeURIComponent(noPendaftaran)}`),
  uploadPmbDocument: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiRequest<{ file_url: string; sha256: string }>('/storage/upload/pmb', {
      method: 'POST',
      body: fd,
    });
  },
  listPublicDocuments: (kategori?: string) =>
    apiRequest<PublicDocumentItem[]>(
      `/public-docs/documents${kategori && kategori !== 'ALL' ? `?kategori=${encodeURIComponent(kategori)}` : ''}`
    ).catch(() => null),
  listCmsPosts: (tipe?: CmsPostType) =>
    apiRequest<CmsPostItem[]>(
      `/public-docs/posts${tipe ? `?tipe=${encodeURIComponent(tipe)}` : ''}`
    ).catch(() => null),
  listLibraryMaterials: (q?: string, scope?: 'all' | 'my_books') => {
    const token = getAccessToken();
    const params = new URLSearchParams();
    if (q?.trim()) params.set('q', q.trim());
    if (scope === 'my_books') params.set('scope', 'my_books');
    const qs = params.toString();
    return apiRequest<
      Array<{
        id: string;
        sourceKind?: 'BAHAN_AJAR' | 'BMP_DOCUMENT';
        judul: string;
        tipe: string;
        isLibraryMaster: boolean;
        accessLevel: 'PUBLIC' | 'MAHASISWA';
        canRead: boolean;
        inMyKrs: boolean;
        inMyProdi?: boolean;
        viewCount: number;
        authorName: string;
        fileUrl: string | null;
        kodeBahanAjar?: string | null;
        edisi?: string | null;
        jumlahModul?: number | null;
        isbn?: string | null;
        tinjauanUrl?: string | null;
        daftarIsiUrl?: string | null;
        createdAt: string;
        updatedAt: string;
        mataKuliah?: {
          id: string;
          kodeMk: string;
          namaMk: string;
          sks: number;
          semesterPaket: number;
          prodi?: { id?: string; kodeProdi: string; namaProdi: string; jenjang: string } | null;
        } | null;
        linkedCourses?: Array<{
          id: string;
          kodeMk: string;
          namaMk: string;
          sks: number;
          semesterPaket: number;
          prodi?: { id?: string; kodeProdi: string; namaProdi: string; jenjang: string } | null;
        }>;
      }>
    >(`/public-docs/library${qs ? `?${qs}` : ''}`, {
      auth: Boolean(token),
    }).catch(() => null);
  },
  openLibraryMaterial: (id: string) =>
    apiRequest<{ id: string; judul: string; fileUrl: string; accessCount: number }>(
      `/public-docs/library/${encodeURIComponent(id)}/open`,
      { method: 'POST', auth: true }
    ),
  listLibraryAnnotations: (bookKey: string) =>
    apiRequest<LibraryAnnotationItem[]>(
      `/public-docs/library/${encodeURIComponent(bookKey)}/annotations`,
      { auth: true }
    ),
  createLibraryAnnotation: (bookKey: string, payload: CreateLibraryAnnotationInput) =>
    apiRequest<LibraryAnnotationItem>(
      `/public-docs/library/${encodeURIComponent(bookKey)}/annotations`,
      {
        method: 'POST',
        auth: true,
        body: JSON.stringify(payload),
      }
    ),
  deleteLibraryAnnotation: (annotationId: string) =>
    apiRequest<{ deleted: boolean; id: string }>(
      `/public-docs/library/annotations/${encodeURIComponent(annotationId)}`,
      { method: 'DELETE', auth: true }
    ),
  createTicket: (payload: CreateTicketInput) =>
    apiRequest<{ id: string; ticketNumber: string; status: string }>('/tickets', {
      method: 'POST',
      auth: Boolean(getAccessToken()),
      body: JSON.stringify(payload),
    }),
  uploadTicketAttachment: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiRequest<{ file_url: string; sha256: string }>('/storage/upload/ticket', {
      method: 'POST',
      auth: Boolean(getAccessToken()),
      body: fd,
    });
  },
  trackTicket: (ticketNumber: string) =>
    apiRequest<PublicTicketTrackResult>(`/tickets/track/${encodeURIComponent(ticketNumber)}`),
  verifyCertificate: (token: string) =>
    apiRequest<CertificateVerifyResult>(`/certifications/verify/${encodeURIComponent(token)}`),
  listSkemas: (filters?: {
    program_kind?: ProgramKind;
    delivery_mode?: TrainingDeliveryMode;
  }) => {
    const params = new URLSearchParams();
    if (filters?.program_kind) params.set('program_kind', filters.program_kind);
    if (filters?.delivery_mode) params.set('delivery_mode', filters.delivery_mode);
    const qs = params.toString();
    return apiRequest<SkemaSertifikasiItem[]>(
      `/certifications/skemas${qs ? `?${qs}` : ''}`
    ).catch(() => null);
  },
};
