import type { PraAsesmenStatus } from '@mystiepi/shared';
import type { SkemaSertifikasiItem } from '../api';

export interface ExamItem {
  id: string;
  sesiId?: string | null;
  judul: string;
  jenis: string;
  durasiMenit: number;
  windowStart: string;
  windowEnd: string;
}

export interface ExamAttemptStartResult {
  attempt: {
    id: string;
    examId: string;
    status: string;
    startedAt: string;
    expiresAt: string;
    jawabanJson?: Record<string, string> | null;
    skorAkhir: string | null;
  };
  questions: Array<{
    id: string;
    tipe: 'pg' | 'esai' | 'studi_kasus';
    pertanyaan: string;
    opsi_json: Record<string, string> | null;
    bobot_poin: number;
  }>;
}

export interface FourAssetsSummary {
  asset_1_academic_degree: {
    ipk: number;
    total_sks_lulus: number;
  };
  asset_2_professional_credentials: {
    earned_count: number;
    required_minimum: number;
    is_graduation_requirement_met: boolean;
    certificates: Array<{
      nomor_sertifikat: string;
      nama_skema: string;
      certificate_type: string;
      issued_at: string;
    }>;
  };
}

export interface MyCertificateItem {
  id: string;
  skemaId: string;
  nomorSertifikat: string;
  certificateType: string;
  verificationToken: string;
  status: 'active' | 'revoked';
  issuedAt: string;
  skema: {
    kodeSkema: string;
    namaSkema: string;
    academyCategory: string;
  };
}

export interface MyEnrollmentItem {
  id: string;
  skemaId: string;
  status: 'pending_payment' | 'active' | 'cancelled';
  praAsesmenStatus: PraAsesmenStatus;
  portfolioUrl: string | null;
  selfAssessmentNotes: string | null;
  praAsesmenNote: string | null;
  createdAt: string;
  skema: SkemaSertifikasiItem & {
    exams?: Array<{
      id: string;
      judul: string;
      jenis: string;
      windowStart: string;
      windowEnd: string;
      durasiMenit: number;
    }>;
  };
  trainingAttendance?: {
    id: string;
    status: string;
    notes: string | null;
    verifiedAt: string | null;
  } | null;
  transaction?: {
    id: string;
    orderId: string;
    amount: string | number;
    status: string;
    paymentType?: string | null;
    paidAt?: string | null;
    midtransPayloadJson?: {
      snap_token?: string;
      redirect_url?: string;
    } | null;
  } | null;
}

export interface LkamSemesterCourse {
  mata_kuliah_id: string;
  kode_mk: string;
  nama_mk: string;
  sks: number;
  kategori_mk: string;
  status_mk: 'I' | 'N' | 'PI';
  has_double_star: boolean;
  kode_setara_lama: string | null;
  nilai_huruf: string | null;
  bobot_mutu: number | null;
  mutu: number;
  ket: 'LL' | 'BL';
  masa_ujian: string | null;
  in_progress: boolean;
}

export interface LkamSemesterGroup {
  semester: number;
  total_sks: number;
  sks_lulus: number;
  total_mutu: number;
  courses: LkamSemesterCourse[];
}

export interface LkamSummaryFormulaRow {
  no: number;
  label: string;
  value: number | string;
  note?: string;
}

export interface LkamResult {
  mahasiswa?: {
    nim: string;
    nama_lengkap: string;
    prodi: { kodeProdi: string; namaProdi: string; jenjang: string };
    angkatan: number;
    status_akademik: string;
    sks_alih_kredit?: number;
  };
  summary: {
    ipk: number;
    total_sks_diambil?: number;
    total_sks_lulus: number;
    total_mutu?: number;
    total_mk_diambil: number;
  };
  semesters?: LkamSemesterGroup[];
  seven_row_summary?: LkamSummaryFormulaRow[];
  transkrip: Array<{
    kode_mk: string;
    nama_mk: string;
    sks: number;
    tahun_akademik_id?: string;
    tahun_akademik_kode?: string;
    tahun_akademik: string;
    skor_total: number;
    nilai_huruf: string;
    bobot_mutu: number;
    is_lulus: boolean;
  }>;
}

export interface GraduationReadinessResult {
  eligible_for_graduation: boolean;
  mahasiswa?: LkamResult['mahasiswa'];
  criteria: {
    sks: { met: boolean; current: number; required: number };
    ipk: { met: boolean; current: number; required: number };
    no_failing_grades: {
      met: boolean;
      unresolved_courses: Array<{ kode_mk: string; nama_mk: string; nilai_huruf: string }>;
    };
    four_assets_certificates: {
      met: boolean;
      current: number;
      required: number;
      certificates: Array<{
        nomor_sertifikat: string;
        nama_skema: string;
        certificate_type: string;
      }>;
    };
    tuition_clear: { met: boolean; pending_count: number };
  };
  blocking_reasons: string[];
}

export interface IpsResult {
  mahasiswa: {
    nim: string;
    nama_lengkap: string;
    prodi: { kodeProdi: string; namaProdi: string; jenjang: string };
    angkatan: number;
    status_akademik: string;
  };
  periods: Array<{ id: string; kode: string; nama: string }>;
  selected_period_id: string | null;
  summary: {
    ips: number;
    total_sks_diambil: number;
    total_sks_lulus: number;
    total_mutu: number;
    total_mk_diambil: number;
  };
  grades: LkamResult['transkrip'];
}

export interface AcademicCalendarEventItem {
  id: string;
  tahunAkademikId: string;
  judul: string;
  kategori: 'REGISTRASI' | 'PEMBAYARAN' | 'PERKULIAHAN' | 'UJIAN' | 'YUDISIUM' | 'UMUM';
  tanggalMulai: string;
  tanggalSelesai: string;
  deskripsi: string | null;
}

export interface AcademicCalendarResponse {
  periods: Array<{
    id: string;
    kode: string;
    nama: string;
    isActive: boolean;
    krsStartAt: string;
    krsEndAt: string;
  }>;
  selected_period_id: string | null;
  events: AcademicCalendarEventItem[];
}

export interface StudentScheduleItem {
  enrollment_id: string;
  kelas_id: string;
  nama_kelas: string;
  semester_paket: number;
  masa: string;
  kode_tutor: string;
  nama_tutor: string;
  email_tutor: string;
  kode_mk: string;
  nama_mk: string;
  sks: number;
  metode: string;
  lokasi: string;
  unit_kampus: string;
  tanggal_mulai: string | null;
  hari: string;
  jam: string;
  next_live_session: {
    id: string;
    judul: string;
    roomName: string;
    scheduledAt: string;
    status: string;
  } | null;
  nim: string;
  nama_mahasiswa: string;
}

export interface StudentScheduleResponse {
  mahasiswa: { nim: string; nama_lengkap: string; unit_kampus: string | null };
  periods: Array<{ id: string; kode: string; nama: string; isActive: boolean }>;
  selected_period_id: string | null;
  draft_krs_count?: number;
  schedules: StudentScheduleItem[];
}
