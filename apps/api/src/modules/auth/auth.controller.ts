import type { Request, Response } from 'express';
import {
  ERROR_CODES,
  type ChangePasswordInput,
  type LoginInput,
  type RegisterPublicInput,
  type UpdatePublicProfileInput,
} from '@mystiepi/shared';
import { env } from '../../config/env.js';
import { AppError } from '../../shared/errors/AppError.js';
import { sendSuccess } from '../../shared/utils/response.js';
import * as authService from './auth.service.js';

const REFRESH_COOKIE_NAME = 'mystiepi_refresh_token';

function setRefreshCookie(res: Response, refreshToken: string): void {
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/api/v1/auth',
  });
}

export async function loginController(req: Request, res: Response): Promise<Response> {
  const input = req.body as LoginInput;
  const result = await authService.login(input, {
    ipAddress: req.ip ?? null,
    userAgent: req.get('user-agent') ?? null,
  });

  setRefreshCookie(res, result.refreshToken);

  return sendSuccess(res, {
    message: 'Login berhasil',
    data: {
      user: result.user,
      access_token: result.accessToken,
    },
  });
}

export async function registerPublicController(req: Request, res: Response): Promise<Response> {
  const input = req.body as RegisterPublicInput;
  const result = await authService.registerPublic(input, {
    ipAddress: req.ip ?? null,
    userAgent: req.get('user-agent') ?? null,
  });

  setRefreshCookie(res, result.refreshToken);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Registrasi peserta umum berhasil',
    data: {
      user: result.user,
      access_token: result.accessToken,
    },
  });
}

export async function refreshController(req: Request, res: Response): Promise<Response> {
  const cookieToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
  const bodyToken = (req.body as { refresh_token?: string } | undefined)?.refresh_token;
  const rawToken = cookieToken || bodyToken;

  if (!rawToken) {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Refresh token tidak ditemukan');
  }

  const pair = await authService.refreshSession(rawToken, {
    ipAddress: req.ip ?? null,
    userAgent: req.get('user-agent') ?? null,
  });

  setRefreshCookie(res, pair.refreshToken);

  return sendSuccess(res, {
    message: 'Token berhasil diperbarui',
    data: {
      access_token: pair.accessToken,
    },
  });
}

export async function logoutController(req: Request, res: Response): Promise<Response> {
  const cookieToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
  const bodyToken = (req.body as { refresh_token?: string } | undefined)?.refresh_token;

  await authService.logout(cookieToken || bodyToken);

  res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/v1/auth' });

  return sendSuccess(res, {
    message: 'Logout berhasil',
    data: null,
  });
}

export async function getMeController(req: Request, res: Response): Promise<Response> {
  if (!req.user) {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
  }
  const profile = await authService.getMe(req.user.id);
  return sendSuccess(res, {
    message: 'Profil pengguna berhasil dimuat',
    data: profile,
  });
}

export async function updateMeController(req: Request, res: Response): Promise<Response> {
  if (!req.user) {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
  }
  const profile = await authService.updateMyProfile(
    req.user.id,
    req.body as UpdatePublicProfileInput,
    req.ip
  );
  return sendSuccess(res, {
    message: 'Profil berhasil diperbarui',
    data: profile,
  });
}

export async function updateMyAvatarController(req: Request, res: Response): Promise<Response> {
  if (!req.user) {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
  }
  const { avatar_url } = req.body as { avatar_url: string };
  const profile = await authService.updateMyAvatar(req.user.id, avatar_url, req.ip);
  return sendSuccess(res, {
    message: 'Foto profil berhasil diperbarui',
    data: profile,
  });
}

export async function changePasswordController(req: Request, res: Response): Promise<Response> {
  if (!req.user) {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
  }
  const result = await authService.changePassword(req.user.id, req.body as ChangePasswordInput, {
    ipAddress: req.ip ?? null,
    userAgent: req.get('user-agent') ?? null,
  });
  setRefreshCookie(res, result.refreshToken);
  return sendSuccess(res, {
    message: 'Password berhasil diperbarui',
    data: { changed: result.changed, access_token: result.accessToken },
  });
}
