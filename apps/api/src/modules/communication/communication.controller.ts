import type { Request, Response } from 'express';
import {
  ERROR_CODES,
  type CreateDiscussionInput,
  type SendChatMessageInput,
  type SendPrivateChatInput,
  type UpdateDiscussionInput,
} from '@mystiepi/shared';
import { AppError } from '../../shared/errors/AppError.js';
import { sendSuccess } from '../../shared/utils/response.js';
import * as commService from './communication.service.js';

function getActor(req: Request) {
  if (!req.user) {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
  }
  return req.user;
}

export async function listDiscussionsByKelasController(
  req: Request,
  res: Response
): Promise<Response> {
  const data = await commService.listDiscussionsByKelas(req.params.kelasId as string);
  return sendSuccess(res, { message: 'Daftar ruang diskusi kelas', data });
}

export async function createDiscussionController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await commService.createDiscussion(
    req.params.kelasId as string,
    req.body as CreateDiscussionInput,
    actor.id,
    req.ip
  );
  return sendSuccess(res, { statusCode: 201, message: 'Ruang diskusi dibuat', data });
}

export async function updateDiscussionController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await commService.updateDiscussion(
    req.params.id as string,
    req.body as UpdateDiscussionInput,
    actor.id,
    actor.role,
    req.ip
  );
  return sendSuccess(res, { message: 'Pengaturan forum diskusi diperbarui', data });
}

export async function listChatMessagesController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await commService.listChatMessages(
    req.params.id as string,
    actor.id,
    actor.role
  );
  return sendSuccess(res, { message: 'Riwayat pesan diskusi', data });
}

export async function postChatMessageController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await commService.postChatMessage(
    req.params.id as string,
    actor.id,
    actor.role,
    req.body as SendChatMessageInput
  );
  return sendSuccess(res, { statusCode: 201, message: 'Pesan terkirim', data });
}

export async function listPrivateMessagesController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await commService.listPrivateMessages(actor.id, req.params.id as string);
  return sendSuccess(res, { message: 'Riwayat pesan privat', data });
}

export async function sendPrivateMessageController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await commService.sendPrivateMessage(
    actor.id,
    req.body as SendPrivateChatInput
  );
  return sendSuccess(res, { statusCode: 201, message: 'Pesan privat terkirim', data });
}
