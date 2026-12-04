import type { Request, Response } from 'express';
import {
  ERROR_CODES,
  type CreateDispensasiInput,
  type ReviewDispensasiInput,
} from '@mystiepi/shared';
import { AppError } from '../../shared/errors/AppError.js';
import { sendSuccess } from '../../shared/utils/response.js';
import * as dispensationService from './dispensation.service.js';

function getActor(req: Request) {
  if (!req.user) {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
  }
  return req.user;
}

export async function createDispensasiController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await dispensationService.createDispensasi(
    actor.id,
    req.body as CreateDispensasiInput,
    req.ip
  );
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Pengajuan izin/dispensasi berhasil dikirim',
    data,
  });
}

export async function reviewDispensasiController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await dispensationService.reviewDispensasi(
    req.params.id as string,
    actor.id,
    actor.role,
    req.body as ReviewDispensasiInput,
    req.ip
  );
  return sendSuccess(res, {
    message: 'Review izin/dispensasi berhasil disimpan',
    data,
  });
}

export async function listMyDispensationsController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await dispensationService.listMyDispensations(actor.id);
  return sendSuccess(res, { message: 'Daftar pengajuan dispensasi Anda', data });
}

export async function listDispensationsByKelasController(
  req: Request,
  res: Response
): Promise<Response> {
  const data = await dispensationService.listDispensationsByKelas(req.params.kelasId as string);
  return sendSuccess(res, { message: 'Daftar pengajuan dispensasi kelas', data });
}
