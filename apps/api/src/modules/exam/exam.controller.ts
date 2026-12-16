import type { Request, Response } from 'express';
import {
  ERROR_CODES,
  type CreateBankSoalInput,
  type CreateExamInput,
  type GradeAssessorAttemptInput,
  type SaveExamAnswerInput,
} from '@mystiepi/shared';
import { AppError } from '../../shared/errors/AppError.js';
import { sendSuccess } from '../../shared/utils/response.js';
import * as examService from './exam.service.js';

function getActor(req: Request) {
  if (!req.user) {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
  }
  return req.user;
}

export async function createBankSoalController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await examService.createBankSoal(
    req.body as CreateBankSoalInput,
    actor.id,
    actor.role,
    req.ip
  );
  return sendSuccess(res, { statusCode: 201, message: 'Soal ditambahkan ke bank soal', data });
}

export async function createExamController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await examService.createExam(
    req.body as CreateExamInput,
    actor.id,
    actor.role,
    req.ip
  );
  return sendSuccess(res, { statusCode: 201, message: 'Ujian berhasil dibuat', data });
}

export async function startExamAttemptController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await examService.startExamAttempt(
    req.params.id as string,
    actor.id,
    actor.role,
    req.ip
  );
  return sendSuccess(res, { statusCode: 201, message: 'Ujian dimulai', data });
}

export async function saveExamAnswerController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await examService.saveExamAnswer(
    req.params.id as string,
    actor.id,
    req.body as SaveExamAnswerInput
  );
  return sendSuccess(res, { message: 'Jawaban tersimpan', data });
}

export async function submitExamAttemptController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await examService.submitExamAttempt(
    req.params.id as string,
    actor.id,
    req.ip
  );
  return sendSuccess(res, { message: 'Ujian berhasil dikumpulkan', data });
}

export async function reviewAssessorAttemptController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await examService.reviewAssessorAttempt(
    req.params.id as string,
    actor.id,
    actor.role,
    req.body as GradeAssessorAttemptInput,
    req.ip
  );
  return sendSuccess(res, { message: 'Penilaian asesor/dosen disimpan', data });
}

export async function listExamsByKelasController(req: Request, res: Response): Promise<Response> {
  const data = await examService.listExamsByKelas(req.params.kelasId as string);
  return sendSuccess(res, { message: 'Daftar ujian kelas', data });
}

export async function listExamsBySkemaController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await examService.listExamsBySkema(req.params.skemaId as string, actor.id, actor.role);
  return sendSuccess(res, { message: 'Daftar ujian sertifikasi', data });
}

export async function listExamsByPmbPeriodController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await examService.listExamsByPmbPeriod(
    req.params.periodId as string,
    actor.id,
    actor.role
  );
  return sendSuccess(res, { message: 'Daftar ujian CBT PMB', data });
}

export async function listExamAttemptsController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await examService.listExamAttempts(
    req.params.id as string,
    actor.id,
    actor.role
  );
  return sendSuccess(res, { message: 'Daftar attempt ujian', data });
}

export async function listBankSoalsController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const skemaId = typeof req.query.skema_id === 'string' ? req.query.skema_id : undefined;
  const mataKuliahId =
    typeof req.query.mata_kuliah_id === 'string' ? req.query.mata_kuliah_id : undefined;
  const pmbPeriodId =
    typeof req.query.pmb_period_id === 'string' ? req.query.pmb_period_id : undefined;
  const data = await examService.listBankSoals(
    { skemaId, mataKuliahId, pmbPeriodId },
    actor.id,
    actor.role
  );
  return sendSuccess(res, { message: 'Daftar bank soal', data });
}

export async function deleteBankSoalController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await examService.deleteBankSoal(
    req.params.id as string,
    actor.id,
    actor.role,
    req.ip
  );
  return sendSuccess(res, { message: 'Soal berhasil dihapus dari bank soal', data });
}

export async function getExamAttemptReviewDetailController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await examService.getExamAttemptReviewDetail(
    req.params.id as string,
    actor.id,
    actor.role
  );
  return sendSuccess(res, { message: 'Detail lembar jawaban & rubrik asesmen', data });
}
