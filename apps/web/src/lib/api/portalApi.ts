import type {
  AuthUserDto,
  ChangePasswordInput,
  CreateDataChangeRequestInput,
  LoginInput,
  RegisterPublicInput,
  UpdateMahasiswaSelfServiceInput,
  UpdatePmbDocumentsInput,
  UpdatePublicProfileInput,
  UpsertMahasiswaDocumentInput,
} from '@mystiepi/shared';
import { ACCESS_TOKEN_KEY, apiRequest, getRefreshToken, setAuthTokens } from './core';
import type {
  DataChangeRequestItem,
  MahasiswaDocumentDto,
  MeApiResponse,
  MyPmbApplicationItem,
  MyTicketItem,
  MyTransactionItem,
  StudentProfileDetailDto,
} from './types';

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
  issueSsoCode: () =>
    apiRequest<{ code: string; expiresInSeconds: number }>('/sso/issue-code', {
      method: 'POST',
      auth: true,
    }),
};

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
    apiRequest<{
      applicant: { id: string; status: string };
      transaction: {
        id: string;
        orderId: string;
        amount: string | number;
        midtransPayloadJson?: { snap_token?: string; redirect_url?: string } | null;
      } | null;
    }>(`/pmb/applicants/${applicantId}/re-register/checkout`, { method: 'POST', auth: true }),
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
  changePassword: async (payload: ChangePasswordInput) => {
    const res = await apiRequest<{ changed: boolean; access_token: string }>(
      '/auth/change-password',
      {
        method: 'PATCH',
        auth: true,
        body: JSON.stringify(payload),
      }
    );
    if (res.data?.access_token && typeof window !== 'undefined') {
      const useLocal = Boolean(localStorage.getItem(ACCESS_TOKEN_KEY));
      setAuthTokens(res.data.access_token, undefined, useLocal);
    }
    return res;
  },
};
