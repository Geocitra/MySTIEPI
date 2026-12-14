import type { Request, Response } from 'express';
import {
  ERROR_CODES,
  type ClaimPmbApplicantInput,
  type ConvertPmbToMahasiswaInput,
  type CreatePmbPeriodInput,
  type RegisterPmbApplicantInput,
  type ReviewPmbApplicantInput,
  type UpdatePmbDocumentsInput,
} from '@mystiepi/shared';
import { AppError } from '../../shared/errors/AppError.js';
import { sendSuccess } from '../../shared/utils/response.js';
import * as pmbService from './pmb.service.js';

function getActor(req: Request) {
  if (!req.user) {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
  }
  return req.user;
}

export async function listActivePmbPeriodsController(
  _req: Request,
  res: Response
): Promise<Response> {
  const data = await pmbService.listActivePmbPeriods();
  return sendSuccess(res, { message: 'Daftar gelombang PMB aktif', data });
}

export async function listAllPmbPeriodsController(
  _req: Request,
  res: Response
): Promise<Response> {
  const data = await pmbService.listAllPmbPeriods();
  return sendSuccess(res, { message: 'Daftar semua gelombang PMB', data });
}

export async function createPmbPeriodController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await pmbService.createPmbPeriod(
    req.body as CreatePmbPeriodInput,
    actor.id,
    req.ip
  );
  return sendSuccess(res, { statusCode: 201, message: 'Gelombang PMB dibuat', data });
}

export async function registerPmbApplicantController(
  req: Request,
  res: Response
): Promise<Response> {
  const data = await pmbService.registerPmbApplicant(
    req.body as RegisterPmbApplicantInput,
    req.user ? { id: req.user.id, role: req.user.role } : null,
    req.ip
  );
  return sendSuccess(res, { statusCode: 201, message: 'Pendaftaran PMB berhasil', data });
}

export async function trackPmbApplicantController(
  req: Request,
  res: Response
): Promise<Response> {
  const data = await pmbService.trackPmbApplicant(req.params.noPendaftaran as string);
  return sendSuccess(res, { message: 'Status pendaftaran PMB', data });
}

export async function reviewPmbApplicantController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await pmbService.reviewPmbApplicant(
    req.params.id as string,
    req.body as ReviewPmbApplicantInput,
    actor.id,
    req.ip
  );
  return sendSuccess(res, { message: 'Status pendaftar PMB diperbarui', data });
}

export async function convertPmbToMahasiswaController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await pmbService.convertPmbToMahasiswa(
    req.params.id as string,
    req.body as ConvertPmbToMahasiswaInput,
    actor.id,
    req.ip
  );
  return sendSuccess(res, { statusCode: 201, message: 'Pendaftar dikonversi menjadi Mahasiswa', data });
}

export async function listPmbApplicantsController(req: Request, res: Response): Promise<Response> {
  const periodId = typeof req.query.period_id === 'string' ? req.query.period_id : undefined;
  const status = typeof req.query.status === 'string' ? req.query.status : undefined;
  const data = await pmbService.listPmbApplicants({
    periodId,
    status: status as Parameters<typeof pmbService.listPmbApplicants>[0]['status'],
  });
  return sendSuccess(res, { message: 'Daftar pendaftar PMB', data });
}

export async function listMyPmbApplicationsController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await pmbService.listMyPmbApplications(actor.id);
  return sendSuccess(res, { message: 'Daftar pendaftaran PMB Anda', data });
}

export async function updatePmbDocumentsController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await pmbService.updatePmbDocuments(
    req.params.id as string,
    actor.id,
    req.body as UpdatePmbDocumentsInput,
    req.ip
  );
  return sendSuccess(res, { message: 'Berkas PMB berhasil diperbarui', data });
}

export async function checkoutReRegistrationController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await pmbService.checkoutReRegistration(
    req.params.id as string,
    actor.id,
    req.ip
  );
  return sendSuccess(res, { statusCode: 201, message: 'Tagihan daftar ulang PMB dibuat', data });
}

export async function claimPmbApplicantController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await pmbService.claimPmbApplicant(
    actor.id,
    req.body as ClaimPmbApplicantInput,
    req.ip
  );
  return sendSuccess(res, { message: 'Aplikasi PMB berhasil dihubungkan ke akun Anda', data });
}
