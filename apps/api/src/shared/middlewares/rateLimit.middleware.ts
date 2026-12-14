import type { NextFunction, Request, Response } from 'express';
import { ERROR_CODES } from '@mystiepi/shared';
import { env } from '../../config/env.js';
import { sendError } from '../utils/response.js';

export interface RateLimiterOptions {
  windowMs: number;
  maxRequests: number;
  message?: string;
  keyPrefix?: string;
  enableInTest?: boolean;
  skip?: (req: Request) => boolean;
}

interface BucketEntry {
  count: number;
  resetAt: number;
}

/**
 * Lightweight in-memory fixed-window rate limiter with standard headers.
 * Skips by default when NODE_ENV === 'test' unless explicitly enabled.
 */
export function createRateLimiter(options: RateLimiterOptions) {
  const buckets = new Map<string, BucketEntry>();
  const prefix = options.keyPrefix ?? 'rl';

  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of buckets.entries()) {
      if (entry.resetAt <= now) {
        buckets.delete(key);
      }
    }
  }, Math.max(options.windowMs, 60_000));
  cleanupTimer.unref?.();

  return (req: Request, res: Response, next: NextFunction): void => {
    if (env.NODE_ENV === 'test' && !options.enableInTest) {
      next();
      return;
    }
    if (options.skip?.(req)) {
      next();
      return;
    }

    const now = Date.now();
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${prefix}:${clientIp}`;

    let entry = buckets.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + options.windowMs };
      buckets.set(key, entry);
    }

    entry.count += 1;
    const remaining = Math.max(0, options.maxRequests - entry.count);
    const resetSeconds = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));

    res.setHeader('RateLimit-Limit', String(options.maxRequests));
    res.setHeader('RateLimit-Remaining', String(remaining));
    res.setHeader('RateLimit-Reset', String(resetSeconds));

    if (entry.count > options.maxRequests) {
      res.setHeader('Retry-After', String(resetSeconds));
      sendError(
        res,
        429,
        ERROR_CODES.RATE_LIMITED,
        options.message ?? 'Terlalu banyak permintaan. Silakan coba lagi beberapa saat.'
      );
      return;
    }

    next();
  };
}

export const authRateLimiter = createRateLimiter({
  keyPrefix: 'auth',
  windowMs: 15 * 60 * 1000,
  maxRequests: 25,
  message: 'Terlalu banyak percobaan autentikasi. Silakan tunggu 15 menit.',
});

export const publicChatRateLimiter = createRateLimiter({
  keyPrefix: 'public-chat',
  windowMs: 60 * 1000,
  maxRequests: 12,
  message: 'Terlalu banyak pertanyaan dalam 1 menit. Silakan tunggu sejenak.',
});

export const publicFormRateLimiter = createRateLimiter({
  keyPrefix: 'public-form',
  windowMs: 10 * 60 * 1000,
  maxRequests: 15,
  message: 'Batas pengajuan formulir sementara tercapai. Silakan tunggu beberapa menit.',
});

export const publicUploadRateLimiter = createRateLimiter({
  keyPrefix: 'public-upload',
  windowMs: 10 * 60 * 1000,
  maxRequests: 20,
  skip: (req) => req.params.category !== 'pmb',
  message: 'Batas unggah berkas PMB sementara tercapai. Silakan coba lagi nanti.',
});

export const publicTrackingRateLimiter = createRateLimiter({
  keyPrefix: 'public-track',
  windowMs: 60 * 1000,
  maxRequests: 30,
  message: 'Terlalu banyak permintaan pelacakan dalam 1 menit. Silakan tunggu sejenak.',
});
