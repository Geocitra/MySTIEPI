import type { Request, Response } from 'express';
import {
  ERROR_CODES,
  type AssignSkemaAssessorInput,
  type CreateSkemaSertifikasiInput,
  type EnrollSertifikasiInput,
  type ExternalSyncCertificateInput,
  type ListCertificatesManageQuery,
  type ProgramKind,
  type RecordTrainingAttendanceInput,
  type ReviewPraAsesmenInput,
  type RevokeCertificateInput,
  type SubmitPraAsesmenInput,
  type TrainingDeliveryMode,
  type UpdateSkemaSertifikasiInput,
} from '@mystiepi/shared';
import { AppError } from '../../shared/errors/AppError.js';
import { sendSuccess } from '../../shared/utils/response.js';
import * as certService from './certification.service.js';

function getActor(req: Request) {
  if (!req.user) {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
  }
  return req.user;
}

export async function listPublishedSkemasController(req: Request, res: Response): Promise<Response> {
  const programKind =
    typeof req.query.program_kind === 'string'
      ? (req.query.program_kind as ProgramKind)
      : undefined;
  const deliveryMode =
    typeof req.query.delivery_mode === 'string'
      ? (req.query.delivery_mode as TrainingDeliveryMode)
      : undefined;
  const data = await certService.listPublishedSkemas({ programKind, deliveryMode });
  return sendSuccess(res, { message: 'Katalog program pelatihan & sertifikasi', data });
}

export async function createSkemaController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await certService.createSkemaSertifikasi(
    req.body as CreateSkemaSertifikasiInput,
    actor.id,
    req.ip
  );
  return sendSuccess(res, { statusCode: 201, message: 'Skema sertifikasi dibuat', data });
}

export async function enrollSertifikasiController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await certService.enrollSertifikasi(
    actor.id,
    actor.role,
    req.body as EnrollSertifikasiInput,
    req.ip
  );
  return sendSuccess(res, { statusCode: 201, message: 'Pendaftaran berhasil', data });
}

export async function issueCertificateController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await certService.issueCertificateForAttempt(
    req.params.attemptId as string,
    actor.id,
    actor.role,
    req.ip
  );
  return sendSuccess(res, { statusCode: 201, message: 'Sertifikat diterbitkan', data });
}

export async function listMyCertificatesController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await certService.listMyCertificates(actor.id);
  return sendSuccess(res, { message: 'Daftar sertifikat Anda', data });
}

export async function verifyCertificatePublicController(
  req: Request,
  res: Response
): Promise<Response> {
  const data = await certService.verifyCertificatePublic(req.params.token as string);
  return sendSuccess(res, { message: 'Hasil verifikasi sertifikat', data });
}

export async function revokeCertificateController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await certService.revokeCertificate(
    req.params.id as string,
    actor.id,
    req.body as RevokeCertificateInput,
    req.ip
  );
  return sendSuccess(res, { message: 'Sertifikat dicabut', data });
}

export async function getFourAssetsController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await certService.getStudentFourAssetsSummary(actor.id);
  return sendSuccess(res, { message: 'Ringkasan Four Future Assets mahasiswa', data });
}

export async function listAllSkemasAdminController(
  _req: Request,
  res: Response
): Promise<Response> {
  const data = await certService.listAllSkemasForAdmin();
  return sendSuccess(res, { message: 'Daftar semua skema sertifikasi (Admin)', data });
}

export async function togglePublishSkemaController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const body = req.body as { is_published: boolean };
  const data = await certService.togglePublishSkema(
    req.params.id as string,
    body.is_published,
    actor.id,
    req.ip
  );
  return sendSuccess(res, {
    message: body.is_published ? 'Skema sertifikasi dipublikasikan' : 'Skema sertifikasi di-unpublish',
    data,
  });
}

export async function recordTrainingAttendanceController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await certService.recordTrainingAttendance(
    req.params.id as string,
    actor.id,
    actor.role,
    req.body as RecordTrainingAttendanceInput,
    req.ip
  );
  return sendSuccess(res, { message: 'Kehadiran pelatihan dicatat', data });
}

export async function updateSkemaController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await certService.updateSkemaSertifikasi(
    req.params.id as string,
    req.body as UpdateSkemaSertifikasiInput,
    actor.id,
    req.ip
  );
  return sendSuccess(res, { message: 'Skema sertifikasi diperbarui', data });
}

export async function listSkemaAssessorsController(
  req: Request,
  res: Response
): Promise<Response> {
  const data = await certService.listSkemaAssessors(req.params.id as string);
  return sendSuccess(res, { message: 'Daftar instruktur & asesor skema', data });
}

export async function assignSkemaAssessorController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await certService.assignSkemaAssessor(
    req.params.id as string,
    req.body as AssignSkemaAssessorInput,
    actor.id,
    req.ip
  );
  return sendSuccess(res, { statusCode: 201, message: 'Instruktur/asesor ditugaskan ke skema', data });
}

export async function removeSkemaAssessorController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await certService.removeSkemaAssessor(
    req.params.id as string,
    req.params.userId as string,
    actor.id,
    req.ip
  );
  return sendSuccess(res, { message: 'Penugasan instruktur/asesor dihapus', data });
}

export async function listCertificatesAdminController(
  req: Request,
  res: Response
): Promise<Response> {
  const data = await certService.listCertificatesForAdmin(
    req.query as unknown as ListCertificatesManageQuery
  );
  return sendSuccess(res, { message: 'Daftar sertifikat terbit (Admin)', data });
}

export async function getAcademyOverviewController(
  _req: Request,
  res: Response
): Promise<Response> {
  const data = await certService.getAcademyOverview();
  return sendSuccess(res, { message: 'Ringkasan operasional STIEPI Academy & Pelatihan', data });
}

export async function listSkemaEnrollmentsController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await certService.listEnrollmentsBySkema(
    req.params.id as string,
    actor.id,
    actor.role
  );
  return sendSuccess(res, { message: 'Daftar peserta skema', data });
}

export async function listMyAssessorSkemasController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await certService.listMyAssessorSkemas(actor.id, actor.role);
  return sendSuccess(res, { message: 'Daftar skema tugas instruktur/asesor', data });
}

export async function getAssessorOverviewController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await certService.getAssessorOverview(actor.id, actor.role);
  return sendSuccess(res, { message: 'Ringkasan tugas instruktur & asesor', data });
}

export async function submitPraAsesmenController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await certService.submitPraAsesmen(
    req.params.id as string,
    actor.id,
    req.body as SubmitPraAsesmenInput,
    req.ip
  );
  return sendSuccess(res, { message: 'Berkas pra-asesmen APL-01/02 diajukan', data });
}

export async function reviewPraAsesmenController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await certService.reviewPraAsesmen(
    req.params.id as string,
    actor.id,
    actor.role,
    req.body as ReviewPraAsesmenInput,
    req.ip
  );
  return sendSuccess(res, { message: 'Verifikasi pra-asesmen disimpan', data });
}

export async function listMyEnrollmentsController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await certService.listMyEnrollments(actor.id);
  return sendSuccess(res, { message: 'Daftar pendaftaran pelatihan & sertifikasi Anda', data });
}

export async function syncExternalCertificateController(
  req: Request,
  res: Response
): Promise<Response> {
  const signatureHeader =
    typeof req.headers['x-external-signature'] === 'string'
      ? req.headers['x-external-signature']
      : undefined;
  const data = await certService.syncExternalCertificate(
    req.body as ExternalSyncCertificateInput,
    signatureHeader,
    req.ip
  );
  return sendSuccess(res, {
    statusCode: data.idempotent ? 200 : 201,
    message: data.idempotent
      ? 'Sertifikat eksternal sudah tersinkron sebelumnya'
      : 'Sertifikat eksternal berhasil disinkronkan',
    data,
  });
}

export async function downloadCertificatePdfController(req: Request, res: Response): Promise<void> {
  const actor = getActor(req);
  const { filename, buffer } = await certService.getCertificatePdfForUser(
    req.params.id as string,
    actor.id,
    actor.role
  );
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(buffer);
}
