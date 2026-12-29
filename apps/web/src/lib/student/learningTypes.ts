import type { GradingMode } from '@mystiepi/shared';

export interface SubModulSesiItem {
  id: string;
  sesiId: string;
  judul: string;
  deskripsi: string | null;
  urutan: number;
  bahanAjars: Array<{
    id: string;
    judul: string;
    tipe: string;
    fileUrl: string;
    urutan?: number;
    subModulId?: string | null;
    isLibraryMaster: boolean;
  }>;
}

export interface SesiKuliahItem {
  id: string;
  pertemuanKe: number;
  judul: string;
  deskripsi: string | null;
  deliveryMode: 'ONLINE_ASYNC' | 'ONLINE_SYNC' | 'OFFLINE_CAMPUS';
  attendanceGateMode?: 'scheduled_auto' | 'lecturer_manual' | string;
  unlockAt: string | null;
  lockAt: string | null;
  originalUnlockAt?: string | null;
  rescheduledAt?: string | null;
  rescheduleReason?: string | null;
  isRescheduled?: boolean;
  requires_pin?: boolean;
  subModuls?: SubModulSesiItem[];
  bahanAjars?: Array<{
    id: string;
    judul: string;
    tipe: string;
    fileUrl: string;
    urutan?: number;
    subModulId?: string | null;
    isLibraryMaster: boolean;
  }>;
  tugasList?: Array<{
    id: string;
    judul: string;
    deadlineAt: string;
    allowLate: boolean;
  }>;
  discussions?: Array<{
    id: string;
    nama: string;
    tipe: string;
    lockAt?: string | null;
    isGraded?: boolean;
  }>;
  exams?: Array<{
    id: string;
    judul: string;
    jenis: string;
    windowStart: string;
    windowEnd: string;
    durasiMenit: number;
  }>;
  student_progress?: {
    enrollment_id?: string | null;
    tata_tertib_accepted?: boolean;
    tata_tertib_accepted_at?: string | null;
    tutor_feedback_submitted?: boolean;
    enforce_session_gate?: boolean;
    gate_status?: {
      materials_unlocked: boolean;
      forum_unlocked: boolean;
      reason: string | null;
    };
    presensi_status: string | null;
    presensi_done: boolean;
    accessed_material_ids: string[];
    replied_discussion_ids: string[];
    submitted_tugas_ids: string[];
    attempted_exam_ids: string[];
  } | null;
}

export interface StudentClassGradingSummary {
  grading_mode?: GradingMode;
  tuton_contribution_percent?: number;
  min_uas_for_tuton?: number;
  skor_diskusi?: number;
  skor_tuton?: number;
  uas_threshold_met?: boolean;
  effective_tuton_weight?: number;
  kelas: {
    id: string;
    nama_kelas: string;
    kode_mk: string;
    nama_mk: string;
    sks: number;
  };
  weights: {
    presensi: number;
    diskusi?: number;
    tugas: number;
    uts: number;
    uas: number;
  };
  attendance: {
    hadir_count: number;
    total_sesi_wajib: number;
    percent: number;
  };
  materials: {
    accessed_count: number;
    total_materials: number;
  };
  discussions: {
    replied_count: number;
    graded_count?: number;
    total_forum_sesi: number;
    avg_score?: number;
  };
  tugas: {
    submitted_count: number;
    graded_count: number;
    total_tugas: number;
    avg_score: number;
  };
  exams: {
    uts_score: number;
    uas_score: number;
    quiz_attempted_count: number;
  };
  progress_percent: number;
  progres_sementara: {
    skor_total: number;
    nilai_huruf: string;
    bobot_mutu: number;
    is_lulus: boolean;
  };
  nilai_akhir: {
    id: string;
    skor_presensi: number;
    skor_diskusi?: number;
    skor_tugas: number;
    skor_tuton?: number;
    skor_uts: number;
    skor_uas: number;
    skor_total: number;
    nilai_huruf: string;
    bobot_mutu: number;
    is_lulus: boolean;
    is_finalized: boolean;
    finalized_at: string | null;
  } | null;
}

export interface PresensiSummary {
  kelas_id: string;
  total_sesi: number;
  running_sesi_count?: number;
  attended_running_count?: number;
  hadir_count: number;
  terlambat_count?: number;
  izin_sakit_count: number;
  attendance_percent: number;
  running_attendance_percent?: number;
  policy?: {
    min_attendance_percent: number;
    attendance_open_before_min: number;
    attendance_tolerance_min: number;
    require_attendance_selfie?: boolean;
    require_attendance_location?: boolean;
    campus_latitude?: number | null;
    campus_longitude?: number | null;
    campus_radius_m?: number;
  };
  records: Array<{
    id: string;
    sesiId: string;
    status: 'hadir' | 'terlambat' | 'izin' | 'sakit' | 'alpha';
    lateMinutes?: number;
    latitude?: number | null;
    longitude?: number | null;
    locationAccuracyM?: number | null;
    distanceFromCampusM?: number | null;
    selfieUrl?: string | null;
    recordedAt: string;
  }>;
}

export interface TugasItem {
  id: string;
  sesiId?: string | null;
  judul: string;
  instruksi: string;
  lampiranUrl?: string | null;
  deadlineAt: string;
  hardCutoffAt: string | null;
  allowLate: boolean;
}

export interface TugasSubmissionItem {
  id: string;
  tugasId: string;
  fileUrl: string;
  fileHash: string;
  submittedAt: string;
  isLate: boolean;
  status: string;
  nilai: string | null;
  feedbackDosen: string | null;
}

export interface BahanAjarItem {
  id: string;
  judul: string;
  tipe: string;
  fileUrl: string;
  mataKuliah?: { id: string; kodeMk: string; namaMk: string };
}

export interface DispensationItem {
  id: string;
  targetType: 'sesi' | 'tugas' | 'exam';
  targetId: string;
  jenis: 'sakit' | 'izin' | 'dinas_kerja';
  alasan: string;
  status: 'pending' | 'approved' | 'rejected';
  extendedDeadlineAt?: string | null;
  catatanReviewer: string | null;
  createdAt: string;
}

export interface AnnouncementItem {
  id: string;
  judul: string;
  konten: string;
  kelasId: string | null;
  createdAt: string;
}

export interface LiveSessionItem {
  id: string;
  kelasId: string;
  sesiId?: string | null;
  judul: string;
  roomName: string;
  externalJoinUrl?: string | null;
  status: 'scheduled' | 'live' | 'ended';
  startedAt: string | null;
  endedAt: string | null;
}

export interface StudentOverviewResponse {
  min_attendance_percent: number;
  draft_krs_count?: number;
  pending_tuition_count?: number;
  upcoming_tasks: Array<{
    id: string;
    kelas_id: string;
    kode_mk: string;
    nama_mk: string;
    judul: string;
    deadline_at: string;
    allow_late: boolean;
  }>;
  upcoming_sessions: Array<{
    id: string;
    kelas_id: string;
    kode_mk: string;
    nama_mk: string;
    pertemuan_ke: number;
    judul: string;
    delivery_mode: 'ONLINE_ASYNC' | 'ONLINE_SYNC' | 'OFFLINE_CAMPUS';
    unlock_at: string | null;
    lock_at: string | null;
    attended: boolean;
  }>;
  exams: Array<{
    id: string;
    kelas_id: string;
    kode_mk: string;
    nama_mk: string;
    sks: number;
    nama_kelas: string;
    judul: string;
    tipe: 'quiz' | 'uts' | 'uas';
    window_start: string;
    window_end: string;
    durasi_menit: number;
    attendance_percent: number;
    running_sessions_count?: number;
    total_sessions_count?: number;
    eligible_by_attendance: boolean;
    attempt: {
      id: string;
      status: string;
      skor_akhir: string | null;
    } | null;
  }>;
}

export interface DiscussionRoomItem {
  id: string;
  nama: string;
  tipe: string;
  sesiId?: string | null;
  lockAt?: string | null;
  isGraded?: boolean;
}

export interface ChatMessageItem {
  id: string;
  message: string | null;
  attachmentUrl: string | null;
  createdAt: string;
  sender: { id: string; namaLengkap: string; primaryRole: string };
}
