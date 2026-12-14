export const USER_ROLES = [
  'admin_akademik',
  'admin_academy',
  'dosen',
  'instruktur_asesor',
  'mahasiswa',
  'peserta_umum',
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const ACADEMIC_STATUSES = ['aktif', 'cuti', 'lulus', 'do'] as const;
export type AcademicStatus = (typeof ACADEMIC_STATUSES)[number];
