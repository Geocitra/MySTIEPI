import { ERROR_CODES } from '@mystiepi/shared';

const API_BASE =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ||
  'http://localhost:5000/api/v1';

export const API_ORIGIN = API_BASE.replace(/\/api\/v1$/, '');
export const ACCESS_TOKEN_KEY = 'mystiepi_access_token';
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

export async function fetchAuthenticatedBlobUrl(fileUrl: string): Promise<string> {
  const full = fileUrl.startsWith('http') ? fileUrl : `${API_ORIGIN}${fileUrl}`;
  let token = getAccessToken();
  let res = await fetch(full, {
    credentials: 'include',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (res.status === 401) {
    const nextToken = await refreshAccessToken();
    if (nextToken) {
      token = nextToken;
      res = await fetch(full, {
        credentials: 'include',
        headers: { Authorization: `Bearer ${token}` },
      });
    }
  }
  if (!res.ok) {
    throw new Error(`Gagal membuka berkas pustaka (${res.status})`);
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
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
      const useLocal = Boolean(
        localStorage.getItem(REFRESH_TOKEN_KEY) || localStorage.getItem(ACCESS_TOKEN_KEY)
      );
      setAuthTokens(json.data.access_token, json.data.refresh_token, useLocal);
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

  const contentType = res.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    throw new ApiClientError(
      res.status,
      ERROR_CODES.INTERNAL_ERROR,
      `Server mengembalikan respons non-JSON (HTTP ${res.status})`
    );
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
