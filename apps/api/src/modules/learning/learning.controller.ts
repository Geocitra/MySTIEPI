import type { Request, Response } from 'express';
import {
  ERROR_CODES,
  type BulkImportPresensiInput,
  type ControlSesiAttendanceInput,
  type CreateBahanAjarInput,
  type CreateSesiKuliahInput,
  type CreateSubModulInput,
  type CreateTugasInput,
  type GradeTugasInput,
  type InitTutonTemplateInput,
  type RecordPresensiInput,
  type RescheduleSesiKuliahInput,
  type SaveBapInput,
  type SubmitTugasInput,
  type SubmitTutorFeedbackInput,
  type UpdateBahanAjarInput,
  type UpdateSesiKuliahInput,
  type UpdateSubModulInput,
} from '@mystiepi/shared';
import { AppError } from '../../shared/errors/AppError.js';
import { sendSuccess } from '../../shared/utils/response.js';
import * as learningService from './learning.service.js';

function getActor(req: Request) {
  if (!req.user) {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
  }
  return req.user;
}

export async function listSesiByKelasController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await learningService.listSesiByKelas(
    req.params.kelasId as string,
    actor.id,
    actor.role
  );
  return sendSuccess(res, { message: 'Daftar sesi kuliah', data });
}

export async function initTutonTemplateController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await learningService.initTutonTemplate(
    req.params.kelasId as string,
    actor.id,
    actor.role,
    req.body as InitTutonTemplateInput,
    req.ip
  );
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Template Tuton (Sesi 0–8 & Forum Diskusi) diinisialisasi',
    data,
  });
}

export async function trackBahanAjarAccessController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await learningService.trackBahanAjarAccess(
    req.params.id as string,
    actor.id,
    actor.role,
    req.ip
  );
  return sendSuccess(res, { message: 'Akses bahan ajar tercatat', data });
}

export async function createSesiKuliahController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await learningService.createSesiKuliah(
    req.params.kelasId as string,
    req.body as CreateSesiKuliahInput,
    actor.id,
    req.ip
  );
  return sendSuccess(res, { statusCode: 201, message: 'Sesi kuliah dibuat', data });
}

export async function listRbvBahanAjarController(req: Request, res: Response): Promise<Response> {
  const mkId = typeof req.query.mata_kuliah_id === 'string' ? req.query.mata_kuliah_id : undefined;
  const data = await learningService.listRbvBahanAjar(mkId);
  return sendSuccess(res, { message: 'Daftar bahan ajar Ruang Baca Virtual', data });
}

export async function createBahanAjarController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await learningService.createBahanAjar(
    req.body as CreateBahanAjarInput,
    actor.id,
    actor.role,
    req.ip
  );
  return sendSuccess(res, { statusCode: 201, message: 'Bahan ajar ditambahkan', data });
}

export async function listTugasByKelasController(req: Request, res: Response): Promise<Response> {
  const data = await learningService.listTugasByKelas(req.params.kelasId as string);
  return sendSuccess(res, { message: 'Daftar tugas kelas', data });
}

export async function listSubmissionsByTugasController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await learningService.listSubmissionsByTugas(
    req.params.id as string,
    actor.id,
    actor.role
  );
  return sendSuccess(res, { message: 'Daftar submission tugas', data });
}

export async function recordPresensiController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await learningService.recordPresensi(
    req.params.kelasId as string,
    actor.id,
    actor.role,
    req.body as RecordPresensiInput,
    req.ip
  );
  return sendSuccess(res, { message: 'Presensi tercatat', data });
}

export async function getSesiPresensiRosterController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await learningService.getSesiAttendanceRoster(
    req.params.id as string,
    actor.id,
    actor.role
  );
  return sendSuccess(res, { message: 'Daftar hadir sesi', data });
}

export async function getKelasPresensiMatrixController(
  req: Request,
  res: Response
): Promise<Response> {
  const data = await learningService.getKelasAttendanceMatrix(req.params.kelasId as string);
  return sendSuccess(res, { message: 'Matriks rekap kehadiran kelas', data });
}

export async function controlSesiAttendanceController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await learningService.controlSesiAttendance(
    req.params.id as string,
    actor.id,
    actor.role,
    req.body as ControlSesiAttendanceInput,
    req.ip
  );
  return sendSuccess(res, { message: 'Kontrol presensi sesi diperbarui', data });
}

export async function bulkImportSesiPresensiController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await learningService.bulkImportSesiPresensi(
    req.params.id as string,
    actor.id,
    actor.role,
    req.body as BulkImportPresensiInput,
    req.ip
  );
  return sendSuccess(res, { message: 'Rekap presensi massal berhasil diproses', data });
}

export async function saveSesiBapController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await learningService.saveSesiBap(
    req.params.id as string,
    actor.id,
    actor.role,
    req.body as SaveBapInput,
    req.ip
  );
  return sendSuccess(res, { message: 'Berita Acara Perkuliahan (BAP) disimpan', data });
}

export async function createTugasController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await learningService.createTugas(
    req.params.kelasId as string,
    req.body as CreateTugasInput,
    actor.id,
    req.ip
  );
  return sendSuccess(res, { statusCode: 201, message: 'Tugas dibuat', data });
}

export async function submitTugasController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await learningService.submitTugas(
    req.params.id as string,
    actor.id,
    req.body as SubmitTugasInput,
    req.ip
  );
  return sendSuccess(res, { statusCode: 201, message: 'Tugas berhasil dikumpulkan', data });
}

export async function gradeTugasController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await learningService.gradeTugasSubmission(
    req.params.id as string,
    actor.id,
    actor.role,
    req.body as GradeTugasInput,
    req.ip
  );
  return sendSuccess(res, { message: 'Penilaian tugas disimpan', data });
}

export async function getMySubmissionController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await learningService.getMySubmissionForTugas(
    req.params.id as string,
    actor.id
  );
  return sendSuccess(res, { message: 'Status submission tugas mahasiswa', data });
}

export async function getMyPresensiSummaryController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await learningService.getMyPresensiSummary(
    req.params.kelasId as string,
    actor.id
  );
  return sendSuccess(res, { message: 'Ringkasan presensi mahasiswa', data });
}

export async function getAdminBapRecapController(
  _req: Request,
  res: Response
): Promise<Response> {
  const data = await learningService.getAdminBapRecap();
  return sendSuccess(res, { message: 'Rekap BAP & pengajaran kelas', data });
}

export async function getTutorFeedbackController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await learningService.getTutorFeedbackSummary(
    req.params.kelasId as string,
    actor.id,
    actor.role
  );
  return sendSuccess(res, { message: 'Status evaluasi tutor kelas', data });
}

export async function submitTutorFeedbackController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await learningService.submitAnonymousTutorFeedback(
    req.params.kelasId as string,
    actor.id,
    req.body as SubmitTutorFeedbackInput,
    req.ip
  );
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Evaluasi tutor anonim berhasil dikirim',
    data,
  });
}

export async function updateSesiKuliahController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await learningService.updateSesiKuliah(
    req.params.id as string,
    req.body as UpdateSesiKuliahInput,
    actor.id,
    actor.role,
    req.ip
  );
  return sendSuccess(res, { message: 'Sesi kuliah diperbarui', data });
}

export async function deleteSesiKuliahController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await learningService.deleteSesiKuliah(
    req.params.id as string,
    actor.id,
    actor.role,
    req.ip
  );
  return sendSuccess(res, { message: 'Sesi kuliah dihapus', data });
}

export async function rescheduleSesiKuliahController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await learningService.rescheduleSesiKuliah(
    req.params.id as string,
    req.body as RescheduleSesiKuliahInput,
    actor.id,
    actor.role,
    req.ip
  );
  return sendSuccess(res, { message: 'Jadwal sesi dipindahkan & mahasiswa diberitahu', data });
}

export async function updateBahanAjarController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await learningService.updateBahanAjar(
    req.params.id as string,
    req.body as UpdateBahanAjarInput,
    actor.id,
    actor.role,
    req.ip
  );
  return sendSuccess(res, { message: 'Bahan ajar diperbarui', data });
}

export async function deleteBahanAjarController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await learningService.deleteBahanAjar(
    req.params.id as string,
    actor.id,
    actor.role,
    req.ip
  );
  return sendSuccess(res, { message: 'Bahan ajar dihapus', data });
}

export async function listAdminRescheduledSessionsController(
  _req: Request,
  res: Response
): Promise<Response> {
  const data = await learningService.listAdminRescheduledSessions();
  return sendSuccess(res, { message: 'Daftar riwayat pindah jadwal sesi', data });
}

export async function createSubModulSesiController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await learningService.createSubModulSesi(
    req.params.id as string,
    req.body as CreateSubModulInput,
    actor.id,
    actor.role,
    req.ip
  );
  return sendSuccess(res, { statusCode: 201, message: 'Sub-modul sesi berhasil dibuat', data });
}

export async function updateSubModulSesiController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await learningService.updateSubModulSesi(
    req.params.id as string,
    req.body as UpdateSubModulInput,
    actor.id,
    actor.role,
    req.ip
  );
  return sendSuccess(res, { message: 'Sub-modul sesi diperbarui', data });
}

export async function deleteSubModulSesiController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await learningService.deleteSubModulSesi(
    req.params.id as string,
    actor.id,
    actor.role,
    req.ip
  );
  return sendSuccess(res, { message: 'Sub-modul sesi dihapus', data });
}
