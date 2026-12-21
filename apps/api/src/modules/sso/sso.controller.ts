import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { sendSuccess } from '../../shared/utils/response.js';
import { issueSsoCode, verifySsoCode } from './sso.service.js';

const VerifySsoBodySchema = z.object({
  code: z.string().trim().min(16).max(256),
});

export async function issueSsoCodeController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = issueSsoCode(req.user!.id);
    sendSuccess(res, { message: 'Kode SSO diterbitkan', data: result });
  } catch (err) {
    next(err);
  }
}

export async function verifySsoCodeController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = VerifySsoBodySchema.parse(req.body);
    const data = await verifySsoCode(
      body.code,
      req.get('x-service-timestamp'),
      req.get('x-service-signature')
    );
    sendSuccess(res, { message: 'Kode SSO terverifikasi', data });
  } catch (err) {
    next(err);
  }
}
