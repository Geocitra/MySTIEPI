export const USER_ROLES = [
  'super_admin',
  'admin_akademik',
  'admin_keuangan',
  'admin_kemahasiswaan',
  'admin_academy',
  'dosen',
  'instruktur_asesor',
  'mahasiswa',
  'peserta_umum',
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const ROLE_GROUPS = {
  SUPER_ONLY: ['super_admin'] as const,
  ACADEMIC_ADMIN: ['super_admin', 'admin_akademik'] as const,
  FINANCE_ADMIN: ['super_admin', 'admin_keuangan'] as const,
  STUDENT_AFFAIRS_ADMIN: ['super_admin', 'admin_kemahasiswaan'] as const,
  ACADEMIC_AND_STUDENT_ADMIN: ['super_admin', 'admin_akademik', 'admin_kemahasiswaan'] as const,
  ALL_DIRECTORATE_ADMIN: [
    'super_admin',
    'admin_akademik',
    'admin_keuangan',
    'admin_kemahasiswaan',
  ] as const,
  LSP_ADMIN: ['super_admin', 'admin_academy', 'admin_akademik'] as const,
  STAFF_ANY_ADMIN: [
    'super_admin',
    'admin_akademik',
    'admin_keuangan',
    'admin_kemahasiswaan',
    'admin_academy',
  ] as const,
  ELEARNING_STAFF: ['super_admin', 'admin_akademik', 'dosen'] as const,
  ELEARNING_ALL: ['super_admin', 'admin_akademik', 'dosen', 'mahasiswa'] as const,
  LIBRARY_PRIVILEGED: ['super_admin', 'admin_akademik', 'dosen', 'mahasiswa'] as const,
} as const satisfies Record<string, readonly UserRole[]>;

export function hasAnyRole(
  role: UserRole | string | null | undefined,
  allowed: readonly UserRole[]
): boolean {
  if (!role) return false;
  return (allowed as readonly string[]).includes(role);
}

export const ACADEMIC_STATUSES = ['aktif', 'cuti', 'lulus', 'do'] as const;
export type AcademicStatus = (typeof ACADEMIC_STATUSES)[number];
