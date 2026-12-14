import { z } from 'zod';
import { USER_ROLES } from '../constants/roles.js';

export const LoginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(3, 'NIM, NIDN, atau email minimal 3 karakter')
    .max(120),
  password: z.string().min(6, 'Password minimal 6 karakter').max(128),
});

export const RegisterPublicSchema = z.object({
  nama_lengkap: z.string().trim().min(3, 'Nama lengkap minimal 3 karakter').max(120),
  email: z.string().trim().email('Format email tidak valid').toLowerCase(),
  no_hp: z
    .string()
    .trim()
    .regex(/^(\+62|62|0)8[1-9][0-9]{6,10}$/, 'Nomor HP Indonesia tidak valid')
    .optional(),
  password: z
    .string()
    .min(8, 'Password minimal 8 karakter')
    .max(128),
  instansi: z.string().trim().max(120).optional(),
  jabatan: z.string().trim().max(100).optional(),
});

export const RefreshTokenSchema = z.object({
  refresh_token: z.string().min(1, 'Refresh token wajib diisi').optional(),
});

export const ChangePasswordSchema = z.object({
  current_password: z.string().min(6, 'Password saat ini minimal 6 karakter').max(128),
  new_password: z.string().min(8, 'Password baru minimal 8 karakter').max(128),
});

export const AuthUserDtoSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  nama_lengkap: z.string(),
  no_hp: z.string().nullable(),
  avatar_url: z.string().nullable(),
  primary_role: z.enum(USER_ROLES),
  is_active: z.boolean(),
});

export type LoginInput = z.infer<typeof LoginSchema>;
export type RegisterPublicInput = z.infer<typeof RegisterPublicSchema>;
export type ChangePasswordInput = z.infer<typeof ChangePasswordSchema>;
export type AuthUserDto = z.infer<typeof AuthUserDtoSchema>;
