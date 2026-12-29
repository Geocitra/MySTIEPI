import { z } from 'zod';

export const DELIVERY_MODES = ['ONLINE_ASYNC', 'ONLINE_SYNC', 'OFFLINE_CAMPUS'] as const;
export type DeliveryMode = (typeof DELIVERY_MODES)[number];

export const ATTENDANCE_GATE_MODES = ['scheduled_auto', 'lecturer_manual'] as const;
export type AttendanceGateMode = (typeof ATTENDANCE_GATE_MODES)[number];

export const ALLOWED_VIDEO_EMBED_HOSTS = [
  'youtube.com',
  'www.youtube.com',
  'youtu.be',
  'vimeo.com',
  'player.vimeo.com',
  'drive.google.com',
] as const;

export function isAllowedVideoEmbedUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return (ALLOWED_VIDEO_EMBED_HOSTS as readonly string[]).includes(host);
  } catch {
    return false;
  }
}

export const BAHAN_AJAR_TYPES = ['pdf', 'video', 'slide', 'link'] as const;
export type BahanAjarType = (typeof BAHAN_AJAR_TYPES)[number];

export const PRESENSI_STATUSES = ['hadir', 'terlambat', 'izin', 'sakit', 'alpha'] as const;
export type PresensiStatus = (typeof PRESENSI_STATUSES)[number];

export const PRESENSI_SOURCES = [
  'live_session',
  'akses_materi',
  'manual_dosen',
  'dispensasi',
] as const;
export type PresensiSource = (typeof PRESENSI_SOURCES)[number];

export const SUBMISSION_STATUSES = ['submitted', 'graded', 'revision_needed'] as const;
export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number];

export const DISPENSATION_TARGET_TYPES = ['sesi', 'tugas', 'exam'] as const;
export type DispensationTargetType = (typeof DISPENSATION_TARGET_TYPES)[number];

export const DISPENSATION_KINDS = ['sakit', 'izin', 'dinas_kerja'] as const;
export type DispensationKind = (typeof DISPENSATION_KINDS)[number];

export const DISPENSATION_STATUSES = ['pending', 'approved', 'rejected'] as const;
export type DispensationStatus = (typeof DISPENSATION_STATUSES)[number];

export const CreateSesiKuliahSchema = z
  .object({
    pertemuan_ke: z.coerce.number().int().min(0).max(32),
    judul: z.string().trim().min(3).max(160),
    deskripsi: z.string().trim().max(2000).optional(),
    delivery_mode: z.enum(DELIVERY_MODES).default('ONLINE_ASYNC'),
    attendance_gate_mode: z.enum(ATTENDANCE_GATE_MODES).default('scheduled_auto'),
    unlock_at: z.coerce.date().optional(),
    lock_at: z.coerce.date().optional(),
  })
  .refine((d) => !d.unlock_at || !d.lock_at || d.lock_at > d.unlock_at, {
    message: 'lock_at harus lebih lambat dari unlock_at',
    path: ['lock_at'],
  });

export const UpdateSesiKuliahSchema = z
  .object({
    judul: z.string().trim().min(3).max(160).optional(),
    deskripsi: z.string().trim().max(2000).nullable().optional(),
    delivery_mode: z.enum(DELIVERY_MODES).optional(),
    attendance_gate_mode: z.enum(ATTENDANCE_GATE_MODES).optional(),
    unlock_at: z.coerce.date().nullable().optional(),
    lock_at: z.coerce.date().nullable().optional(),
  })
  .refine((d) => !d.unlock_at || !d.lock_at || d.lock_at > d.unlock_at, {
    message: 'lock_at harus lebih lambat dari unlock_at',
    path: ['lock_at'],
  });

export const RescheduleSesiKuliahSchema = z
  .object({
    reason: z.string().trim().min(5, 'Alasan pindah jadwal minimal 5 karakter').max(1000),
    action: z.enum(['move_schedule', 'convert_async']),
    new_delivery_mode: z.enum(DELIVERY_MODES).optional(),
    new_unlock_at: z.coerce.date(),
    new_lock_at: z.coerce.date(),
    preserve_present_records: z.boolean().default(true),
    reset_late_and_alpha: z.boolean().default(true),
  })
  .refine((d) => d.new_lock_at > d.new_unlock_at, {
    message: 'Waktu selesai pengganti harus lebih lambat dari waktu mulai pengganti',
    path: ['new_lock_at'],
  });

export const CreateSubModulSchema = z.object({
  judul: z.string().trim().min(3).max(160),
  deskripsi: z.string().trim().max(2000).nullable().optional(),
  urutan: z.coerce.number().int().min(0).max(999).default(0),
});

export const UpdateSubModulSchema = z.object({
  judul: z.string().trim().min(3).max(160).optional(),
  deskripsi: z.string().trim().max(2000).nullable().optional(),
  urutan: z.coerce.number().int().min(0).max(999).optional(),
});

export const CreateBahanAjarSchema = z
  .object({
    mata_kuliah_id: z.string().uuid(),
    sesi_id: z.string().uuid().optional(),
    sub_modul_id: z.string().uuid().nullable().optional(),
    judul: z.string().trim().min(3).max(160),
    tipe: z.enum(BAHAN_AJAR_TYPES),
    file_url: z.string().trim().min(1).max(500),
    urutan: z.coerce.number().int().min(0).max(999).default(0),
    is_library_master: z.boolean().default(false),
  })
  .refine(
    (d) =>
      d.tipe !== 'video' ||
      d.file_url.startsWith('/api/v1/storage/files/') ||
      isAllowedVideoEmbedUrl(d.file_url),
    {
      message: 'URL video harus berupa file storage internal atau tautan HTTPS YouTube/Vimeo/Google Drive',
      path: ['file_url'],
    }
  );

export const UpdateBahanAjarSchema = z.object({
  judul: z.string().trim().min(3).max(160).optional(),
  tipe: z.enum(BAHAN_AJAR_TYPES).optional(),
  file_url: z.string().trim().min(1).max(500).optional(),
  is_library_master: z.boolean().optional(),
  sesi_id: z.string().uuid().nullable().optional(),
  sub_modul_id: z.string().uuid().nullable().optional(),
  urutan: z.coerce.number().int().min(0).max(999).optional(),
});

export const RecordPresensiSchema = z.object({
  sesi_id: z.string().uuid(),
  mahasiswa_id: z.string().uuid().optional(),
  status: z.enum(PRESENSI_STATUSES).default('hadir'),
  sumber: z.enum(PRESENSI_SOURCES).default('akses_materi'),
  pin: z.string().trim().min(4).max(10).optional(),
  override_reason: z.string().trim().min(3).max(255).optional(),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  location_accuracy_m: z.coerce.number().int().min(0).max(100000).optional(),
  selfie_url: z
    .string()
    .trim()
    .min(1)
    .max(500)
    .regex(/^\/api\/v1\/storage\/files\/presensi\/[A-Za-z0-9._-]+$/, 'URL foto selfie tidak valid')
    .optional(),
});

export const ControlSesiAttendanceSchema = z.object({
  action: z.enum(['open_now', 'close_now']),
  pin: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9]{4,10}$/, 'PIN harus 4-10 karakter alfanumerik')
    .optional(),
  mark_alpha: z.boolean().default(false),
});

export const SaveBapSchema = z.object({
  bap_summary: z.string().trim().min(10, 'Ringkasan BAP minimal 10 karakter').max(5000),
});

export type ControlSesiAttendanceInput = z.infer<typeof ControlSesiAttendanceSchema>;
export type SaveBapInput = z.infer<typeof SaveBapSchema>;

export const CreateTugasSchema = z
  .object({
    sesi_id: z.string().uuid().optional(),
    judul: z.string().trim().min(3).max(160),
    instruksi: z.string().trim().min(5).max(5000),
    lampiran_url: z.string().trim().max(500).optional(),
    deadline_at: z.coerce.date(),
    hard_cutoff_at: z.coerce.date().optional(),
    allow_late: z.boolean().default(false),
    max_file_mb: z.coerce.number().int().min(1).max(50).default(10),
  })
  .refine(
    (d) => !d.hard_cutoff_at || d.hard_cutoff_at >= d.deadline_at,
    {
      message: 'hard_cutoff_at tidak boleh lebih awal dari deadline_at',
      path: ['hard_cutoff_at'],
    }
  );

export const SubmitTugasSchema = z.object({
  file_url: z.string().trim().min(1).max(500),
  file_hash: z.string().trim().regex(/^[a-f0-9]{64}$/i, 'SHA-256 hash harus 64 karakter hex'),
  catatan_mahasiswa: z.string().trim().max(1000).optional(),
});

export const GradeTugasSchema = z.object({
  status: z.enum(['graded', 'revision_needed']),
  nilai: z.coerce.number().min(0).max(100).optional(),
  feedback_dosen: z.string().trim().max(2000).optional(),
}).refine((d) => d.status !== 'graded' || d.nilai !== undefined, {
  message: 'Nilai wajib diisi ketika status adalah graded',
  path: ['nilai'],
});

export const CreateDispensasiSchema = z.object({
  kelas_id: z.string().uuid(),
  target_type: z.enum(DISPENSATION_TARGET_TYPES),
  target_id: z.string().uuid(),
  jenis: z.enum(DISPENSATION_KINDS),
  alasan: z.string().trim().min(10).max(2000),
  bukti_url: z.string().trim().min(1).max(500),
});

export const ReviewDispensasiSchema = z
  .object({
    status: z.enum(['approved', 'rejected']),
    target_type: z.enum(DISPENSATION_TARGET_TYPES).optional(),
    extended_deadline_at: z.coerce.date().optional(),
    catatan_reviewer: z.string().trim().max(1000).optional(),
  })
  .refine(
    (d) => d.status !== 'rejected' || (d.catatan_reviewer && d.catatan_reviewer.length >= 3),
    {
      message: 'Alasan penolakan wajib diisi minimal 3 karakter',
      path: ['catatan_reviewer'],
    }
  )
  .refine(
    (d) =>
      !(d.status === 'approved' && d.target_type === 'tugas') ||
      d.extended_deadline_at instanceof Date,
    {
      message:
        'Perpanjangan tenggat (extended_deadline_at) wajib diisi saat menyetujui dispensasi tugas',
      path: ['extended_deadline_at'],
    }
  );

export const BulkPresensiRowSchema = z.object({
  nim: z.string().trim().min(3, 'NIM minimal 3 karakter').max(30),
  status: z.enum(PRESENSI_STATUSES).default('hadir'),
  late_minutes: z.coerce.number().int().min(0).max(600).default(0),
});

export const BulkImportPresensiSchema = z.object({
  rows: z.array(BulkPresensiRowSchema).min(1, 'Minimal 1 baris presensi wajib diisi').max(500),
});

export const InitTutonTemplateSchema = z.object({
  include_pendahuluan: z.boolean().default(true),
  delivery_mode: z.enum(DELIVERY_MODES).default('ONLINE_ASYNC'),
});

export const SubmitTutorFeedbackSchema = z.object({
  rating_penguasaan: z.coerce.number().int().min(1).max(5),
  rating_respon: z.coerce.number().int().min(1).max(5),
  rating_keaktifan: z.coerce.number().int().min(1).max(5),
  komentar: z.string().trim().max(2000).optional(),
});

export type InitTutonTemplateInput = z.infer<typeof InitTutonTemplateSchema>;
export type SubmitTutorFeedbackInput = z.infer<typeof SubmitTutorFeedbackSchema>;

export type CreateSesiKuliahInput = z.infer<typeof CreateSesiKuliahSchema>;
export type UpdateSesiKuliahInput = z.infer<typeof UpdateSesiKuliahSchema>;
export type RescheduleSesiKuliahInput = z.infer<typeof RescheduleSesiKuliahSchema>;
export type CreateSubModulInput = z.infer<typeof CreateSubModulSchema>;
export type UpdateSubModulInput = z.infer<typeof UpdateSubModulSchema>;
export type CreateBahanAjarInput = z.infer<typeof CreateBahanAjarSchema>;
export type UpdateBahanAjarInput = z.infer<typeof UpdateBahanAjarSchema>;
export type RecordPresensiInput = z.infer<typeof RecordPresensiSchema>;
export type BulkPresensiRowInput = z.infer<typeof BulkPresensiRowSchema>;
export type BulkImportPresensiInput = z.infer<typeof BulkImportPresensiSchema>;
export type CreateTugasInput = z.infer<typeof CreateTugasSchema>;
export type SubmitTugasInput = z.infer<typeof SubmitTugasSchema>;
export type GradeTugasInput = z.infer<typeof GradeTugasSchema>;
export type CreateDispensasiInput = z.infer<typeof CreateDispensasiSchema>;
export type ReviewDispensasiInput = z.infer<typeof ReviewDispensasiSchema>;
