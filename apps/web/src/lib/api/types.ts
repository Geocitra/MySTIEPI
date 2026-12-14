import type {
  AcademyCategory,
  AcademicStatus,
  AuthUserDto,
  CertificateType,
  CmsPostType,
  DataChangeStatus,
  MahasiswaDocStatus,
  MahasiswaDocType,
  ProgramAudience,
  ProgramKind,
  PublicDocCategory,
  TrainingDeliveryMode,
  UserRole,
} from '@mystiepi/shared';

export interface PmbPeriodItem {
  id: string;
  namaGelombang: string;
  jalur: string;
  biayaPendaftaran: string;
  openAt: string;
  closeAt: string;
  tahunAkademik?: { nama: string };
}

export interface ProdiItem {
  id: string;
  kodeProdi: string;
  namaProdi: string;
  jenjang: string;
}

export interface PublicDocumentItem {
  id: string;
  kategori: PublicDocCategory;
  judul: string;
  deskripsi: string | null;
  fileUrl: string;
  kodeBahanAjar?: string | null;
  edisi?: string | null;
  jumlahModul?: number | null;
  isbn?: string | null;
  tinjauanUrl?: string | null;
  daftarIsiUrl?: string | null;
  createdAt: string;
}

export interface CmsPostItem {
  id: string;
  tipe: CmsPostType;
  judul: string;
  slug: string;
  ringkasan: string | null;
  konten: string;
  thumbnailUrl: string | null;
  eventDate: string | null;
  publishedAt: string;
}

export interface PublicTicketTrackResult {
  id: string;
  ticketNumber: string;
  kategori: string;
  subjek: string;
  deskripsi: string;
  status: string;
  isAnonymous: boolean;
  responseText: string | null;
  respondedAt: string | null;
  createdAt: string;
}

export interface PmbTrackResult {
  noPendaftaran: string;
  namaLengkap: string;
  status: string;
  catatanSeleksi: string | null;
  period: { namaGelombang: string; jalur: string };
  prodiPilihan1: { namaProdi: string; jenjang: string };
  createdAt: string;
}

export interface CertificateVerifyResult {
  valid: boolean;
  status: string;
  nomorSertifikat: string;
  issuedAt: string;
  revokedAt?: string | null;
  revokeReason?: string | null;
  holderName: string;
  skema: {
    kodeSkema: string;
    namaSkema: string;
    academyCategory: string;
    certificateType: string;
    issuerName: string;
  };
}

export interface PublicChatResponse {
  answer: string;
  suggested_links: Array<{ label: string; to: string }>;
  source: 'gemini' | 'knowledge_base' | 'guardrail';
}

export interface SkemaSertifikasiItem {
  id: string;
  kodeSkema: string;
  namaSkema: string;
  deskripsi: string | null;
  academyCategory: AcademyCategory;
  certificateType: CertificateType;
  programKind: ProgramKind;
  deliveryMode: TrainingDeliveryMode;
  targetAudience: ProgramAudience;
  lokasiOffline: string | null;
  jadwalMulai: string | null;
  jadwalSelesai: string | null;
  prerequisiteSkemaId: string | null;
  externalPortalUrl: string | null;
  issuerName: string;
  lspSchemeCode: string | null;
  isCountedForGraduation: boolean;
  biaya: string;
  durasiMenit: number;
  passingGrade: string;
  maxAttempts: number;
  masaBerlakuBulan: number | null;
  isPublished: boolean;
}

export interface MeApiResponse {
  id: string;
  email: string;
  nama_lengkap?: string;
  namaLengkap?: string;
  no_hp?: string | null;
  noHp?: string | null;
  avatar_url?: string | null;
  avatarUrl?: string | null;
  primary_role?: UserRole;
  primaryRole?: UserRole;
  is_active?: boolean;
  isActive?: boolean;
  mahasiswa_profile?: {
    id: string;
    nim: string;
    angkatan: number;
    statusAkademik: AcademicStatus;
    prodi?: ProdiItem | null;
  } | null;
  mahasiswaProfile?: {
    id: string;
    nim: string;
    angkatan: number;
    statusAkademik: AcademicStatus;
    prodi?: ProdiItem | null;
  } | null;
  dosen_profile?: {
    id: string;
    nidn: string;
    jabatanAkademik: string | null;
    spesialisasi: string | null;
    isAsesor: boolean;
    prodi?: ProdiItem | null;
  } | null;
  dosenProfile?: {
    id: string;
    nidn: string;
    jabatanAkademik: string | null;
    spesialisasi: string | null;
    isAsesor: boolean;
    prodi?: ProdiItem | null;
  } | null;
  public_profile?: {
    id: string;
    instansi: string | null;
    jabatan: string | null;
  } | null;
  publicParticipantProfile?: {
    id: string;
    instansi: string | null;
    jabatan: string | null;
  } | null;
}

export interface SessionUser extends AuthUserDto {
  mahasiswaProfile?: MeApiResponse['mahasiswaProfile'];
  dosenProfile?: MeApiResponse['dosenProfile'];
  publicParticipantProfile?: MeApiResponse['publicParticipantProfile'];
}

export function normalizeMeToSessionUser(me: MeApiResponse): SessionUser {
  return {
    id: me.id,
    email: me.email,
    nama_lengkap: me.nama_lengkap ?? me.namaLengkap ?? me.email,
    no_hp: me.no_hp ?? me.noHp ?? null,
    avatar_url: me.avatar_url ?? me.avatarUrl ?? null,
    primary_role: (me.primary_role ?? me.primaryRole ?? 'peserta_umum') as UserRole,
    is_active: me.is_active ?? me.isActive ?? true,
    mahasiswaProfile: me.mahasiswa_profile ?? me.mahasiswaProfile ?? null,
    dosenProfile: me.dosen_profile ?? me.dosenProfile ?? null,
    publicParticipantProfile: me.public_profile ?? me.publicParticipantProfile ?? null,
  };
}

export interface DataChangeRequestItem {
  id: string;
  fieldChangesJson: Record<string, string | null | undefined>;
  reason: string;
  buktiUrl: string;
  status: DataChangeStatus;
  catatanReviewer: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface MahasiswaBiodataDto {
  id: string;
  mahasiswaId: string;
  nik: string | null;
  tempatLahir: string | null;
  tanggalLahir: string | null;
  agama: string | null;
  jenisKelamin: string | null;
  kewarganegaraan: string | null;
  namaIbu: string | null;
  alamatLengkap: string | null;
  noTelpRumah: string | null;
  noTelpKantor: string | null;
  noHp2: string | null;
  noKontakKerabat: string | null;
  emailAlternatif: string | null;
  akunFb: string | null;
  akunIg: string | null;
  akunTw: string | null;
  jenjangPendidikanTerakhir: string | null;
  pernahKuliah: boolean;
  nomorIjazah: string | null;
  tahunIjazahSma: string | null;
  jurusanSma: string | null;
  tahunIjazahAkhir: string | null;
  nilaiNemIpk: string | null;
  ajukanAlihKredit: boolean;
  namaPtAsal: string | null;
  statusPekerjaan: string | null;
  sumberInformasi: string | null;
  tujuanMasuk: string | null;
  rencanaLamaStudi: string | null;
  namaBank: string | null;
  nomorRekening: string | null;
  namaPemilikRekening: string | null;
  alamatBahanAjar: string | null;
  isDifabel: boolean;
  kategoriDifabel: string | null;
  pakaiAlatBantu: boolean;
  isGuru: boolean;
  noNuptk: string | null;
  tingkatMengajar: string | null;
  bidangStudiGuru: string | null;
  tempatMengajar: string | null;
  lamaMengajarTahun: number | null;
  statusGuru: string | null;
}

export interface MahasiswaDocumentDto {
  id: string;
  mahasiswaId: string;
  jenisDokumen: MahasiswaDocType;
  fileUrl: string;
  status: MahasiswaDocStatus;
  catatan: string | null;
  verifiedAt: string | null;
  updatedAt: string;
}

export interface StudentProfileDetailDto {
  id: string;
  nim: string;
  angkatan: number;
  statusAkademik: AcademicStatus;
  layananStudi: string | null;
  unitKampus: string | null;
  pokjar: string | null;
  masaRegistrasiAwal: string | null;
  user: {
    id: string;
    email: string;
    namaLengkap: string;
    noHp: string | null;
    avatarUrl: string | null;
    primaryRole: UserRole;
    isActive: boolean;
  };
  prodi: {
    id: string;
    kodeProdi: string;
    namaProdi: string;
    jenjang: string;
    fakultas: string | null;
  };
  dosenPa: {
    id: string;
    nidn: string;
    user: { namaLengkap: string };
  } | null;
  biodata: MahasiswaBiodataDto | null;
  documents: MahasiswaDocumentDto[];
}

export interface MyTicketItem {
  id: string;
  ticketNumber: string;
  subjek: string;
  status: string;
  createdAt: string;
}

export interface MyTransactionItem {
  id: string;
  orderId: string;
  itemType: string;
  amount: string | number;
  status: string;
  paymentType?: string | null;
  paidAt?: string | null;
  midtransPayloadJson?: {
    snap_token?: string;
    redirect_url?: string;
  } | null;
  createdAt: string;
}

export interface MyPmbApplicationItem {
  id: string;
  noPendaftaran: string;
  status: string;
  isRpl?: boolean;
  ktpUrl?: string | null;
  ijazahUrl?: string | null;
  pasFotoUrl?: string | null;
  transkripRplUrl?: string | null;
  cbtScore?: string | number | null;
  interviewScore?: string | number | null;
  catatanSeleksi?: string | null;
  createdAt: string;
  period: {
    id: string;
    namaGelombang: string;
    jalur: string;
    requiresCbt?: boolean;
    biayaDaftarUlang?: string | number;
    exams?: Array<{
      id: string;
      judul: string;
      jenis: string;
      windowStart: string;
      windowEnd: string;
      durasiMenit: number;
    }>;
  };
  prodiPilihan1: { kodeProdi: string; namaProdi: string; jenjang: string };
  prodiPilihan2?: { kodeProdi: string; namaProdi: string; jenjang: string } | null;
}

export interface LibraryAnnotationItem {
  id: string;
  bookKey: string;
  pageNumber: number;
  kind: 'BOOKMARK' | 'NOTE';
  noteText: string;
  createdAt: string;
  updatedAt: string;
}
