import { z } from 'zod';

export const MAHASISWA_DOC_TYPES = [
  'PAS_FOTO',
  'SURAT_KEABSAHAN',
  'KTP',
  'IJAZAH',
  'TRANSKRIP_RPL',
] as const;
export type MahasiswaDocType = (typeof MAHASISWA_DOC_TYPES)[number];

export const MAHASISWA_DOC_STATUSES = ['pending', 'verified', 'revision_needed'] as const;
export type MahasiswaDocStatus = (typeof MAHASISWA_DOC_STATUSES)[number];

const optionalStr = (max: number) =>
  z.string().trim().max(max).nullish().transform((v) => (v === '' ? null : v ?? undefined));

export const UpdateMahasiswaSelfServiceSchema = z.object({
  // Kontak
  alamat_lengkap: optionalStr(1000),
  no_telp_rumah: optionalStr(25),
  no_telp_kantor: optionalStr(25),
  no_hp_2: optionalStr(25),
  no_kontak_kerabat: optionalStr(25),
  email_alternatif: z
    .string()
    .trim()
    .email('Format email alternatif tidak valid')
    .max(120)
    .or(z.literal(''))
    .nullish()
    .transform((v) => (v === '' ? null : v ?? undefined)),
  akun_fb: optionalStr(120),
  akun_ig: optionalStr(120),
  akun_tw: optionalStr(120),
  // Info Tambahan & Bank
  status_pekerjaan: optionalStr(80),
  sumber_informasi: optionalStr(120),
  tujuan_masuk: optionalStr(150),
  rencana_lama_studi: optionalStr(40),
  nama_bank: optionalStr(80),
  nomor_rekening: optionalStr(50),
  nama_pemilik_rekening: optionalStr(120),
  // Alamat Pengiriman Bahan Ajar
  alamat_bahan_ajar: optionalStr(1000),
  pokjar: optionalStr(120),
  // Pendataan Difabel
  is_difabel: z.boolean().optional(),
  kategori_difabel: optionalStr(120),
  pakai_alat_bantu: z.boolean().optional(),
  // Pendataan Guru
  is_guru: z.boolean().optional(),
  no_nuptk: optionalStr(40),
  tingkat_mengajar: optionalStr(80),
  bidang_studi_guru: optionalStr(120),
  tempat_mengajar: optionalStr(150),
  lama_mengajar_tahun: z.coerce.number().int().min(0).max(60).optional(),
  status_guru: optionalStr(80),
});

export const UpsertMahasiswaDocumentSchema = z.object({
  jenis_dokumen: z.enum(MAHASISWA_DOC_TYPES),
  file_url: z.string().trim().min(1, 'URL berkas wajib diisi').max(500),
});

export const ReviewMahasiswaDocumentSchema = z
  .object({
    status: z.enum(['verified', 'revision_needed']),
    catatan: z.string().trim().max(1000).optional(),
  })
  .refine((d) => d.status !== 'revision_needed' || Boolean(d.catatan && d.catatan.length >= 3), {
    message: 'Catatan revisi wajib diisi minimal 3 karakter',
    path: ['catatan'],
  });

export type UpdateMahasiswaSelfServiceInput = Partial<z.infer<typeof UpdateMahasiswaSelfServiceSchema>>;
export type UpsertMahasiswaDocumentInput = z.infer<typeof UpsertMahasiswaDocumentSchema>;
export type ReviewMahasiswaDocumentInput = z.infer<typeof ReviewMahasiswaDocumentSchema>;
