import { z } from 'zod';
import { USER_ROLES } from '../constants/roles.js';

export const ENROLLMENT_STATUSES = ['draft', 'approved', 'dropped'] as const;
export type EnrollmentStatus = (typeof ENROLLMENT_STATUSES)[number];

export const STUDY_SERVICE_SCHEMES = [
  'SIPAS_NON_TTM',
  'SIPAS_TTM',
  'REGULER_NON_PAKET',
] as const;
export type StudyServiceScheme = (typeof STUDY_SERVICE_SCHEMES)[number];

export const ENROLLMENT_KINDS = ['PAKET', 'REGULER', 'ULANG'] as const;
export type EnrollmentKind = (typeof ENROLLMENT_KINDS)[number];

export const GRADING_MODES = ['CAMPUS_HYBRID', 'UT_TUTON'] as const;
export type GradingMode = (typeof GRADING_MODES)[number];

export const MATA_KULIAH_CATEGORIES = ['INTI', 'NON_INTI', 'PILIHAN'] as const;
export type MataKuliahCategory = (typeof MATA_KULIAH_CATEGORIES)[number];

export const CreateProdiSchema = z.object({
  kode_prodi: z.string().trim().min(2).max(20).toUpperCase(),
  nama_prodi: z.string().trim().min(3).max(100),
  jenjang: z.enum(['D3', 'S1', 'S2']),
  fakultas: z.string().trim().min(2).max(120).optional(),
});

export const UpdateProdiSchema = CreateProdiSchema.partial().extend({
  is_active: z.boolean().optional(),
});

export const CreateTahunAkademikSchema = z
  .object({
    kode: z.string().trim().regex(/^\d{5}$/, 'Kode harus 5 digit, mis. 20261'),
    nama: z.string().trim().min(5).max(80),
    is_active: z.boolean().default(false),
    krs_start_at: z.coerce.date(),
    krs_end_at: z.coerce.date(),
  })
  .refine((d) => d.krs_end_at > d.krs_start_at, {
    message: 'Tanggal selesai KRS harus setelah tanggal mulai KRS',
    path: ['krs_end_at'],
  });

export const CreateMataKuliahSchema = z.object({
  prodi_id: z.string().uuid(),
  kode_mk: z.string().trim().min(3).max(25).toUpperCase(),
  nama_mk: z.string().trim().min(3).max(120),
  sks: z.coerce.number().int().min(1).max(6),
  semester_paket: z.coerce.number().int().min(1).max(8),
  kategori_mk: z.enum(MATA_KULIAH_CATEGORIES).default('INTI'),
  kode_waktu_ujian: z.string().trim().min(1).max(10).toUpperCase().optional(),
  kode_setara_lama: z.string().trim().min(2).max(25).toUpperCase().optional(),
  deskripsi: z.string().trim().max(1000).optional(),
});

export const CreateKelasKuliahSchema = z
  .object({
    mata_kuliah_id: z.string().uuid(),
    tahun_akademik_id: z.string().uuid(),
    dosen_id: z.string().uuid(),
    nama_kelas: z.string().trim().min(1).max(30),
    kuota: z.coerce.number().int().min(1).max(500),
    bobot_presensi: z.coerce.number().int().min(0).max(100).default(15),
    bobot_tugas: z.coerce.number().int().min(0).max(100).default(25),
    bobot_uts: z.coerce.number().int().min(0).max(100).default(30),
    bobot_uas: z.coerce.number().int().min(0).max(100).default(30),
    grading_mode: z.enum(GRADING_MODES).default('CAMPUS_HYBRID'),
    bobot_diskusi: z.coerce.number().int().min(0).max(100).default(0),
    tuton_contribution_percent: z.coerce.number().int().min(0).max(100).default(30),
    min_uas_for_tuton: z.coerce.number().int().min(0).max(100).default(30),
    metode_pembelajaran: z.string().trim().min(2).max(60).optional(),
    hari: z.string().trim().min(3).max(20).optional(),
    jam_mulai: z
      .string()
      .trim()
      .regex(/^\d{2}:\d{2}$/, 'Format jam_mulai harus HH:MM')
      .optional(),
    jam_selesai: z
      .string()
      .trim()
      .regex(/^\d{2}:\d{2}$/, 'Format jam_selesai harus HH:MM')
      .optional(),
    lokasi: z.string().trim().min(2).max(120).optional(),
    tanggal_mulai: z.coerce.date().optional(),
  })
  .refine(
    (d) =>
      d.grading_mode === 'UT_TUTON' ||
      d.bobot_presensi + d.bobot_tugas + d.bobot_uts + d.bobot_uas === 100,
    {
      message: 'Total bobot (presensi + tugas + UTS + UAS) harus tepat 100%',
      path: ['bobot_uas'],
    }
  )
  .refine((d) => !d.jam_mulai || !d.jam_selesai || d.jam_selesai > d.jam_mulai, {
    message: 'jam_selesai harus lebih lambat dari jam_mulai',
    path: ['jam_selesai'],
  })
  .refine(
    (d) =>
      d.grading_mode === 'UT_TUTON' ||
      d.bobot_presensi === undefined ||
      d.bobot_tugas === undefined ||
      d.bobot_uts === undefined ||
      d.bobot_uas === undefined ||
      d.bobot_presensi + d.bobot_tugas + d.bobot_uts + d.bobot_uas === 100,
    {
      message: 'Total bobot (presensi + tugas + UTS + UAS) harus tepat 100%',
      path: ['bobot_uas'],
    }
  );

export const UpdateKelasKuliahSchema = z
  .object({
    dosen_id: z.string().uuid().optional(),
    nama_kelas: z.string().trim().min(1).max(30).optional(),
    kuota: z.coerce.number().int().min(1).max(500).optional(),
    bobot_presensi: z.coerce.number().int().min(0).max(100).optional(),
    bobot_tugas: z.coerce.number().int().min(0).max(100).optional(),
    bobot_uts: z.coerce.number().int().min(0).max(100).optional(),
    bobot_uas: z.coerce.number().int().min(0).max(100).optional(),
    grading_mode: z.enum(GRADING_MODES).optional(),
    bobot_diskusi: z.coerce.number().int().min(0).max(100).optional(),
    tuton_contribution_percent: z.coerce.number().int().min(0).max(100).optional(),
    min_uas_for_tuton: z.coerce.number().int().min(0).max(100).optional(),
    metode_pembelajaran: z.string().trim().min(2).max(60).nullable().optional(),
    hari: z.string().trim().min(3).max(20).nullable().optional(),
    jam_mulai: z
      .string()
      .trim()
      .regex(/^\d{2}:\d{2}$/, 'Format jam_mulai harus HH:MM')
      .nullable()
      .optional(),
    jam_selesai: z
      .string()
      .trim()
      .regex(/^\d{2}:\d{2}$/, 'Format jam_selesai harus HH:MM')
      .nullable()
      .optional(),
    lokasi: z.string().trim().min(2).max(120).nullable().optional(),
    tanggal_mulai: z.coerce.date().nullable().optional(),
    is_active: z.boolean().optional(),
  })
  .refine((d) => !d.jam_mulai || !d.jam_selesai || d.jam_selesai > d.jam_mulai, {
    message: 'jam_selesai harus lebih lambat dari jam_mulai',
    path: ['jam_selesai'],
  })
  .refine(
    (d) =>
      d.grading_mode === 'UT_TUTON' ||
      d.bobot_presensi === undefined ||
      d.bobot_tugas === undefined ||
      d.bobot_uts === undefined ||
      d.bobot_uas === undefined ||
      d.bobot_presensi + d.bobot_tugas + d.bobot_uts + d.bobot_uas === 100,
    {
      message: 'Total bobot (presensi + tugas + UTS + UAS) harus tepat 100%',
      path: ['bobot_uas'],
    }
  );

export const EnrollKrsSchema = z.object({
  kelas_id: z.string().uuid(),
  mahasiswa_id: z.string().uuid().optional(),
  jenis_pengambilan: z.enum(ENROLLMENT_KINDS).optional(),
});

export const UpdateKrsPreferencesSchema = z.object({
  wilayah_ujian: z.string().trim().min(2, 'Wilayah ujian wajib dipilih').max(80),
  skema_ujian: z.enum(['Objektif', 'Uraian / THE', 'Campuran']),
  skema_layanan: z.enum(STUDY_SERVICE_SCHEMES).optional(),
});

export const UpdateTutonConsentSchema = z.object({
  items: z
    .array(
      z.object({
        enrollment_id: z.string().uuid(),
        ikut_tuton: z.boolean(),
      })
    )
    .min(1, 'Minimal satu mata kuliah harus dipilih'),
});

export const UpdateEnrollmentStatusSchema = z.object({
  status: z.enum(ENROLLMENT_STATUSES),
});

export const SiadakImportKrsItemSchema = z.object({
  nim: z.string().trim().min(3).max(30),
  kode_mk: z.string().trim().min(3).max(25).toUpperCase(),
  kode_tahun_akademik: z.string().trim().regex(/^\d{5}$/),
  nama_kelas: z.string().trim().min(1).max(30),
});

export const SiadakImportKrsSchema = z.object({
  rows: z.array(SiadakImportKrsItemSchema).min(1).max(500),
});

export const CreateAnnouncementSchema = z.object({
  judul: z.string().trim().min(3).max(160),
  konten: z.string().trim().min(10).max(5000),
  target_role: z.enum(['all', ...USER_ROLES]).default('all'),
  prodi_id: z.string().uuid().optional(),
  kelas_id: z.string().uuid().optional(),
});

export const CALENDAR_EVENT_CATEGORIES = [
  'REGISTRASI',
  'PEMBAYARAN',
  'PERKULIAHAN',
  'UJIAN',
  'YUDISIUM',
  'UMUM',
] as const;
export type CalendarEventCategory = (typeof CALENDAR_EVENT_CATEGORIES)[number];

export const CreateAcademicCalendarEventSchema = z
  .object({
    tahun_akademik_id: z.string().uuid(),
    judul: z.string().trim().min(3).max(160),
    kategori: z.enum(CALENDAR_EVENT_CATEGORIES).default('UMUM'),
    tanggal_mulai: z.coerce.date(),
    tanggal_selesai: z.coerce.date(),
    deskripsi: z.string().trim().max(1000).optional(),
    is_published: z.boolean().default(true),
  })
  .refine((d) => d.tanggal_selesai >= d.tanggal_mulai, {
    message: 'tanggal_selesai harus sama atau setelah tanggal_mulai',
    path: ['tanggal_selesai'],
  });

export const UpdateTahunAkademikSchema = z
  .object({
    kode: z.string().trim().regex(/^\d{5}$/, 'Kode harus 5 digit, mis. 20261').optional(),
    nama: z.string().trim().min(5).max(80).optional(),
    is_active: z.boolean().optional(),
    krs_start_at: z.coerce.date().optional(),
    krs_end_at: z.coerce.date().optional(),
  })
  .refine((d) => !d.krs_start_at || !d.krs_end_at || d.krs_end_at > d.krs_start_at, {
    message: 'Tanggal selesai KRS harus setelah tanggal mulai KRS',
    path: ['krs_end_at'],
  });

export const UpdateMataKuliahSchema = CreateMataKuliahSchema.partial().extend({
  is_active: z.boolean().optional(),
});

export const UpdateAcademicPolicySchema = z.object({
  nama: z.string().trim().min(3).max(120).optional(),
  min_attendance_percent: z.coerce.number().int().min(0).max(100).optional(),
  attendance_enforcement: z.enum(['warn', 'block_uas']).optional(),
  attendance_open_before_min: z.coerce.number().int().min(0).max(180).optional(),
  attendance_tolerance_min: z.coerce.number().int().min(0).max(180).optional(),
  late_submission_mode: z.enum(['require_approval', 'allow_penalty', 'reject']).optional(),
  late_penalty_per_day: z.coerce.number().int().min(0).max(100).optional(),
  exam_grace_period_sec: z.coerce.number().int().min(0).max(600).optional(),
  require_tuton_activation: z.boolean().optional(),
  enforce_session_attendance_gate: z.boolean().optional(),
  require_attendance_selfie: z.boolean().optional(),
  require_attendance_location: z.boolean().optional(),
  campus_latitude: z.coerce.number().min(-90).max(90).nullable().optional(),
  campus_longitude: z.coerce.number().min(-180).max(180).nullable().optional(),
  campus_radius_m: z.coerce.number().int().min(25).max(50000).optional(),
  late_to_alpha_ratio: z.coerce.number().int().min(0).max(20).optional(),
});

export type CreateProdiInput = z.infer<typeof CreateProdiSchema>;
export type UpdateProdiInput = z.infer<typeof UpdateProdiSchema>;
export type CreateTahunAkademikInput = z.infer<typeof CreateTahunAkademikSchema>;
export type UpdateTahunAkademikInput = z.infer<typeof UpdateTahunAkademikSchema>;
export type CreateMataKuliahInput = z.infer<typeof CreateMataKuliahSchema>;
export type UpdateMataKuliahInput = z.infer<typeof UpdateMataKuliahSchema>;
export type UpdateAcademicPolicyInput = z.infer<typeof UpdateAcademicPolicySchema>;
export type CreateKelasKuliahInput = z.infer<typeof CreateKelasKuliahSchema>;
export type UpdateKelasKuliahInput = z.infer<typeof UpdateKelasKuliahSchema>;
export type EnrollKrsInput = z.infer<typeof EnrollKrsSchema>;
export type UpdateKrsPreferencesInput = z.infer<typeof UpdateKrsPreferencesSchema>;
export type UpdateTutonConsentInput = z.infer<typeof UpdateTutonConsentSchema>;
export type UpdateEnrollmentStatusInput = z.infer<typeof UpdateEnrollmentStatusSchema>;
export type SiadakImportKrsInput = z.infer<typeof SiadakImportKrsSchema>;
export type CreateAnnouncementInput = z.infer<typeof CreateAnnouncementSchema>;
export type CreateAcademicCalendarEventInput = z.infer<typeof CreateAcademicCalendarEventSchema>;
