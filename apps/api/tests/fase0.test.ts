import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { Prisma } from '@prisma/client';
import {
  ERROR_CODES,
  LoginSchema,
  RegisterPublicSchema,
} from '@mystiepi/shared';
import { createApp } from '../src/app.js';
import { AppError } from '../src/shared/errors/AppError.js';
import { requireRole } from '../src/shared/middlewares/auth.middleware.js';
import { errorMiddleware } from '../src/shared/middlewares/error.middleware.js';
import { validateRequest } from '../src/shared/middlewares/validate.middleware.js';

describe('Fase 0 - Shared Contracts & Validation', () => {
  it('validates LoginSchema and rejects short password', () => {
    const ok = LoginSchema.safeParse({ identifier: '021429309', password: 'password123' });
    assert.equal(ok.success, true);

    const bad = LoginSchema.safeParse({ identifier: 'ab', password: '123' });
    assert.equal(bad.success, false);
  });

  it('validates RegisterPublicSchema and normalizes email', () => {
    const ok = RegisterPublicSchema.safeParse({
      nama_lengkap: 'Budi Santoso',
      email: 'Budi@Example.COM',
      no_hp: '081234567890',
      password: 'Password123',
      instansi: 'Bank Nagari',
    });
    assert.equal(ok.success, true);
    if (ok.success) {
      assert.equal(ok.data.email, 'budi@example.com');
    }

    const badPhone = RegisterPublicSchema.safeParse({
      nama_lengkap: 'Budi Santoso',
      email: 'budi@example.com',
      no_hp: '12345',
      password: 'Password123',
    });
    assert.equal(badPhone.success, false);
  });
});

describe('Fase 0 - Middlewares & Error Mapping', () => {
  it('validateRequest forwards AppError(400) on invalid body', () => {
    const middleware = validateRequest({ body: LoginSchema });
    let capturedErr: unknown = null;

    middleware(
      { body: { identifier: '', password: '' }, params: {}, query: {} } as never,
      {} as never,
      (err?: unknown) => {
        capturedErr = err ?? null;
      }
    );

    assert.ok(capturedErr instanceof AppError);
    assert.equal(capturedErr.statusCode, 400);
    assert.equal(capturedErr.errorCode, ERROR_CODES.VALIDATION_ERROR);
    assert.ok(Array.isArray(capturedErr.details) && capturedErr.details.length > 0);
  });

  it('requireRole blocks unauthenticated and unauthorized roles', () => {
    const guard = requireRole(['admin_akademik']);
    let errUnauth: unknown = null;
    guard({} as never, {} as never, (err?: unknown) => {
      errUnauth = err ?? null;
    });
    assert.ok(errUnauth instanceof AppError);
    assert.equal(errUnauth.statusCode, 401);

    let errForbidden: unknown = null;
    guard(
      { user: { id: 'u1', role: 'peserta_umum' } } as never,
      {} as never,
      (err?: unknown) => {
        errForbidden = err ?? null;
      }
    );
    assert.ok(errForbidden instanceof AppError);
    assert.equal(errForbidden.statusCode, 403);
    assert.equal(errForbidden.errorCode, ERROR_CODES.FORBIDDEN);

    let errAllowed: unknown = null;
    guard(
      { user: { id: 'u2', role: 'admin_akademik' } } as never,
      {} as never,
      (err?: unknown) => {
        errAllowed = err ?? null;
      }
    );
    assert.equal(errAllowed, null);
  });

  it('errorMiddleware maps Prisma P2002 to 409 CONFLICT', () => {
    let statusCaptured = 0;
    let bodyCaptured: Record<string, unknown> = {};

    const mockRes = {
      status(code: number) {
        statusCaptured = code;
        return this;
      },
      json(payload: Record<string, unknown>) {
        bodyCaptured = payload;
        return this;
      },
    };

    const prismaErr = new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
      code: 'P2002',
      clientVersion: '6.19.3',
    });

    errorMiddleware(prismaErr, {} as never, mockRes as never, (() => {}) as never);
    assert.equal(statusCaptured, 409);
    assert.equal(bodyCaptured.success, false);
    assert.equal(bodyCaptured.error_code, ERROR_CODES.CONFLICT);
  });
});

describe('Fase 0 - Express App HTTP Envelope', () => {
  it('GET /health returns 200 and unknown route returns 404 NOT_FOUND', async () => {
    const app = createApp();
    const server = http.createServer(app);

    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });

    try {
      const addr = server.address();
      assert.ok(addr && typeof addr !== 'string');
      const baseUrl = `http://127.0.0.1:${addr.port}`;

      const healthRes = await fetch(`${baseUrl}/health`);
      assert.equal(healthRes.status, 200);
      const healthBody = (await healthRes.json()) as {
        success: boolean;
        data: { service: string };
      };
      assert.equal(healthBody.success, true);
      assert.equal(healthBody.data.service, 'mystiepi-api');

      const notFoundRes = await fetch(`${baseUrl}/api/v1/tidak-ada`);
      assert.equal(notFoundRes.status, 404);
      const notFoundBody = (await notFoundRes.json()) as {
        success: boolean;
        error_code: string;
      };
      assert.equal(notFoundBody.success, false);
      assert.equal(notFoundBody.error_code, ERROR_CODES.NOT_FOUND);
    } finally {
      await new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    }
  });
});
