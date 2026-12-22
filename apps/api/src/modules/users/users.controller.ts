import type { Request, Response } from 'express';
import {
  ERROR_CODES,
  type AssignDosenPaInput,
  type CreateDosenInput,
  type CreateInstrukturAsesorInput,
  type CreateMahasiswaInput,
  type ListActivityLogsQuery,
  type ListUsersQuery,
  type UpdateMahasiswaAcademicInput,
  type UpdateUserStatusInput,
} from '@mystiepi/shared';
import { AppError } from '../../shared/errors/AppError.js';
import { sendSuccess } from '../../shared/utils/response.js';
import * as usersService from './users.service.js';

function getActor(req: Request) {
  if (!req.user) {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
  }
  return req.user;
}

export async function listUsersController(req: Request, res: Response): Promise<Response> {
  const result = await usersService.listUsers(req.query as unknown as ListUsersQuery);
  return sendSuccess(res, {
    message: 'Daftar pengguna',
    data: result.items,
    meta: result.meta,
  });
}

export async function createMahasiswaController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await usersService.createMahasiswa(
    req.body as CreateMahasiswaInput,
    actor.id,
    req.ip
  );
  return sendSuccess(res, { statusCode: 201, message: 'Akun mahasiswa dibuat', data });
}

export async function createDosenController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await usersService.createDosen(req.body as CreateDosenInput, actor.id, req.ip);
  return sendSuccess(res, { statusCode: 201, message: 'Akun dosen/asesor dibuat', data });
}

export async function updateUserStatusController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await usersService.updateUserStatus(
    req.params.id as string,
    req.body as UpdateUserStatusInput,
    actor.id,
    actor.role,
    req.ip
  );
  return sendSuccess(res, { message: 'Status pengguna diperbarui', data });
}

export async function assignDosenPaController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await usersService.assignDosenPa(
    req.params.id as string,
    req.body as AssignDosenPaInput,
    actor.id,
    req.ip
  );
  return sendSuccess(res, { message: 'Dosen PA mahasiswa diperbarui', data });
}

export async function createInstrukturAsesorController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await usersService.createInstrukturAsesor(
    req.body as CreateInstrukturAsesorInput,
    actor.id,
    req.ip
  );
  return sendSuccess(res, { statusCode: 201, message: 'Akun instruktur/asesor dibuat', data });
}

export async function updateMahasiswaAcademicController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await usersService.updateMahasiswaAcademic(
    req.params.id as string,
    req.body as UpdateMahasiswaAcademicInput,
    actor.id,
    req.ip
  );
  return sendSuccess(res, { message: 'Data akademik mahasiswa diperbarui', data });
}

export async function listActivityLogsController(req: Request, res: Response): Promise<Response> {
  const result = await usersService.listActivityLogs(req.query as unknown as ListActivityLogsQuery);
  return sendSuccess(res, {
    message: 'Log aktivitas sistem',
    data: result.items,
    meta: {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: Math.max(1, Math.ceil(result.total / result.limit)),
    },
  });
}
