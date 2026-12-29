import type {
  DataChangeStatus,
  MahasiswaDocStatus,
  MahasiswaDocType,
  SkemaAssignmentRole,
  UserRole,
} from '@mystiepi/shared';
import type { SkemaSertifikasiItem } from '../api';

export interface TahunAkademikItem {
  id: string;
  kode: string;
  nama: string;
  isActive: boolean;
  krsStartAt: string;
  krsEndAt: string;
}

export interface MataKuliahItem {
  id: string;
  kodeMk: string;
  namaMk: string;
  sks: number;
  semesterPaket: number;
  prodi?: { id: string; kodeProdi: string; namaProdi: string };
}

export interface AdminUserItem {
  id: string;
  email: string;
  namaLengkap: string;
  noHp: string | null;
  primaryRole: UserRole;
  isActive: boolean;
  mahasiswaProfile?: {
    id: string;
    nim: string;
    angkatan: number;
    statusAkademik: string;
    dosenPaId?: string | null;
  } | null;
  dosenProfile?: { id: string; nidn: string; isAsesor: boolean } | null;
  publicParticipantProfile?: { id: string; instansi: string | null } | null;
}

export interface AdminOverviewResponse {
  pmb_pending_count: number;
  tickets_open_count: number;
  data_change_pending_count: number;
  active_kelas_count: number;
  active_tahun_akademik: { id: string; kode: string; nama: string } | null;
}

export interface AdminBapRecapItem {
  kelas_id: string;
  kode_mk: string;
  nama_mk: string;
  nama_kelas: string;
  dosen_nama: string;
  dosen_nidn: string;
  enrolled_count: number;
  total_sesi: number;
  bap_filled_count: number;
  latest_bap: {
    pertemuan_ke: number;
    judul: string;
    bap_summary: string;
    bap_recorded_at: string;
  } | null;
}

export interface PmbApplicantAdminItem {
  id: string;
  noPendaftaran: string;
  namaLengkap: string;
  email: string;
  noHp: string;
  status: string;
  isRpl?: boolean;
  asalPerguruanTinggi?: string | null;
  ktpUrl?: string | null;
  ijazahUrl?: string | null;
  pasFotoUrl?: string | null;
  transkripRplUrl?: string | null;
  cbtScore?: string | number | null;
  interviewScore?: string | number | null;
  catatanSeleksi?: string | null;
  prodiPilihan1?: { id: string; namaProdi: string; jenjang: string };
  prodiPilihan2?: { id: string; namaProdi: string; jenjang: string } | null;
  period?: {
    id: string;
    namaGelombang: string;
    jalur: string;
    requiresCbt?: boolean;
    biayaDaftarUlang?: string | number;
  };
}

export interface AdminTicketItem {
  id: string;
  ticketNumber: string;
  kategori: string;
  subjek: string;
  deskripsi: string;
  status: string;
  isAnonymous: boolean;
  pemohonNama: string | null;
  pemohonEmail: string | null;
  lampiranUrl?: string | null;
  responseText: string | null;
  createdAt: string;
}

export interface AdminDataChangeItem {
  id: string;
  fieldChangesJson: Record<string, string | null | undefined>;
  reason: string;
  buktiUrl: string;
  status: DataChangeStatus;
  catatanReviewer: string | null;
  createdAt: string;
  mahasiswa?: {
    nim: string;
    user?: { namaLengkap: string };
  };
}

export interface SkemaAssessorItem {
  id: string;
  skemaId: string;
  userId: string;
  assignmentRole: SkemaAssignmentRole;
  user: {
    id: string;
    namaLengkap: string;
    email: string;
    primaryRole: UserRole;
  };
}

export interface AdminSkemaItem extends SkemaSertifikasiItem {
  assessors?: SkemaAssessorItem[];
  _count?: {
    enrollments: number;
    certificates: number;
    bankSoals?: number;
    exams?: number;
  };
}

export interface AdminCertificateItem {
  id: string;
  nomorSertifikat: string;
  verificationToken: string;
  certificateType: string;
  issuerName: string;
  status: 'active' | 'revoked';
  revokeReason: string | null;
  issuedAt: string;
  expiredAt: string | null;
  pdfUrl: string | null;
  user: {
    id: string;
    namaLengkap: string;
    email: string;
    mahasiswaProfile?: { nim: string } | null;
  };
  skema: {
    id: string;
    kodeSkema: string;
    namaSkema: string;
    programKind: string;
  };
}

export interface AcademyOverviewResponse {
  total_skemas: number;
  published_skemas: number;
  active_enrollments: number;
  pending_assessor_reviews: number;
  active_certificates: number;
  revoked_certificates: number;
  settled_transactions: number;
  eligible_commissions: number;
}

export interface AdminBankSoalItem {
  id: string;
  skemaId: string | null;
  pmbPeriodId?: string | null;
  tipe: 'pg' | 'esai' | 'studi_kasus';
  pertanyaan: string;
  opsiJson: Record<string, string> | null;
  kunciJawaban: string;
  bobotPoin: number;
  createdAt: string;
}

export interface AdminMahasiswaDocumentItem {
  id: string;
  mahasiswaId: string;
  jenisDokumen: MahasiswaDocType;
  fileUrl: string;
  status: MahasiswaDocStatus;
  catatan: string | null;
  verifiedAt: string | null;
  updatedAt: string;
  mahasiswa: {
    id: string;
    nim: string;
    user: { namaLengkap: string; email: string };
    prodi: { kodeProdi: string; namaProdi: string; jenjang: string };
  };
  verifiedBy?: { id: string; namaLengkap: string } | null;
}

export interface AdminExamAttemptItem {
  id: string;
  attemptNo: number;
  status: string;
  skorAkhir: string | number | null;
  isPassed: boolean | null;
  catatanAsesor: string | null;
  startedAt: string;
  submittedAt: string | null;
  user: {
    id: string;
    namaLengkap: string;
    email: string;
  };
}

export interface AdminBillingTransactionItem {
  id: string;
  orderId: string;
  itemType: string;
  itemId: string;
  amount: string | number;
  status: string;
  paymentType: string | null;
  referralCode: string | null;
  commissionAmount: string | number;
  commissionStatus: string;
  paidAt: string | null;
  createdAt: string;
  user?: { id: string; namaLengkap: string; email: string } | null;
  growthPartnerUser?: { id: string; namaLengkap: string; email: string } | null;
}

export interface AdminTuitionTransactionItem {
  id: string;
  orderId: string;
  billingTitle: string | null;
  dueDate: string | null;
  amount: string;
  status: string;
  paymentType: string | null;
  paidAt: string | null;
  createdAt: string;
  tahunAkademik?: { id: string; kode: string; nama: string } | null;
  user?: {
    id: string;
    namaLengkap: string;
    email: string;
    mahasiswaProfile?: { nim: string } | null;
  } | null;
}

export interface AdminTuitionCreatePayload {
  tahun_akademik_id: string;
  billing_title: string;
  amount: number;
  due_date: string;
  user_id?: string;
  prodi_id?: string;
  angkatan?: number;
}

export interface AdminRescheduledSesiItem {
  id: string;
  kelasId: string;
  pertemuanKe: number;
  judul: string;
  deliveryMode: string;
  originalUnlockAt: string | null;
  unlockAt: string | null;
  lockAt: string | null;
  rescheduledAt: string | null;
  rescheduleReason: string | null;
  kelas: {
    namaKelas: string;
    mataKuliah: { kodeMk: string; namaMk: string };
    dosen: { nidn: string; user: { namaLengkap: string } };
  };
}

export interface AcademicPolicyItem {
  id: string;
  nama: string;
  isDefault: boolean;
  minAttendancePercent: number;
  attendanceEnforcement: 'warn' | 'block_uas';
  attendanceOpenBeforeMin: number;
  attendanceToleranceMin: number;
  lateSubmissionMode: 'require_approval' | 'allow_penalty' | 'reject';
  latePenaltyPerDay: number;
  examGracePeriodSec: number;
  requireTutonActivation: boolean;
  enforceSessionAttendanceGate: boolean;
  requireAttendanceSelfie: boolean;
  requireAttendanceLocation: boolean;
  campusLatitude: number | null;
  campusLongitude: number | null;
  campusRadiusM: number;
  lateToAlphaRatio: number;
}
