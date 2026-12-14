import { z } from 'zod';

export const ACADEMY_CATEGORIES = [
  'LANGUAGE_COMM',
  'DIGITAL_TECH',
  'CREATIVE_MEDIA',
  'BUSINESS_MGMT',
  'FINANCE_ACCOUNTING',
  'PROF_SERVICES',
] as const;
export type AcademyCategory = (typeof ACADEMY_CATEGORIES)[number];

export const CERTIFICATE_TYPES = [
  'COURSE_COMPLETION',
  'BNSP_COMPETENCY',
  'INDUSTRY_VENDOR',
] as const;
export type CertificateType = (typeof CERTIFICATE_TYPES)[number];

export const EXAM_TYPES = ['quiz', 'uts', 'uas', 'sertifikasi', 'tryout', 'pmb_seleksi'] as const;
export type ExamType = (typeof EXAM_TYPES)[number];

export const SOAL_TYPES = ['pg', 'esai', 'studi_kasus'] as const;
export type SoalType = (typeof SOAL_TYPES)[number];

export const ATTEMPT_STATUSES = [
  'in_progress',
  'submitted',
  'auto_submitted',
  'pending_assessor_review',
  'graded',
  'excused',
] as const;
export type AttemptStatus = (typeof ATTEMPT_STATUSES)[number];

export const CERTIFICATE_STATUSES = ['active', 'revoked'] as const;
export type CertificateStatus = (typeof CERTIFICATE_STATUSES)[number];

export const PROGRAM_KINDS = ['PELATIHAN', 'SERTIFIKASI_LSP'] as const;
export type ProgramKind = (typeof PROGRAM_KINDS)[number];

export const TRAINING_DELIVERY_MODES = ['ONLINE', 'OFFLINE', 'BLENDED'] as const;
export type TrainingDeliveryMode = (typeof TRAINING_DELIVERY_MODES)[number];

export const PROGRAM_AUDIENCES = ['MAHASISWA_ONLY', 'UMUM_EXTERNAL', 'ALL'] as const;
export type ProgramAudience = (typeof PROGRAM_AUDIENCES)[number];

export const TRAINING_ATTENDANCE_STATUSES = [
  'registered',
  'attending',
  'completed',
  'failed',
] as const;
export type TrainingAttendanceStatus = (typeof TRAINING_ATTENDANCE_STATUSES)[number];

export const SKEMA_ASSIGNMENT_ROLES = ['INSTRUKTUR', 'ASESOR'] as const;
export type SkemaAssignmentRole = (typeof SKEMA_ASSIGNMENT_ROLES)[number];

export const PRA_ASESMEN_STATUSES = [
  'NOT_SUBMITTED',
  'SUBMITTED',
  'APPROVED',
  'REVISION_NEEDED',
] as const;
export type PraAsesmenStatus = (typeof PRA_ASESMEN_STATUSES)[number];

export const CreateSkemaSertifikasiSchema = z
  .object({
    kode_skema: z.string().trim().min(3).max(30).toUpperCase(),
    nama_skema: z.string().trim().min(3).max(160),
    deskripsi: z.string().trim().max(3000).optional(),
    academy_category: z.enum(ACADEMY_CATEGORIES),
    certificate_type: z.enum(CERTIFICATE_TYPES),
    program_kind: z.enum(PROGRAM_KINDS).default('PELATIHAN'),
    delivery_mode: z.enum(TRAINING_DELIVERY_MODES).default('ONLINE'),
    target_audience: z.enum(PROGRAM_AUDIENCES).default('ALL'),
    lokasi_offline: z.string().trim().max(200).optional(),
    jadwal_mulai: z.coerce.date().optional(),
    jadwal_selesai: z.coerce.date().optional(),
    prerequisite_skema_id: z.string().uuid().optional(),
    external_portal_url: z.string().trim().url().max(500).optional(),
    issuer_name: z.string().trim().min(3).max(160),
    lsp_scheme_code: z.string().trim().max(60).optional(),
    is_counted_for_graduation: z.boolean().default(true),
    biaya: z.coerce.number().min(0).default(0),
    durasi_menit: z.coerce.number().int().min(5).max(360),
    passing_grade: z.coerce.number().min(1).max(100).default(75),
    max_attempts: z.coerce.number().int().min(1).max(10).default(2),
    masa_berlaku_bulan: z.coerce.number().int().min(1).max(120).optional(),
    is_published: z.boolean().default(false),
  })
  .refine(
    (d) =>
      d.delivery_mode === 'ONLINE' ||
      (typeof d.lokasi_offline === 'string' && d.lokasi_offline.trim().length >= 3),
    {
      message: 'lokasi_offline wajib diisi untuk pelatihan OFFLINE atau BLENDED',
      path: ['lokasi_offline'],
    }
  )
  .refine(
    (d) => !d.jadwal_mulai || !d.jadwal_selesai || d.jadwal_selesai >= d.jadwal_mulai,
    {
      message: 'jadwal_selesai tidak boleh sebelum jadwal_mulai',
      path: ['jadwal_selesai'],
    }
  );

export const EnrollSertifikasiSchema = z.object({
  skema_id: z.string().uuid(),
  referral_code: z.string().trim().max(30).optional(),
});

export const CreateBankSoalSchema = z.object({
  skema_id: z.string().uuid().optional(),
  mata_kuliah_id: z.string().uuid().optional(),
  pmb_period_id: z.string().uuid().optional(),
  tipe: z.enum(SOAL_TYPES),
  pertanyaan: z.string().trim().min(5).max(5000),
  opsi_json: z.record(z.string(), z.string()).optional(),
  kunci_jawaban: z.string().trim().min(1).max(2000),
  bobot_poin: z.coerce.number().int().min(1).max(100).default(1),
});

export const CreateExamSchema = z
  .object({
    kelas_id: z.string().uuid().optional(),
    sesi_id: z.string().uuid().optional(),
    skema_id: z.string().uuid().optional(),
    pmb_period_id: z.string().uuid().optional(),
    jenis: z.enum(EXAM_TYPES),
    judul: z.string().trim().min(3).max(160),
    window_start: z.coerce.date(),
    window_end: z.coerce.date(),
    durasi_menit: z.coerce.number().int().min(5).max(360),
    jumlah_soal: z.coerce.number().int().min(1).max(200),
    is_randomized: z.boolean().default(true),
    passing_grade: z.coerce.number().min(0).max(100).default(70),
    max_attempts: z.coerce.number().int().min(1).max(10).default(1),
  })
  .refine((d) => d.window_end > d.window_start, {
    message: 'window_end harus setelah window_start',
    path: ['window_end'],
  })
  .refine((d) => Boolean(d.kelas_id) || Boolean(d.skema_id) || Boolean(d.pmb_period_id), {
    message: 'Exam harus terikat ke kelas_id, skema_id, atau pmb_period_id',
    path: ['kelas_id'],
  });

export const SaveExamAnswerSchema = z.object({
  soal_id: z.string().uuid(),
  jawaban: z.string().max(10000),
  tab_switch_increment: z.coerce.number().int().min(0).max(10).default(0),
});

export const GradeAssessorAttemptSchema = z.object({
  manual_score_points: z.coerce.number().min(0).max(1000),
  catatan_asesor: z.string().trim().max(2000).optional(),
  is_competent: z.boolean().optional(),
});

export const UpsertNilaiAkhirSchema = z.object({
  skor_presensi: z.coerce.number().min(0).max(100),
  skor_diskusi: z.coerce.number().min(0).max(100).optional(),
  skor_tugas: z.coerce.number().min(0).max(100),
  skor_uts: z.coerce.number().min(0).max(100).optional(),
  skor_uas: z.coerce.number().min(0).max(100),
});

export const ReopenNilaiSchema = z.object({
  reason: z.string().trim().min(10, 'Alasan reopen nilai wajib diisi minimal 10 karakter').max(500),
});

export const RevokeCertificateSchema = z.object({
  reason: z.string().trim().min(5).max(500),
});

export const RecordTrainingAttendanceSchema = z.object({
  status: z.enum(TRAINING_ATTENDANCE_STATUSES),
  notes: z.string().trim().max(500).optional(),
  issue_training_certificate: z.boolean().default(true),
});

export const ExternalSyncCertificateSchema = z.object({
  identifier: z.string().trim().min(3).max(120), // NIM atau Email mahasiswa
  kode_skema: z.string().trim().min(3).max(30).toUpperCase(),
  nomor_sertifikat: z.string().trim().min(5).max(80),
  issuer_name: z.string().trim().min(3).max(160),
  issued_at: z.coerce.date().optional(),
  pdf_url: z.string().trim().url().max(500).optional(),
});

export const UpdateSkemaSertifikasiSchema = z
  .object({
    nama_skema: z.string().trim().min(3).max(160).optional(),
    deskripsi: z.string().trim().max(3000).nullable().optional(),
    academy_category: z.enum(ACADEMY_CATEGORIES).optional(),
    certificate_type: z.enum(CERTIFICATE_TYPES).optional(),
    program_kind: z.enum(PROGRAM_KINDS).optional(),
    delivery_mode: z.enum(TRAINING_DELIVERY_MODES).optional(),
    target_audience: z.enum(PROGRAM_AUDIENCES).optional(),
    lokasi_offline: z.string().trim().max(200).nullable().optional(),
    jadwal_mulai: z.coerce.date().nullable().optional(),
    jadwal_selesai: z.coerce.date().nullable().optional(),
    prerequisite_skema_id: z.string().uuid().nullable().optional(),
    external_portal_url: z.string().trim().url().max(500).nullable().optional(),
    issuer_name: z.string().trim().min(3).max(160).optional(),
    lsp_scheme_code: z.string().trim().max(60).nullable().optional(),
    is_counted_for_graduation: z.boolean().optional(),
    biaya: z.coerce.number().min(0).optional(),
    durasi_menit: z.coerce.number().int().min(5).max(360).optional(),
    passing_grade: z.coerce.number().min(1).max(100).optional(),
    max_attempts: z.coerce.number().int().min(1).max(10).optional(),
    masa_berlaku_bulan: z.coerce.number().int().min(1).max(120).nullable().optional(),
    is_published: z.boolean().optional(),
  })
  .refine(
    (d) => !d.jadwal_mulai || !d.jadwal_selesai || d.jadwal_selesai >= d.jadwal_mulai,
    {
      message: 'jadwal_selesai tidak boleh sebelum jadwal_mulai',
      path: ['jadwal_selesai'],
    }
  );

export const AssignSkemaAssessorSchema = z.object({
  user_id: z.string().uuid(),
  assignment_role: z.enum(SKEMA_ASSIGNMENT_ROLES).default('ASESOR'),
});

export const ListCertificatesManageQuerySchema = z.object({
  skema_id: z.string().uuid().optional(),
  status: z.enum(CERTIFICATE_STATUSES).optional(),
  search: z.string().trim().max(120).optional(),
});

export const SubmitPraAsesmenSchema = z.object({
  portfolio_url: z.string().trim().url('URL portofolio harus valid').max(500),
  self_assessment_notes: z.string().trim().min(10, 'Catatan asesmen mandiri min. 10 karakter').max(3000),
});

export const ReviewPraAsesmenSchema = z.object({
  status: z.enum(['APPROVED', 'REVISION_NEEDED']),
  note: z.string().trim().min(3, 'Catatan verifikasi asesor wajib diisi').max(1000),
});

export type CreateSkemaSertifikasiInput = z.infer<typeof CreateSkemaSertifikasiSchema>;
export type EnrollSertifikasiInput = z.infer<typeof EnrollSertifikasiSchema>;
export type CreateBankSoalInput = z.infer<typeof CreateBankSoalSchema>;
export type CreateExamInput = z.infer<typeof CreateExamSchema>;
export type SaveExamAnswerInput = z.infer<typeof SaveExamAnswerSchema>;
export type GradeAssessorAttemptInput = z.infer<typeof GradeAssessorAttemptSchema>;
export type UpsertNilaiAkhirInput = z.infer<typeof UpsertNilaiAkhirSchema>;
export type ReopenNilaiInput = z.infer<typeof ReopenNilaiSchema>;
export type RevokeCertificateInput = z.infer<typeof RevokeCertificateSchema>;
export type RecordTrainingAttendanceInput = z.infer<typeof RecordTrainingAttendanceSchema>;
export type ExternalSyncCertificateInput = z.infer<typeof ExternalSyncCertificateSchema>;
export type UpdateSkemaSertifikasiInput = z.infer<typeof UpdateSkemaSertifikasiSchema>;
export type AssignSkemaAssessorInput = z.infer<typeof AssignSkemaAssessorSchema>;
export type ListCertificatesManageQuery = z.infer<typeof ListCertificatesManageQuerySchema>;
export type SubmitPraAsesmenInput = z.infer<typeof SubmitPraAsesmenSchema>;
export type ReviewPraAsesmenInput = z.infer<typeof ReviewPraAsesmenSchema>;
