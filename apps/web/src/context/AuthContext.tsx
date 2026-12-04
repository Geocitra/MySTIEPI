import type { LoginInput, RegisterPublicInput } from '@mystiepi/shared';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  AUTH_EXPIRED_EVENT,
  authApi,
  clearAuthTokens,
  getAccessToken,
  getRefreshToken,
  normalizeMeToSessionUser,
  refreshAccessToken,
  setAuthTokens,
  type SessionUser,
} from '../lib/api';

interface AuthContextValue {
  user: SessionUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (input: LoginInput, rememberMe?: boolean) => Promise<SessionUser>;
  registerPublic: (input: RegisterPublicInput) => Promise<SessionUser>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

let refreshMeInFlight: Promise<void> | null = null;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() =>
    Boolean(getAccessToken() || getRefreshToken())
  );

  const refreshMe = useCallback(async () => {
    if (refreshMeInFlight) {
      return refreshMeInFlight;
    }
    refreshMeInFlight = (async () => {
      let token = getAccessToken();
      if (!token && getRefreshToken()) {
        token = await refreshAccessToken();
      }
      if (!token) {
        setUser(null);
        setIsLoading(false);
        return;
      }
      try {
        const res = await authApi.me();
        setUser(normalizeMeToSessionUser(res.data));
      } catch {
        clearAuthTokens();
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    })().finally(() => {
      refreshMeInFlight = null;
    });
    return refreshMeInFlight;
  }, []);

  useEffect(() => {
    void refreshMe();
  }, [refreshMe]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'mystiepi_access_token') {
        void refreshMe();
      }
    };
    const onAuthExpired = () => {
      setUser(null);
      setIsLoading(false);
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener(AUTH_EXPIRED_EVENT, onAuthExpired);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(AUTH_EXPIRED_EVENT, onAuthExpired);
    };
  }, [refreshMe]);

  const login = useCallback(async (input: LoginInput, rememberMe = true) => {
    const res = await authApi.login(input);
    setAuthTokens(res.data.access_token, res.data.refresh_token, rememberMe);
    try {
      const meRes = await authApi.me();
      const fullUser = normalizeMeToSessionUser(meRes.data);
      setUser(fullUser);
      return fullUser;
    } catch {
      setUser(res.data.user);
      return res.data.user;
    }
  }, []);

  const registerPublic = useCallback(async (input: RegisterPublicInput) => {
    const res = await authApi.registerPublic(input);
    setAuthTokens(res.data.access_token, res.data.refresh_token);
    try {
      const meRes = await authApi.me();
      const fullUser = normalizeMeToSessionUser(meRes.data);
      setUser(fullUser);
      return fullUser;
    } catch {
      setUser(res.data.user);
      return res.data.user;
    }
  }, []);

  const logout = useCallback(async () => {
    const rt = getRefreshToken();
    clearAuthTokens();
    setUser(null);
    try {
      await authApi.logout(rt);
    } catch {
      // Tetap bersihkan token lokal walaupun server logout gagal
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        login,
        registerPublic,
        logout,
        refreshMe,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam <AuthProvider>');
  }
  return ctx;
}

export function useOptionalAuth(): AuthContextValue | null {
  return useContext(AuthContext);
}
