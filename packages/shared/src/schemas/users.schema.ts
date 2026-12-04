import { z } from 'zod';
import { ACADEMIC_STATUSES, USER_ROLES } from '../constants/roles.js';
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

export type CreateMahasiswaInput = z.infer<typeof CreateMahasiswaSchema>;
export type CreateDosenInput = z.infer<typeof CreateDosenSchema>;
export type CreateInstrukturAsesorInput = z.infer<typeof CreateInstrukturAsesorSchema>;
export type UpdatePublicProfileInput = z.infer<typeof UpdatePublicProfileSchema>;
export type UpdateUserStatusInput = z.infer<typeof UpdateUserStatusSchema>;
export type AssignDosenPaInput = z.infer<typeof AssignDosenPaSchema>;
export type ListUsersQuery = z.infer<typeof ListUsersQuerySchema>;
