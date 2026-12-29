import type { PraAsesmenStatus, PresensiStatus } from '@mystiepi/shared';
import type { SkemaSertifikasiItem } from '../api';
import type { DispensationItem } from '../studentApi';

export interface ClassEnrollmentItem {
  id: string;
  status: 'draft' | 'approved' | 'dropped';
  mahasiswa: {
    id: string;
    nim: string;
    user: { namaLengkap: string; email: string };
  };
  nilaiAkhir?: {
    id: string;
    skorPresensi: string;
    skorDiskusi?: string;
    skorTugas: string;
    skorTuton?: string;
    skorUts: string;
    skorUas: string;
    skorTotal: string;
    nilaiHuruf: string;
    isFinalized: boolean;
  } | null;
}

export interface TugasSubmissionAdminItem {
  id: string;
  fileUrl: string;
  fileHash: string;
  submittedAt: string;
  isLate: boolean;
  status: 'submitted' | 'graded' | 'revision_needed';
  nilai: string | null;
  feedbackDosen: string | null;
  mahasiswa: {
    id: string;
    nim: string;
    user: { namaLengkap: string };
  };
}

export interface ClassDispensationItem extends DispensationItem {
  targetType: 'sesi' | 'tugas' | 'exam';
  jenis: 'sakit' | 'izin' | 'dinas_kerja';
  buktiUrl: string;
  target_judul?: string | null;
  target_deadline_at?: string | null;
  mahasiswa?: {
    nim: string;
    user: { namaLengkap: string };
  };
}

export interface SuggestedGradesResult {
  grading_mode?: 'CAMPUS_HYBRID' | 'UT_TUTON';
  skor_presensi: number;
  skor_diskusi?: number;
  skor_tugas: number;
  skor_tuton?: number;
  skor_uts: number;
  skor_uas: number;
  uas_threshold_met?: boolean;
  effective_tuton_weight?: number;
  total_tugas?: number;
  graded_tugas_count?: number;
  forum_graded_count?: number;
  aktivitas_summary?: {
    forum_sesi_replied: number;
    forum_sesi_total: number;
    materials_accessed: number;
    materials_total: number;
  };
}

export interface DiscussionGradingParticipantsResponse {
  discussion: {
    id: string;
    nama: string;
    tipe: string;
    lockAt: string | null;
    isGraded: boolean;
  };
  participants: Array<{
    enrollment_id: string;
    nim: string;
    nama_lengkap: string;
    reply_count: number;
    last_message: string | null;
    last_replied_at: string | null;
    nilai: number | null;
    feedback_dosen: string | null;
    graded_at: string | null;
  }>;
}

export interface TutorFeedbackLecturerSummary {
  total_respondents: number;
  avg_penguasaan: number;
  avg_respon: number;
  avg_keaktifan: number;
  comments: string[];
}

export interface DosenOverviewResponse {
  draft_krs_advisees_count: number;
  submitted_tugas_count: number;
  pending_dispensasi_count: number;
  sesi_without_bap_count: number;
  active_classes: Array<{
    id: string;
    nama_kelas: string;
    kode_mk: string;
    nama_mk: string;
    sks: number;
    tahun_akademik: string;
    hari: string | null;
    jam: string | null;
    lokasi: string | null;
    metode: string | null;
    enrolled_count: number;
    total_sesi: number;
    bap_filled_count: number;
    mandatory_sesi_count: number;
  }>;
  pending_submissions: Array<{
    id: string;
    kelas_id: string;
    kode_mk: string;
    tugas_judul: string;
    nim: string;
    nama_mahasiswa: string;
    submitted_at: string;
  }>;
  pending_dispensations: Array<{
    id: string;
    kelas_id: string;
    kode_mk: string;
    jenis: string;
    target_type: string;
    nim: string;
    nama_mahasiswa: string;
    created_at: string;
  }>;
}

export interface SesiAttendanceRosterResult {
  sesi: {
    id: string;
    kelasId: string;
    pertemuanKe: number;
    judul: string;
    deliveryMode: 'ONLINE_ASYNC' | 'ONLINE_SYNC' | 'OFFLINE_CAMPUS';
    unlockAt: string | null;
    lockAt: string | null;
    attendancePin: string | null;
    bapSummary: string | null;
    bapRecordedAt: string | null;
  };
  roster: Array<{
    mahasiswa_id: string;
    nim: string;
    nama_lengkap: string;
    email: string;
    presensi: {
      id: string;
      status: PresensiStatus;
      sumber: string;
      lateMinutes: number;
      latitude?: number | null;
      longitude?: number | null;
      locationAccuracyM?: number | null;
      distanceFromCampusM?: number | null;
      selfieUrl?: string | null;
      overrideReason?: string | null;
      recordedAt: string;
    } | null;
  }>;
  stats?: {
    enrolled_count: number;
    hadir_count: number;
    terlambat_count: number;
    izin_count: number;
    sakit_count: number;
    alpha_count: number;
    belum_absen_count: number;
    attendance_percent: number;
  };
}

export interface LecturerBankSoalItem {
  id: string;
  mataKuliahId?: string | null;
  tipe: 'pg' | 'esai' | 'studi_kasus';
  pertanyaan: string;
  kunciJawaban: string;
  bobotPoin: number;
  isArchived?: boolean;
}

export interface KelasAttendanceMatrixResult {
  min_attendance_percent: number;
  sessions: Array<{
    id: string;
    pertemuan_ke: number;
    judul: string;
    delivery_mode: string;
  }>;
  class_summary: {
    enrolled_count: number;
    total_sesi: number;
    running_sesi?: number;
    avg_attendance_percent: number;
    below_threshold_count: number;
  };
  students: Array<{
    mahasiswa_id: string;
    nim: string;
    nama_lengkap: string;
    hadir_count: number;
    terlambat_count: number;
    izin_sakit_count: number;
    alpha_count: number;
    belum_absen_count: number;
    attendance_percent: number;
    running_attendance_percent?: number;
    eligible_uas: boolean;
    by_sesi: Record<string, PresensiStatus | null>;
  }>;
}

export interface AdviseeItem {
  id: string;
  nim: string;
  angkatan: number;
  statusAkademik: string;
  user: { namaLengkap: string; email: string };
  prodi: { kodeProdi: string; namaProdi: string; jenjang: string };
  enrollments: Array<{
    id: string;
    status: 'draft' | 'approved' | 'dropped';
    enrolledAt: string;
    kelas: {
      id: string;
      namaKelas: string;
      mataKuliah: { kodeMk: string; namaMk: string; sks: number };
      tahunAkademik: { kode: string; nama: string; isActive: boolean };
    };
  }>;
  tuition_summary?: {
    pending_count: number;
    overdue_count: number;
    total_pending_amount: number;
    next_due_date: string | null;
  };
  academic_summary?: {
    total_sks_lulus: number;
    ipk: number;
  };
}

export interface SkemaEnrollmentItem {
  id: string;
  status: string;
  praAsesmenStatus?: PraAsesmenStatus;
  portfolioUrl?: string | null;
  selfAssessmentNotes?: string | null;
  praAsesmenNote?: string | null;
  praAsesmenVerifiedAt?: string | null;
  createdAt: string;
  user: {
    id: string;
    namaLengkap: string;
    email: string;
    primaryRole: string;
    mahasiswaProfile?: { nim: string } | null;
  };
  trainingAttendance?: {
    id: string;
    status: string;
    notes: string | null;
    verifiedAt: string | null;
  } | null;
}

export interface ExamAttemptAdminItem {
  id: string;
  attemptNo: number;
  status: string;
  skorAkhir: string | null;
  isPassed: boolean | null;
  catatanAsesor: string | null;
  submittedAt: string | null;
  user: {
    id: string;
    namaLengkap: string;
    email: string;
    mahasiswaProfile?: { nim: string } | null;
  };
  certificate?: {
    id: string;
    nomorSertifikat: string;
    status: string;
  } | null;
}

export interface AssessorSkemaItem extends SkemaSertifikasiItem {
  _count?: {
    enrollments: number;
    exams: number;
  };
}

export interface AssessorOverviewResponse {
  assigned_skemas: number;
  training_skemas: number;
  lsp_skemas: number;
  pending_pra_asesmen: number;
  pending_uji_reviews: number;
}

export interface ExamAttemptReviewDetail {
  attempt: {
    id: string;
    attemptNo: number;
    status: string;
    skorAkhir: string | null;
    isPassed: boolean | null;
    catatanAsesor: string | null;
    tabSwitchCount: number;
    submittedAt: string | null;
    user: {
      id: string;
      namaLengkap: string;
      email: string;
      mahasiswaProfile?: { nim: string } | null;
    };
    certificate?: {
      id: string;
      nomorSertifikat: string;
      status: string;
    } | null;
  };
  exam: {
    id: string;
    judul: string;
    jenis: string;
    passingGrade: string | number;
  };
  scoring_summary: {
    earned_pg_points: number;
    total_points: number;
    manual_points_pool: number;
    has_manual_questions: boolean;
  };
  items: Array<{
    soal_id: string;
    tipe: 'pg' | 'esai' | 'studi_kasus';
    pertanyaan: string;
    opsi_json: Record<string, string> | null;
    kunci_jawaban: string;
    bobot_poin: number;
    jawaban_peserta: string;
  }>;
}
