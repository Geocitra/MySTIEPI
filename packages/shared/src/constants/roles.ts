export const USER_ROLES = [
  'admin_akademik',
  'admin_academy',
  'dosen',
  'instruktur_asesor',
  'mahasiswa',
  'peserta_umum',
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const ADMIN_ROLES: readonly UserRole[] = ['admin_akademik', 'admin_academy'];
export const TEACHING_ROLES: readonly UserRole[] = ['dosen', 'instruktur_asesor'];

export const ACADEMIC_STATUSES = ['aktif', 'cuti', 'lulus', 'do'] as const;
export type AcademicStatus = (typeof ACADEMIC_STATUSES)[number];
