import type { Request, Response } from 'express';
import {
  ERROR_CODES,
  hasAnyRole,
  ROLE_GROUPS,
  type CreateAcademicCalendarEventInput,
  type CreateAnnouncementInput,
  type CreateKelasKuliahInput,
  type CreateMataKuliahInput,
  type CreateProdiInput,
  type CreateTahunAkademikInput,
  type EnrollKrsInput,
  type SiadakImportKrsInput,
  type UpdateAcademicPolicyInput,
  type UpdateEnrollmentStatusInput,
  type UpdateKelasKuliahInput,
  type UpdateKrsPreferencesInput,
  type UpdateMataKuliahInput,
  type UpdateProdiInput,
  type UpdateTahunAkademikInput,
  type UpdateTutonConsentInput,
} from '@mystiepi/shared';
import { AppError } from '../../shared/errors/AppError.js';
import { sendSuccess } from '../../shared/utils/response.js';
import * as academicService from './academic.service.js';

function getActor(req: Request) {
  if (!req.user) {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Autentikasi diperlukan');
  }
  return req.user;
}

export async function listProdisController(_req: Request, res: Response): Promise<Response> {
  const data = await academicService.listProdis();
  return sendSuccess(res, { message: 'Daftar program studi', data });
}

export async function createProdiController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await academicService.createProdi(req.body as CreateProdiInput, actor.id, req.ip);
  return sendSuccess(res, { statusCode: 201, message: 'Program studi dibuat', data });
}

export async function updateProdiController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await academicService.updateProdi(
    req.params.id as string,
    req.body as UpdateProdiInput,
    actor.id,
    req.ip
  );
  return sendSuccess(res, { message: 'Program studi diperbarui', data });
}

export async function listTahunAkademiksController(_req: Request, res: Response): Promise<Response> {
  const data = await academicService.listTahunAkademiks();
  return sendSuccess(res, { message: 'Daftar tahun akademik', data });
}

export async function createTahunAkademikController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await academicService.createTahunAkademik(
    req.body as CreateTahunAkademikInput,
    actor.id,
    req.ip
  );
  return sendSuccess(res, { statusCode: 201, message: 'Tahun akademik dibuat', data });
}

export async function activateTahunAkademikController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await academicService.activateTahunAkademik(
    req.params.id as string,
    actor.id,
    req.ip
  );
  return sendSuccess(res, { message: 'Tahun akademik diaktifkan', data });
}

export async function updateTahunAkademikController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await academicService.updateTahunAkademik(
    req.params.id as string,
    req.body as UpdateTahunAkademikInput,
    actor.id,
    req.ip
  );
  return sendSuccess(res, { message: 'Tahun akademik diperbarui', data });
}

export async function deleteTahunAkademikController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await academicService.deleteTahunAkademik(
    req.params.id as string,
    actor.id,
    req.ip
  );
  return sendSuccess(res, { message: 'Tahun akademik dihapus', data });
}

export async function listMataKuliahsController(req: Request, res: Response): Promise<Response> {
  const prodiId = typeof req.query.prodi_id === 'string' ? req.query.prodi_id : undefined;
  const data = await academicService.listMataKuliahs(prodiId);
  return sendSuccess(res, { message: 'Daftar mata kuliah', data });
}

export async function createMataKuliahController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await academicService.createMataKuliah(
    req.body as CreateMataKuliahInput,
    actor.id,
    req.ip
  );
  return sendSuccess(res, { statusCode: 201, message: 'Mata kuliah dibuat', data });
}

export async function updateMataKuliahController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await academicService.updateMataKuliah(
    req.params.id as string,
    req.body as UpdateMataKuliahInput,
    actor.id,
    req.ip
  );
  return sendSuccess(res, { message: 'Mata kuliah diperbarui', data });
}

export async function deleteMataKuliahController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await academicService.deleteMataKuliah(
    req.params.id as string,
    actor.id,
    req.ip
  );
  return sendSuccess(res, { message: 'Mata kuliah diproses', data });
}

export async function getAcademicPolicyController(_req: Request, res: Response): Promise<Response> {
  const data = await academicService.getDefaultAcademicPolicy();
  return sendSuccess(res, { message: 'Kebijakan akademik aktif', data });
}

export async function updateAcademicPolicyController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await academicService.updateDefaultAcademicPolicy(
    req.body as UpdateAcademicPolicyInput,
    actor.id,
    req.ip
  );
  return sendSuccess(res, { message: 'Kebijakan akademik diperbarui', data });
}

export async function listKelasKuliahsController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const taId =
    typeof req.query.tahun_akademik_id === 'string' ? req.query.tahun_akademik_id : undefined;
  const prodiId = typeof req.query.prodi_id === 'string' ? req.query.prodi_id : undefined;
  const includeInactive =
    req.query.include_inactive === 'true' && hasAnyRole(actor.role, ROLE_GROUPS.ACADEMIC_ADMIN);
  const data = await academicService.listKelasKuliahs({
    tahunAkademikId: taId,
    prodiId,
    includeInactive,
    actorUserId: actor.id,
    actorRole: actor.role,
  });
  return sendSuccess(res, { message: 'Daftar kelas kuliah', data });
}

export async function createKelasKuliahController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await academicService.createKelasKuliah(
    req.body as CreateKelasKuliahInput,
    actor.id,
    req.ip
  );
  return sendSuccess(res, { statusCode: 201, message: 'Kelas kuliah dibuat', data });
}

export async function updateKelasKuliahController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await academicService.updateKelasKuliah(
    req.params.id as string,
    req.body as UpdateKelasKuliahInput,
    actor.id,
    req.ip
  );
  return sendSuccess(res, { message: 'Kelas kuliah diperbarui', data });
}

export async function enrollKrsController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await academicService.enrollKrs(
    actor.id,
    actor.role,
    req.body as EnrollKrsInput,
    req.ip
  );
  return sendSuccess(res, { statusCode: 201, message: 'KRS berhasil didaftarkan', data });
}

export async function updateEnrollmentStatusController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const body = req.body as UpdateEnrollmentStatusInput;
  const data = await academicService.updateEnrollmentStatus(
    req.params.id as string,
    body.status,
    actor.id,
    actor.role,
    req.ip
  );
  return sendSuccess(res, { message: 'Status enrollment diperbarui', data });
}

export async function siadakImportKrsController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await academicService.siadakImportKrs(
    req.body as SiadakImportKrsInput,
    actor.id,
    req.ip
  );
  return sendSuccess(res, { message: 'Import KRS SIADAK selesai diproses', data });
}

export async function listAnnouncementsController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const kelasId = typeof req.query.kelas_id === 'string' ? req.query.kelas_id : undefined;
  const data = await academicService.listAnnouncements(actor.role, kelasId, actor.id);
  return sendSuccess(res, { message: 'Daftar pengumuman', data });
}

export async function createAnnouncementController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await academicService.createAnnouncement(
    req.body as CreateAnnouncementInput,
    actor.id,
    actor.role,
    req.ip
  );
  return sendSuccess(res, { statusCode: 201, message: 'Pengumuman dipublikasikan', data });
}

export async function getMyKrsController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await academicService.getMyKrs(actor.id);
  return sendSuccess(res, { message: 'Daftar KRS mahasiswa', data });
}

export async function listEnrollmentsByKelasController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await academicService.listEnrollmentsByKelas(
    req.params.id as string,
    actor.id,
    actor.role
  );
  return sendSuccess(res, { message: 'Daftar peserta kelas', data });
}

export async function getStudentOverviewController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await academicService.getStudentAcademicOverview(actor.id);
  return sendSuccess(res, { message: 'Ringkasan akademik mahasiswa', data });
}

export async function listDosenAdviseesController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await academicService.listDosenAdvisees(actor.id);
  return sendSuccess(res, { message: 'Daftar mahasiswa bimbingan PA', data });
}

export async function getAdminOverviewController(
  _req: Request,
  res: Response
): Promise<Response> {
  const data = await academicService.getAdminAcademicOverview();
  return sendSuccess(res, { message: 'Ringkasan operasional Biro Akademik', data });
}

export async function activateTutonController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await academicService.activateTutonForEnrollment(
    req.params.id as string,
    actor.id,
    req.ip
  );
  return sendSuccess(res, { message: 'Tutorial Online (Tuton) berhasil diaktivasi', data });
}

export async function acceptTataTertibController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await academicService.acceptTataTertibForEnrollment(
    req.params.id as string,
    actor.id,
    req.ip
  );
  return sendSuccess(res, {
    message: 'Tata Tertib Tuton berhasil disetujui',
    data,
  });
}

export async function listCalendarEventsController(req: Request, res: Response): Promise<Response> {
  const tahunAkademikId =
    typeof req.query.tahun_akademik_id === 'string' ? req.query.tahun_akademik_id : undefined;
  const includeDraft =
    hasAnyRole(req.user?.role, ROLE_GROUPS.ACADEMIC_ADMIN) && req.query.include_draft === 'true';
  const data = await academicService.listAcademicCalendarEvents(tahunAkademikId, includeDraft);
  return sendSuccess(res, { message: 'Kalender akademik berhasil dimuat', data });
}

export async function createCalendarEventController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await academicService.createAcademicCalendarEvent(
    req.body as CreateAcademicCalendarEventInput,
    actor.id,
    req.ip
  );
  return sendSuccess(res, { statusCode: 201, message: 'Agenda kalender akademik ditambahkan', data });
}

export async function deleteCalendarEventController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  await academicService.deleteAcademicCalendarEvent(req.params.id as string, actor.id, req.ip);
  return sendSuccess(res, { message: 'Agenda kalender akademik dihapus', data: null });
}

export async function getStudentScheduleController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const tahunAkademikId =
    typeof req.query.tahun_akademik_id === 'string' ? req.query.tahun_akademik_id : undefined;
  const data = await academicService.getStudentSchedule(actor.id, tahunAkademikId);
  return sendSuccess(res, { message: 'Jadwal TTM / Tuweb / Praktik mahasiswa', data });
}

export async function getDosenOverviewController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await academicService.getDosenOverview(actor.id);
  return sendSuccess(res, { message: 'Ringkasan aktivitas & antrean tugas dosen', data });
}

export async function downloadStudentKtpuPdfController(req: Request, res: Response): Promise<void> {
  const actor = getActor(req);
  const { filename, buffer } = await academicService.getStudentKtpuPdfBuffer(actor.id);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(buffer);
}

export async function getKrsWorkspaceMetaController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await academicService.getKrsWorkspaceMeta(actor.id);
  return sendSuccess(res, { message: 'Metadata workspace registrasi KRS', data });
}

export async function updateKrsPreferencesController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await academicService.updateKrsPreferences(
    actor.id,
    req.body as UpdateKrsPreferencesInput,
    req.ip
  );
  return sendSuccess(res, { message: 'Preferensi wilayah & skema ujian disimpan', data });
}

export async function generateKrsRegistrationBillingController(
  req: Request,
  res: Response
): Promise<Response> {
  const actor = getActor(req);
  const data = await academicService.generateKrsRegistrationBilling(actor.id, req.ip);
  return sendSuccess(res, {
    statusCode: data.idempotent ? 200 : 201,
    message: data.idempotent
      ? 'Billing registrasi KRS aktif sudah tersedia'
      : 'Billing registrasi KRS berhasil diterbitkan',
    data,
  });
}

export async function getTutonConsentListController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await academicService.getTutonConsentList(actor.id);
  return sendSuccess(res, { message: 'Daftar kesediaan Tutorial Online (Tuton)', data });
}

export async function updateTutonConsentController(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);
  const data = await academicService.updateTutonConsent(
    actor.id,
    req.body as UpdateTutonConsentInput,
    req.ip
  );
  return sendSuccess(res, { message: 'Kesediaan mengikuti Tuton berhasil diperbarui', data });
}

export async function previewAcademicCodeController(req: Request, res: Response): Promise<Response> {
  const q = req.query;
  const data = await academicService.previewAcademicCode({
    type: String(q.type ?? '') as academicService.PreviewAcademicCodeInput['type'],
    prodi_id: typeof q.prodi_id === 'string' ? q.prodi_id : undefined,
    angkatan: typeof q.angkatan === 'string' && q.angkatan ? Number(q.angkatan) : undefined,
    semester_paket:
      typeof q.semester_paket === 'string' && q.semester_paket ? Number(q.semester_paket) : undefined,
    mata_kuliah_id: typeof q.mata_kuliah_id === 'string' ? q.mata_kuliah_id : undefined,
    tahun_akademik_id: typeof q.tahun_akademik_id === 'string' ? q.tahun_akademik_id : undefined,
    nama_prodi: typeof q.nama_prodi === 'string' ? q.nama_prodi : undefined,
    tahun: typeof q.tahun === 'string' && q.tahun ? Number(q.tahun) : undefined,
    semester_ke:
      q.semester_ke === '1' || q.semester_ke === '2' || q.semester_ke === '3'
        ? q.semester_ke
        : undefined,
  });
  return sendSuccess(res, { message: 'Preview kode berhasil dibuat', data });
}
