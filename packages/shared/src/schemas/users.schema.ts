import { z } from 'zod';
import { ACADEMIC_STATUSES, USER_ROLES } from '../constants/roles.js';
import { STUDY_SERVICE_SCHEMES } from './academic.schema.js';
import { PaginationQuerySchema } from './common.schema.js';

export const CreateMahasiswaSchema = z.object({
  nama_lengkap: z.string().trim().min(3).max(120),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(128),
  no_hp: z.string().trim().max(20).optional(),
  nim: z.string().trim().min(3).max(30),
  prodi_id: z.string().uuid(),
  angkatan: z.coerce.number().int().min(2000).max(2100),
  dosen_pa_id: z.string().uuid().optional(),
});

export const CreateDosenSchema = z.object({
  nama_lengkap: z.string().trim().min(3).max(120),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(128),
  no_hp: z.string().trim().max(20).optional(),
  nidn: z.string().trim().min(3).max(30),
  prodi_id: z.string().uuid(),
  jabatan_akademik: z.string().trim().max(80).optional(),
  spesialisasi: z.string().trim().max(120).optional(),
  is_asesor: z.boolean().default(false),
  primary_role: z.enum(['dosen', 'instruktur_asesor']).default('dosen'),
});

export const UpdateUserStatusSchema = z.object({
  is_active: z.boolean().optional(),
  status_akademik: z.enum(ACADEMIC_STATUSES).optional(),
});

export const AssignDosenPaSchema = z.object({
  dosen_pa_id: z.string().uuid().nullable(),
});

export const ListUsersQuerySchema = PaginationQuerySchema.extend({
  role: z.enum(USER_ROLES).optional(),
});

export const CreateInstrukturAsesorSchema = z.object({
  nama_lengkap: z.string().trim().min(3).max(120),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(128),
  no_hp: z.string().trim().max(20).optional(),
});

export const UpdatePublicProfileSchema = z.object({
  nama_lengkap: z.string().trim().min(3).max(120).optional(),
  no_hp: z.string().trim().max(20).nullable().optional(),
  instansi: z.string().trim().max(160).nullable().optional(),
  jabatan: z.string().trim().max(100).nullable().optional(),
});

export const UpdateMahasiswaAcademicSchema = z.object({
  prodi_id: z.string().uuid().optional(),
  sks_maksimal: z.coerce.number().int().min(1).max(30).optional(),
  sks_alih_kredit: z.coerce.number().int().min(0).max(144).optional(),
  layanan_studi: z.string().trim().min(2).max(60).optional(),
  skema_layanan: z.enum(STUDY_SERVICE_SCHEMES).optional(),
  status_akademik: z.enum(ACADEMIC_STATUSES).optional(),
});

export const ListActivityLogsQuerySchema = PaginationQuerySchema.extend({
  action: z.string().trim().max(80).optional(),
  entity_type: z.string().trim().max(60).optional(),
  user_id: z.string().uuid().optional(),
});

export type CreateMahasiswaInput = z.infer<typeof CreateMahasiswaSchema>;
export type CreateDosenInput = z.infer<typeof CreateDosenSchema>;
export type CreateInstrukturAsesorInput = z.infer<typeof CreateInstrukturAsesorSchema>;
export type UpdatePublicProfileInput = z.infer<typeof UpdatePublicProfileSchema>;
export type UpdateMahasiswaAcademicInput = z.infer<typeof UpdateMahasiswaAcademicSchema>;
export type ListActivityLogsQuery = z.infer<typeof ListActivityLogsQuerySchema>;
export type UpdateUserStatusInput = z.infer<typeof UpdateUserStatusSchema>;
export type AssignDosenPaInput = z.infer<typeof AssignDosenPaSchema>;
export type ListUsersQuery = z.infer<typeof ListUsersQuerySchema>;
