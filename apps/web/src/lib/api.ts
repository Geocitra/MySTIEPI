import {
  ERROR_CODES,
  type AcademyCategory,
  type AcademicStatus,
  type AuthUserDto,
  type CertificateType,
  type CmsPostType,
  type CreateDataChangeRequestInput,
  type CreateTicketInput,
  type DataChangeStatus,
  type LoginInput,
  type MahasiswaDocStatus,
  type MahasiswaDocType,
  type ProgramAudience,
  type ProgramKind,
  type PublicDocCategory,
  type RegisterPmbApplicantInput,
  type RegisterPublicInput,
  type TrainingDeliveryMode,
  type UpdateMahasiswaSelfServiceInput,
  type UpdatePmbDocumentsInput,
  type UpdatePublicProfileInput,
  type UpsertMahasiswaDocumentInput,
  type UserRole,
} from '@mystiepi/shared';

const API_BASE =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ||
  'http://localhost:5000/api/v1';

export const API_ORIGIN = API_BASE.replace(/\/api\/v1$/, '');
const ACCESS_TOKEN_KEY = 'mystiepi_access_token';
const REFRESH_TOKEN_KEY = 'mystiepi_refresh_token';
export const AUTH_EXPIRED_EVENT = 'mystiepi:auth-expired';

function notifyAuthExpired(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
  }
}

export function resolveDownloadUrl(fileUrl: string): string {
  if (!fileUrl) return '#';
  const full = fileUrl.startsWith('http') ? fileUrl : `${API_ORIGIN}${fileUrl}`;
  return full.includes('?') ? `${full}&download=1` : `${full}?download=1`;
}

export function resolvePublicFileUrl(fileUrl?: string | null): string | null {
  if (!fileUrl) return null;
  if (fileUrl.startsWith('http') || fileUrl.startsWith('/images/')) return fileUrl;
  return `${API_ORIGIN}${fileUrl}`;
}

export async function downloadAuthenticatedFile(fileUrl: string, filename?: string): Promise<void> {
  const url = resolveDownloadUrl(fileUrl);
  let token = getAccessToken();
  let res = await fetch(url, {
    credentials: 'include',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (res.status === 401) {
    token = await refreshAccessToken();
    if (token) {
      res = await fetch(url, {
        credentials: 'include',
        headers: { Authorization: `Bearer ${token}` },
      });
    }
  }
  if (!res.ok) {
    throw new ApiClientError(res.status, ERROR_CODES.FORBIDDEN, 'Gagal mengunduh berkas terproteksi');
  }
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = filename || fileUrl.split('/').pop() || 'dokumen';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(objectUrl);
}

export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS_TOKEN_KEY) ?? sessionStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_TOKEN_KEY) ?? sessionStorage.getItem(REFRESH_TOKEN_KEY);
}

export function setAuthTokens(
  accessToken: string,
  refreshToken?: string,
  rememberMe = true
): void {
  const store = rememberMe ? localStorage : sessionStorage;
  const other = rememberMe ? sessionStorage : localStorage;
  other.removeItem(ACCESS_TOKEN_KEY);
  other.removeItem(REFRESH_TOKEN_KEY);
  store.setItem(ACCESS_TOKEN_KEY, accessToken);
  if (refreshToken) {
    store.setItem(REFRESH_TOKEN_KEY, refreshToken);
  }
}

export function clearAuthTokens(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  sessionStorage.removeItem(REFRESH_TOKEN_KEY);
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly errorCode: string;

  constructor(status: number, errorCode: string, message: string) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.errorCode = errorCode;
  }
}

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  error_code?: string;
}

let refreshPromise: Promise<string | null> | null = null;

export async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  const rt = getRefreshToken();

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(rt ? { refresh_token: rt } : {}),
      });
      if (!res.ok) {
        clearAuthTokens();
        notifyAuthExpired();
        return null;
      }
      const json = (await res.json()) as ApiEnvelope<{
        access_token: string;
        refresh_token?: string;
      }>;
      if (!json.success || !json.data?.access_token) {
        clearAuthTokens();
        notifyAuthExpired();
        return null;
      }
      setAuthTokens(json.data.access_token, json.data.refresh_token);
      return json.data.access_token;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function apiRequest<T>(
  path: string,
  options?: RequestInit & { auth?: boolean; retryOn401?: boolean }
): Promise<ApiEnvelope<T>> {
  const { auth = false, retryOn401 = true, ...fetchOpts } = options ?? {};
  const token = auth ? getAccessToken() : null;

  const res = await fetch(`${API_BASE}${path}`, {
    ...fetchOpts,
    credentials: 'include',
    headers: {
      ...(fetchOpts.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(fetchOpts.headers ?? {}),
    },
  });

  if (res.status === 401 && auth && retryOn401) {
    const nextToken = await refreshAccessToken();
    if (nextToken) {
      return apiRequest<T>(path, { ...options, retryOn401: false });
    }
  }
  if (res.status === 401 && auth) {
    clearAuthTokens();
    notifyAuthExpired();
  }

  const json = (await res.json()) as ApiEnvelope<T> & {
    error?: { code?: string; message?: string };
  };
  if (!res.ok || !json.success) {
    throw new ApiClientError(
      res.status,
      json.error_code ?? json.error?.code ?? ERROR_CODES.INTERNAL_ERROR,
      json.message || json.error?.message || `Request gagal (${res.status})`
    );
  }
  return json;
}

export interface PmbPeriodItem {
  id: string;
  namaGelombang: string;
  jalur: string;
  biayaPendaftaran: string;
  openAt: string;
  closeAt: string;
  tahunAkademik?: { nama: string };
}

export interface ProdiItem {
  id: string;
  kodeProdi: string;
  namaProdi: string;
  jenjang: string;
}

export interface PublicDocumentItem {
  id: string;
  kategori: PublicDocCategory;
  judul: string;
  deskripsi: string | null;
  fileUrl: string;
  createdAt: string;
}

export interface CmsPostItem {
  id: string;
  tipe: CmsPostType;
  judul: string;
  slug: string;
  ringkasan: string | null;
  konten: string;
  thumbnailUrl: string | null;
  eventDate: string | null;
  publishedAt: string;
}

export interface PublicTicketTrackResult {
  id: string;
  ticketNumber: string;
  kategori: string;
  subjek: string;
  deskripsi: string;
  status: string;
  isAnonymous: boolean;
  responseText: string | null;
  respondedAt: string | null;
  createdAt: string;
}

export interface PmbTrackResult {
  noPendaftaran: string;
  namaLengkap: string;
  status: string;
  catatanSeleksi: string | null;
  period: { namaGelombang: string; jalur: string };
  prodiPilihan1: { namaProdi: string; jenjang: string };
  createdAt: string;
}

export interface CertificateVerifyResult {
  valid: boolean;
  status: string;
  nomorSertifikat: string;
  issuedAt: string;
  revokedAt?: string | null;
  revokeReason?: string | null;
  holderName: string;
  skema: {
    kodeSkema: string;
    namaSkema: string;
    academyCategory: string;
    certificateType: string;
    issuerName: string;
  };
}

export interface PublicChatResponse {
  answer: string;
  suggested_links: Array<{ label: string; to: string }>;
  source: 'gemini' | 'knowledge_base' | 'guardrail';
}

export interface SkemaSertifikasiItem {
  id: string;
  kodeSkema: string;
  namaSkema: string;
  deskripsi: string | null;
  academyCategory: AcademyCategory;
  certificateType: CertificateType;
  programKind: ProgramKind;
  deliveryMode: TrainingDeliveryMode;
  targetAudience: ProgramAudience;
  lokasiOffline: string | null;
  jadwalMulai: string | null;
  jadwalSelesai: string | null;
  prerequisiteSkemaId: string | null;
  externalPortalUrl: string | null;
  issuerName: string;
  lspSchemeCode: string | null;
  isCountedForGraduation: boolean;
  biaya: string;
  durasiMenit: number;
  passingGrade: string;
  maxAttempts: number;
  masaBerlakuBulan: number | null;
  isPublished: boolean;
}

export interface MeApiResponse {
  id: string;
  email: string;
  nama_lengkap?: string;
  namaLengkap?: string;
  no_hp?: string | null;
  noHp?: string | null;
  avatar_url?: string | null;
  avatarUrl?: string | null;
  primary_role?: UserRole;
  primaryRole?: UserRole;
  is_active?: boolean;
  isActive?: boolean;
  mahasiswa_profile?: {
    id: string;
    nim: string;
    angkatan: number;
    statusAkademik: AcademicStatus;
    prodi?: ProdiItem | null;
  } | null;
  mahasiswaProfile?: {
    id: string;
    nim: string;
    angkatan: number;
    statusAkademik: AcademicStatus;
    prodi?: ProdiItem | null;
  } | null;
  dosen_profile?: {
    id: string;
    nidn: string;
    jabatanAkademik: string | null;
    spesialisasi: string | null;
    isAsesor: boolean;
    prodi?: ProdiItem | null;
  } | null;
  dosenProfile?: {
    id: string;
    nidn: string;
    jabatanAkademik: string | null;
    spesialisasi: string | null;
    isAsesor: boolean;
    prodi?: ProdiItem | null;
  } | null;
  public_profile?: {
    id: string;
    instansi: string | null;
    jabatan: string | null;
  } | null;
  publicParticipantProfile?: {
    id: string;
    instansi: string | null;
    jabatan: string | null;
  } | null;
}

export interface SessionUser extends AuthUserDto {
  mahasiswaProfile?: MeApiResponse['mahasiswaProfile'];
  dosenProfile?: MeApiResponse['dosenProfile'];
  publicParticipantProfile?: MeApiResponse['publicParticipantProfile'];
}

export function normalizeMeToSessionUser(me: MeApiResponse): SessionUser {
  return {
    id: me.id,
    email: me.email,
    nama_lengkap: me.nama_lengkap ?? me.namaLengkap ?? me.email,
    no_hp: me.no_hp ?? me.noHp ?? null,
    avatar_url: me.avatar_url ?? me.avatarUrl ?? null,
    primary_role: (me.primary_role ?? me.primaryRole ?? 'peserta_umum') as UserRole,
    is_active: me.is_active ?? me.isActive ?? true,
    mahasiswaProfile: me.mahasiswa_profile ?? me.mahasiswaProfile ?? null,
    dosenProfile: me.dosen_profile ?? me.dosenProfile ?? null,
    publicParticipantProfile: me.public_profile ?? me.publicParticipantProfile ?? null,
  };
}

export interface DataChangeRequestItem {
  id: string;
  fieldChangesJson: Record<string, string | null | undefined>;
  reason: string;
  buktiUrl: string;
  status: DataChangeStatus;
  catatanReviewer: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export const authApi = {
  login: (payload: LoginInput) =>
    apiRequest<{
      access_token: string;
      refresh_token?: string;
      user: AuthUserDto;
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  registerPublic: (payload: RegisterPublicInput) =>
    apiRequest<{
      access_token: string;
      refresh_token?: string;
      user: AuthUserDto;
    }>('/auth/register-public', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  me: () => apiRequest<MeApiResponse>('/auth/me', { auth: true }),
  logout: (refreshToken?: string | null) => {
    const rt = refreshToken ?? getRefreshToken();
    return apiRequest<null>('/auth/logout', {
      method: 'POST',
      body: JSON.stringify(rt ? { refresh_token: rt } : {}),
    });
  },
};

export interface MahasiswaBiodataDto {
  id: string;
  mahasiswaId: string;
  nik: string | null;
  tempatLahir: string | null;
  tanggalLahir: string | null;
  agama: string | null;
  jenisKelamin: string | null;
  kewarganegaraan: string | null;
  namaIbu: string | null;
  alamatLengkap: string | null;
  noTelpRumah: string | null;
  noTelpKantor: string | null;
  noHp2: string | null;
  noKontakKerabat: string | null;
  emailAlternatif: string | null;
  akunFb: string | null;
  akunIg: string | null;
  akunTw: string | null;
  jenjangPendidikanTerakhir: string | null;
  pernahKuliah: boolean;
  nomorIjazah: string | null;
  tahunIjazahSma: string | null;
  jurusanSma: string | null;
  tahunIjazahAkhir: string | null;
  nilaiNemIpk: string | null;
  ajukanAlihKredit: boolean;
  namaPtAsal: string | null;
  statusPekerjaan: string | null;
  sumberInformasi: string | null;
  tujuanMasuk: string | null;
  rencanaLamaStudi: string | null;
  namaBank: string | null;
  nomorRekening: string | null;
  namaPemilikRekening: string | null;
  alamatBahanAjar: string | null;
  isDifabel: boolean;
  kategoriDifabel: string | null;
  pakaiAlatBantu: boolean;
  isGuru: boolean;
  noNuptk: string | null;
  tingkatMengajar: string | null;
  bidangStudiGuru: string | null;
  tempatMengajar: string | null;
  lamaMengajarTahun: number | null;
  statusGuru: string | null;
}

export interface MahasiswaDocumentDto {
  id: string;
  mahasiswaId: string;
  jenisDokumen: MahasiswaDocType;
  fileUrl: string;
  status: MahasiswaDocStatus;
  catatan: string | null;
  verifiedAt: string | null;
  updatedAt: string;
}

export interface StudentProfileDetailDto {
  id: string;
  nim: string;
  angkatan: number;
  statusAkademik: AcademicStatus;
  layananStudi: string | null;
  unitKampus: string | null;
  pokjar: string | null;
  masaRegistrasiAwal: string | null;
  user: {
    id: string;
    email: string;
    namaLengkap: string;
    noHp: string | null;
    avatarUrl: string | null;
    primaryRole: UserRole;
    isActive: boolean;
  };
  prodi: {
    id: string;
    kodeProdi: string;
    namaProdi: string;
    jenjang: string;
    fakultas: string | null;
  };
  dosenPa: {
    id: string;
    nidn: string;
    user: { namaLengkap: string };
  } | null;
  biodata: MahasiswaBiodataDto | null;
  documents: MahasiswaDocumentDto[];
}

export const studentProfileApi = {
  getDetail: () => apiRequest<StudentProfileDetailDto>('/student/profile/detail', { auth: true }),
  updateContactAndSurvey: (payload: UpdateMahasiswaSelfServiceInput) =>
    apiRequest<StudentProfileDetailDto>('/student/profile/contact-and-survey', {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),
  upsertDocument: (payload: UpsertMahasiswaDocumentInput) =>
    apiRequest<MahasiswaDocumentDto>('/student/profile/documents', {
      method: 'PUT',
      auth: true,
      body: JSON.stringify(payload),
    }),
};

export const studentRequestsApi = {
  listMine: () => apiRequest<DataChangeRequestItem[]>('/student-requests/me', { auth: true }),
  create: (payload: CreateDataChangeRequestInput) =>
    apiRequest<DataChangeRequestItem>('/student-requests', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  uploadEvidence: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiRequest<{ file_url: string; sha256: string }>('/storage/upload/dispensasi', {
      method: 'POST',
      auth: true,
      body: fd,
    });
  },
};

export interface MyTicketItem {
  id: string;
  ticketNumber: string;
  subjek: string;
  status: string;
  createdAt: string;
}

export interface MyTransactionItem {
  id: string;
  orderId: string;
  itemType: string;
  amount: string | number;
  status: string;
  paymentType?: string | null;
  paidAt?: string | null;
  midtransPayloadJson?: {
    snap_token?: string;
    redirect_url?: string;
  } | null;
  createdAt: string;
}

export interface MyPmbApplicationItem {
  id: string;
  noPendaftaran: string;
  status: string;
  isRpl?: boolean;
  ktpUrl?: string | null;
  ijazahUrl?: string | null;
  pasFotoUrl?: string | null;
  transkripRplUrl?: string | null;
  cbtScore?: string | number | null;
  interviewScore?: string | number | null;
  catatanSeleksi?: string | null;
  createdAt: string;
  period: {
    id: string;
    namaGelombang: string;
    jalur: string;
    requiresCbt?: boolean;
    biayaDaftarUlang?: string | number;
  };
  prodiPilihan1: { kodeProdi: string; namaProdi: string; jenjang: string };
  prodiPilihan2?: { kodeProdi: string; namaProdi: string; jenjang: string } | null;
}

export const portalUserApi = {
  listMyTickets: () => apiRequest<MyTicketItem[]>('/tickets/me', { auth: true }),
  listMyTransactions: () => apiRequest<MyTransactionItem[]>('/billing/transactions/me', { auth: true }),
  sandboxSettleTransaction: (transactionId: string) =>
    apiRequest<{ idempotent: boolean; transaction: MyTransactionItem }>(
      `/billing/transactions/${transactionId}/sandbox-settle`,
      { method: 'POST', auth: true }
    ),
  listMyPmb: () => apiRequest<MyPmbApplicationItem[]>('/pmb/applicants/me', { auth: true }),
  updatePmbDocuments: (applicantId: string, payload: UpdatePmbDocumentsInput) =>
    apiRequest<unknown>(`/pmb/applicants/${applicantId}/documents`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),
  checkoutPmbReRegistration: (applicantId: string) =>
    apiRequest<{ transaction: { orderId: string; amount: string | number } | null }>(
      `/pmb/applicants/${applicantId}/re-register/checkout`,
      { method: 'POST', auth: true }
    ),
  updateMyProfile: (payload: UpdatePublicProfileInput) =>
    apiRequest<MeApiResponse>('/auth/me', {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),
  uploadAvatar: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiRequest<{ file_url: string; sha256: string }>('/storage/upload/avatar', {
      method: 'POST',
      auth: true,
      body: fd,
    });
  },
  updateMyAvatar: (avatarUrl: string) =>
    apiRequest<MeApiResponse>('/auth/me/avatar', {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify({ avatar_url: avatarUrl }),
    }),
};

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
      transaction: { orderId: string; amount: string | number };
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
  createTicket: (payload: CreateTicketInput) =>
    apiRequest<{ id: string; ticketNumber: string; status: string }>('/tickets', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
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
