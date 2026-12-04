import { z } from 'zod';
import { USER_ROLES } from '../constants/roles.js';

export const ENROLLMENT_STATUSES = ['draft', 'approved', 'dropped'] as const;
export type EnrollmentStatus = (typeof ENROLLMENT_STATUSES)[number];

export const CreateProdiSchema = z.object({
  kode_prodi: z.string().trim().min(2).max(20).toUpperCase(),
  nama_prodi: z.string().trim().min(3).max(100),
  jenjang: z.enum(['D3', 'S1', 'S2']),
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
  })
  .refine(
    (d) => d.bobot_presensi + d.bobot_tugas + d.bobot_uts + d.bobot_uas === 100,
    {
      message: 'Total bobot (presensi + tugas + UTS + UAS) harus tepat 100%',
      path: ['bobot_uas'],
    }
  );

export const UpdateKelasKuliahSchema = z.object({
  dosen_id: z.string().uuid().optional(),
  nama_kelas: z.string().trim().min(1).max(30).optional(),
  kuota: z.coerce.number().int().min(1).max(500).optional(),
  bobot_presensi: z.coerce.number().int().min(0).max(100).optional(),
  bobot_tugas: z.coerce.number().int().min(0).max(100).optional(),
  bobot_uts: z.coerce.number().int().min(0).max(100).optional(),
  bobot_uas: z.coerce.number().int().min(0).max(100).optional(),
  is_active: z.boolean().optional(),
});

export const EnrollKrsSchema = z.object({
  kelas_id: z.string().uuid(),
  mahasiswa_id: z.string().uuid().optional(),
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

export type CreateProdiInput = z.infer<typeof CreateProdiSchema>;
export type UpdateProdiInput = z.infer<typeof UpdateProdiSchema>;
export type CreateTahunAkademikInput = z.infer<typeof CreateTahunAkademikSchema>;
export type CreateMataKuliahInput = z.infer<typeof CreateMataKuliahSchema>;
export type CreateKelasKuliahInput = z.infer<typeof CreateKelasKuliahSchema>;
export type UpdateKelasKuliahInput = z.infer<typeof UpdateKelasKuliahSchema>;
export type EnrollKrsInput = z.infer<typeof EnrollKrsSchema>;
export type UpdateEnrollmentStatusInput = z.infer<typeof UpdateEnrollmentStatusSchema>;
export type SiadakImportKrsInput = z.infer<typeof SiadakImportKrsSchema>;
export type CreateAnnouncementInput = z.infer<typeof CreateAnnouncementSchema>;
export type CreateAcademicCalendarEventInput = z.infer<typeof CreateAcademicCalendarEventSchema>;
