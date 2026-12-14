import { z } from 'zod';

export const PMB_JALURS = ['reguler', 'karyawan', 'beasiswa', 'pindahan'] as const;
export type PmbJalur = (typeof PMB_JALURS)[number];

export const PMB_STATUSES = [
  'pending_payment',
  'verified',
  'revision_needed',
  'selection_test',
  'passed',
  're_registration_pending',
  're_registered',
  'rejected',
  'converted',
] as const;
export type PmbStatus = (typeof PMB_STATUSES)[number];

export const TICKET_CATEGORIES = [
  'PPID_INFORMASI',
  'PPID_KEBERATAN',
  'PENGADUAN_LAYANAN',
  'HELPDESK_LMS',
] as const;
export type TicketCategory = (typeof TICKET_CATEGORIES)[number];

export const TICKET_STATUSES = ['open', 'in_review', 'responded', 'closed'] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export const DATA_CHANGE_STATUSES = ['pending', 'approved', 'rejected'] as const;
export type DataChangeStatus = (typeof DATA_CHANGE_STATUSES)[number];

export const PUBLIC_DOC_CATEGORIES = [
  'AKREDITASI',
  'PANDUAN',
  'LAPORAN_AMI',
  'LAPORAN_KEUANGAN',
  'KALENDER_AKADEMIK',
  'EBOOK_UMUM',
] as const;
export type PublicDocCategory = (typeof PUBLIC_DOC_CATEGORIES)[number];

export const CMS_POST_TYPES = ['BERITA', 'AGENDA'] as const;
export type CmsPostType = (typeof CMS_POST_TYPES)[number];

export const CreatePmbPeriodSchema = z
  .object({
    tahun_akademik_id: z.string().uuid(),
    nama_gelombang: z.string().trim().min(3).max(120),
    jalur: z.enum(PMB_JALURS),
    biaya_pendaftaran: z.coerce.number().min(0).default(250000),
    biaya_daftar_ulang: z.coerce.number().min(0).default(0),
    requires_cbt: z.boolean().default(false),
    open_at: z.coerce.date(),
    close_at: z.coerce.date(),
    is_active: z.boolean().default(true),
  })
  .refine((d) => d.close_at > d.open_at, {
    message: 'close_at harus setelah open_at',
    path: ['close_at'],
  });

export const RegisterPmbApplicantSchema = z.object({
  period_id: z.string().uuid(),
  prodi_pilihan_1_id: z.string().uuid(),
  prodi_pilihan_2_id: z.string().uuid().optional(),
  nama_lengkap: z.string().trim().min(3).max(120),
  email: z.string().trim().email().toLowerCase(),
  no_hp: z.string().trim().min(9).max(20),
  nik: z.string().trim().min(12).max(20),
  asal_sekolah: z.string().trim().min(3).max(150),
  is_rpl: z.boolean().default(false),
  asal_perguruan_tinggi: z.string().trim().max(150).optional(),
  ktp_url: z.string().trim().max(500).optional(),
  ijazah_url: z.string().trim().max(500).optional(),
  pas_foto_url: z.string().trim().max(500).optional(),
  transkrip_rpl_url: z.string().trim().max(500).optional(),
  referral_code: z.string().trim().max(30).optional(),
});

export const UpdatePmbDocumentsSchema = z.object({
  ktp_url: z.string().trim().max(500).optional(),
  ijazah_url: z.string().trim().max(500).optional(),
  pas_foto_url: z.string().trim().max(500).optional(),
  transkrip_rpl_url: z.string().trim().max(500).optional(),
});

export const ClaimPmbApplicantSchema = z.object({
  no_pendaftaran: z.string().trim().min(4).max(40),
  nik: z.string().trim().regex(/^\d{16}$/, 'NIK harus tepat 16 digit angka'),
});

export const ReviewPmbApplicantSchema = z.object({
  status: z.enum(['verified', 'revision_needed', 'selection_test', 'passed', 'rejected']),
  catatan_seleksi: z.string().trim().max(1000).optional(),
  interview_score: z.coerce.number().min(0).max(100).optional(),
  cbt_score: z.coerce.number().min(0).max(100).optional(),
});

export const ConvertPmbToMahasiswaSchema = z.object({
  nim: z.string().trim().min(3).max(30),
  angkatan: z.coerce.number().int().min(2000).max(2100),
  password: z.string().min(8).max(128),
  prodi_diterima_id: z.string().uuid().optional(),
});

export const CreateTicketSchema = z.object({
  kategori: z.enum(TICKET_CATEGORIES),
  is_anonymous: z.boolean().default(false),
  pemohon_nama: z.string().trim().max(120).optional(),
  pemohon_email: z.string().trim().email().optional(),
  subjek: z.string().trim().min(5).max(160),
  deskripsi: z.string().trim().min(10).max(5000),
  lampiran_url: z.string().trim().max(500).optional(),
});

export const RespondTicketSchema = z.object({
  status: z.enum(['in_review', 'responded', 'closed']),
  response_text: z.string().trim().min(3).max(5000).optional(),
});

export const CreateDataChangeRequestSchema = z.object({
  field_changes: z
    .object({
      nama_lengkap: z.string().trim().min(3).max(120).optional(),
      no_hp: z.string().trim().min(9).max(20).optional(),
      avatar_url: z.string().trim().max(500).optional(),
      nik: z.string().trim().min(12).max(20).optional(),
      tempat_lahir: z.string().trim().min(2).max(80).optional(),
      tanggal_lahir: z.string().trim().min(8).max(30).optional(),
      agama: z.string().trim().min(2).max(30).optional(),
      jenis_kelamin: z.enum(['Laki-laki', 'Perempuan']).optional(),
      kewarganegaraan: z.enum(['WNI', 'WNA']).optional(),
      nama_ibu: z.string().trim().min(2).max(120).optional(),
      jenjang_pendidikan_terakhir: z.string().trim().min(2).max(60).optional(),
      nomor_ijazah: z.string().trim().min(3).max(80).optional(),
    })
    .strict()
    .refine((obj) => Object.keys(obj).length > 0, {
      message: 'Minimal satu field perubahan harus diisi',
    }),
  reason: z.string().trim().min(5).max(1000),
  bukti_url: z.string().trim().min(1).max(500),
});

export const ReviewDataChangeRequestSchema = z.object({
  status: z.enum(['approved', 'rejected']),
  catatan_reviewer: z.string().trim().max(1000).optional(),
});

export const CreatePublicDocumentSchema = z.object({
  kategori: z.enum(PUBLIC_DOC_CATEGORIES),
  judul: z.string().trim().min(3).max(160),
  deskripsi: z.string().trim().max(1000).optional(),
  file_url: z.string().trim().min(1).max(500),
  kode_bahan_ajar: z.string().trim().min(2).max(30).toUpperCase().optional(),
  edisi: z.string().trim().max(20).optional(),
  jumlah_modul: z.coerce.number().int().min(1).max(30).optional(),
  isbn: z.string().trim().max(30).optional(),
  tinjauan_url: z.string().trim().max(500).optional(),
  daftar_isi_url: z.string().trim().max(500).optional(),
  mata_kuliah_ids: z.array(z.string().uuid()).max(20).optional(),
  is_published: z.boolean().default(true),
});

export const CreateCmsPostSchema = z.object({
  tipe: z.enum(CMS_POST_TYPES),
  slug: z.string().trim().min(3).max(160).toLowerCase(),
  judul: z.string().trim().min(3).max(160),
  ringkasan: z.string().trim().max(500).optional(),
  konten: z.string().trim().min(10).max(20000),
  thumbnail_url: z.string().trim().max(500).optional(),
  event_date: z.coerce.date().optional(),
  is_published: z.boolean().default(true),
});

export const UpdatePublicDocumentSchema = CreatePublicDocumentSchema.partial();
export const UpdateCmsPostSchema = CreateCmsPostSchema.partial();

export const LIBRARY_ANNOTATION_KINDS = ['BOOKMARK', 'NOTE'] as const;
export type LibraryAnnotationKind = (typeof LIBRARY_ANNOTATION_KINDS)[number];

export const CreateLibraryAnnotationSchema = z
  .object({
    page_number: z.coerce.number().int().min(1).max(2000),
    kind: z.enum(LIBRARY_ANNOTATION_KINDS).default('BOOKMARK'),
    note_text: z.string().trim().max(2000).optional().default(''),
  })
  .refine((d) => d.kind === 'BOOKMARK' || d.note_text.length > 0, {
    message: 'Catatan tidak boleh kosong untuk jenis NOTE',
    path: ['note_text'],
  });

export type CreateLibraryAnnotationInput = z.infer<typeof CreateLibraryAnnotationSchema>;

export type CreatePmbPeriodInput = z.infer<typeof CreatePmbPeriodSchema>;
export type RegisterPmbApplicantInput = z.infer<typeof RegisterPmbApplicantSchema>;
export type UpdatePmbDocumentsInput = z.infer<typeof UpdatePmbDocumentsSchema>;
export type ClaimPmbApplicantInput = z.infer<typeof ClaimPmbApplicantSchema>;
export type ReviewPmbApplicantInput = z.infer<typeof ReviewPmbApplicantSchema>;
export type ConvertPmbToMahasiswaInput = z.infer<typeof ConvertPmbToMahasiswaSchema>;
export type CreateTicketInput = z.infer<typeof CreateTicketSchema>;
export type RespondTicketInput = z.infer<typeof RespondTicketSchema>;
export type CreateDataChangeRequestInput = z.infer<typeof CreateDataChangeRequestSchema>;
export type ReviewDataChangeRequestInput = z.infer<typeof ReviewDataChangeRequestSchema>;
export type CreatePublicDocumentInput = z.infer<typeof CreatePublicDocumentSchema>;
export type UpdatePublicDocumentInput = z.infer<typeof UpdatePublicDocumentSchema>;
export type CreateCmsPostInput = z.infer<typeof CreateCmsPostSchema>;
export type UpdateCmsPostInput = z.infer<typeof UpdateCmsPostSchema>;
