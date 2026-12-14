import type { Request, Response } from 'express';
import {
  ERROR_CODES,
  type CreateLiveSessionInput,
  type EndLiveSessionInput,
} from '@mystiepi/shared';
import { AppError } from '../../shared/errors/AppError.js';
import { sendSuccess } from '../../shared/utils/response.js';
import * as liveclassService from './liveclass.service.js';

function getActor(req: Request) {
  if (!req.user) {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
  }
  return req.user;
}

export async function listLiveSessionsController(req: Request, res: Response): Promise<Response> {
  const data = await liveclassService.listLiveSessionsByKelas(req.params.kelasId as string);
  return sendSuccess(res, { message: 'Daftar live session kelas', data });
}

export async function createLiveSessionController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await liveclassService.createLiveSession(
    req.params.kelasId as string,
    req.body as CreateLiveSessionInput,
    actor.id,
    req.ip
  );
  return sendSuccess(res, { statusCode: 201, message: 'Live session dijadwalkan', data });
}

export async function joinLiveSessionController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await liveclassService.joinLiveSession(
    req.params.id as string,
    actor.id,
    actor.role,
    req.ip
  );
  const message =
    data.mode === 'external'
      ? 'Tautan ruang tatap maya eksternal siap dibuka'
      : 'Token LiveKit berhasil dibuat';
  return sendSuccess(res, { message, data });
}

export async function endLiveSessionController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await liveclassService.endLiveSession(
    req.params.id as string,
    actor.id,
    actor.role,
    req.body as EndLiveSessionInput,
    req.ip
  );
  return sendSuccess(res, { message: 'Live session diakhiri', data });
}
