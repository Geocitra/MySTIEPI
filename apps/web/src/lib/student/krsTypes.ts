import type { EnrollmentKind, GradingMode, StudyServiceScheme } from '@mystiepi/shared';

export interface CourseHistoryInfo {
  status: 'SUDAH_LULUS' | 'MENGULANG' | 'BELUM_DITEMPUH';
  nilai_huruf: string | null;
}

export interface KelasKuliahItem {
  id: string;
  namaKelas: string;
  kuota: number;
  isActive?: boolean;
  bobotPresensi: number;
  bobotTugas: number;
  bobotUts: number;
  bobotUas: number;
  gradingMode?: GradingMode;
  bobotDiskusi?: number;
  tutonContributionPercent?: number;
  minUasForTuton?: number;
  metodePembelajaran?: string | null;
  hari?: string | null;
  jamMulai?: string | null;
  jamSelesai?: string | null;
  lokasi?: string | null;
  tanggalMulai?: string | null;
  mataKuliah: {
    id: string;
    kodeMk: string;
    namaMk: string;
    sks: number;
    semesterPaket?: number | null;
    kodeWaktuUjian?: string | null;
    prodi?: {
      id: string;
      kodeProdi: string;
      namaProdi: string;
      jenjang: string;
    } | null;
  };
  tahunAkademik: { id: string; kode: string; nama: string };
  dosen: {
    id: string;
    nidn: string;
    user: { namaLengkap: string };
  };
  _count?: { enrollments: number };
  riwayat_nilai_mk?: CourseHistoryInfo;
}

export interface KrsEnrollmentItem {
  id: string;
  status: 'draft' | 'approved' | 'dropped';
  jenisPengambilan?: EnrollmentKind;
  ikutTuton?: boolean;
  enrolledAt: string;
  tutonActivatedAt?: string | null;
  tataTertibAcceptedAt?: string | null;
  registrationTx?: {
    id: string;
    orderId: string;
    status: string;
    amount: string;
    paidAt?: string | null;
  } | null;
  kelas: KelasKuliahItem;
  riwayat_nilai_mk?: CourseHistoryInfo;
}

export interface KrsWorkspaceMeta {
  tahun_akademik: { id: string; kode: string; nama: string } | null;
  preferences: {
    skema_layanan: StudyServiceScheme;
    wilayah_ujian: string | null;
    skema_ujian: string | null;
    sks_maksimal: number;
    layanan_studi: string | null;
    prodi: { kodeProdi: string; namaProdi: string; jenjang: string } | null;
  };
  sks_breakdown: {
    maks_sks: number;
    sks_paket: number;
    sks_reguler: number;
    sks_ulang: number;
    total_diambil: number;
    sisa_sks: number;
  };
  estimated_fee: number;
  registration_billings: StudentBillingSummary['transactions'];
}

export interface KrsBillingGenerateResponse {
  idempotent: boolean;
  transaction: StudentBillingSummary['transactions'][number];
  enrollment_count: number;
}

export interface TutonConsentItem {
  enrollment_id: string;
  kelas_id: string;
  nomor_billing: string | null;
  billing_status: string | null;
  tanggal_registrasi: string;
  kode_mk: string;
  nama_mk: string;
  sks: number;
  tahun_akademik: string;
  status_mata_kuliah: 'draft' | 'approved' | 'dropped';
  jenis_pengambilan: EnrollmentKind;
  ikut_tuton: boolean;
  tuton_activated_at: string | null;
}

export interface TutonConsentResponse {
  sks_maksimal: number;
  total_sks_diambil: number;
  sisa_sks: number;
  skema_layanan: StudyServiceScheme;
  items: TutonConsentItem[];
}

export interface StudentBillingSummary {
  active_bill_total: number;
  paid_bill_total: number;
  transactions: Array<{
    id: string;
    orderId: string;
    itemType: string;
    itemId: string;
    billingTitle?: string | null;
    dueDate?: string | null;
    amount: string;
    status: string;
    paymentType?: string | null;
    paidAt?: string | null;
    createdAt: string;
    tahunAkademik?: { id: string; kode: string; nama: string } | null;
  }>;
}
