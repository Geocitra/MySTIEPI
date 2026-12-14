import type { Request, Response } from 'express';
import {
  ERROR_CODES,
  type BatchScoreForumInput,
  type ReopenNilaiInput,
  type UpsertNilaiAkhirInput,
} from '@mystiepi/shared';
import { AppError } from '../../shared/errors/AppError.js';
import { sendSuccess } from '../../shared/utils/response.js';
import * as gradingService from './grading.service.js';

function getActor(req: Request) {
  if (!req.user) {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
  }
  return req.user;
}

export async function upsertNilaiAkhirController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await gradingService.upsertNilaiAkhir(
    req.params.enrollmentId as string,
    actor.id,
    actor.role,
    req.body as UpsertNilaiAkhirInput,
    req.ip
  );
  return sendSuccess(res, { message: 'Nilai akhir diperbarui', data });
}

export async function finalizeNilaiAkhirController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await gradingService.finalizeNilaiAkhir(
    req.params.id as string,
    actor.id,
    actor.role,
    req.ip
  );
  return sendSuccess(res, { message: 'Nilai akhir difinalisasi', data });
}

export async function reopenNilaiAkhirController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await gradingService.reopenNilaiAkhir(
    req.params.id as string,
    actor.id,
    req.body as ReopenNilaiInput,
    req.ip
  );
  return sendSuccess(res, { message: 'Kunci nilai dibuka kembali', data });
}

export async function getMyLkamController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await gradingService.getMyLkam(actor.id);
  return sendSuccess(res, { message: 'Data LKAM mahasiswa', data });
}

export async function getMyIpsController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const tahunAkademikId =
    typeof req.query.tahun_akademik_id === 'string' && req.query.tahun_akademik_id.trim()
      ? req.query.tahun_akademik_id.trim()
      : undefined;
  const data = await gradingService.getMyIps(actor.id, tahunAkademikId);
  return sendSuccess(res, { message: 'Daftar nilai ujian & IPS mahasiswa', data });
}

export async function getSuggestedGradesController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await gradingService.computeSuggestedGrades(
    req.params.enrollmentId as string,
    actor.id,
    actor.role
  );
  return sendSuccess(res, { message: 'Saran nilai otomatis dari presensi, tugas, dan ujian', data });
}

export async function getStudentClassGradingSummaryController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await gradingService.getStudentClassGradingSummary(
    req.params.kelasId as string,
    actor.id
  );
  return sendSuccess(res, { message: 'Rincian progres dan nilai kelas mahasiswa', data });
}

export async function getGraduationReadinessController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await gradingService.getGraduationReadiness(actor.id);
  return sendSuccess(res, { message: 'Status kelayakan yudisium & kelulusan mahasiswa', data });
}

export async function downloadMyLkamPdfController(req: Request, res: Response): Promise<void> {
  const actor = getActor(req);
  const { filename, buffer } = await gradingService.getMyLkamPdfBuffer(actor.id);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(buffer);
}

export async function getDiscussionParticipantsForGradingController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await gradingService.getDiscussionParticipantsForGrading(
    req.params.kelasId as string,
    req.params.discussionId as string,
    actor.id,
    actor.role
  );
  return sendSuccess(res, { message: 'Daftar peserta & skor diskusi forum', data });
}

export async function upsertDiscussionScoresController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await gradingService.upsertDiscussionScores(
    req.params.kelasId as string,
    req.params.discussionId as string,
    actor.id,
    actor.role,
    req.body as BatchScoreForumInput,
    req.ip
  );
  return sendSuccess(res, { message: 'Nilai diskusi forum berhasil disimpan', data });
}
