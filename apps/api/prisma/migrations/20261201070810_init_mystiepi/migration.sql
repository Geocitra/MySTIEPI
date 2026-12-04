-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('admin_akademik', 'admin_academy', 'dosen', 'instruktur_asesor', 'mahasiswa', 'peserta_umum');

-- CreateEnum
CREATE TYPE "AcademicStatus" AS ENUM ('aktif', 'cuti', 'lulus', 'do');

-- CreateEnum
CREATE TYPE "AttendanceEnforcement" AS ENUM ('warn', 'block_uas');

-- CreateEnum
CREATE TYPE "LateSubmissionMode" AS ENUM ('reject', 'allow_penalty', 'require_approval');

-- CreateEnum
CREATE TYPE "EnrollmentStatus" AS ENUM ('draft', 'approved', 'dropped');

-- CreateEnum
CREATE TYPE "DeliveryMode" AS ENUM ('ONLINE_ASYNC', 'ONLINE_SYNC', 'OFFLINE_CAMPUS');

-- CreateEnum
CREATE TYPE "BahanAjarType" AS ENUM ('pdf', 'video', 'slide', 'link');

-- CreateEnum
CREATE TYPE "PresensiStatus" AS ENUM ('hadir', 'izin', 'sakit', 'alpha');

-- CreateEnum
CREATE TYPE "PresensiSource" AS ENUM ('live_session', 'akses_materi', 'manual_dosen', 'dispensasi');

-- CreateEnum
CREATE TYPE "SubmissionStatus" AS ENUM ('submitted', 'graded', 'revision_needed');

-- CreateEnum
CREATE TYPE "DispensationTargetType" AS ENUM ('sesi', 'tugas', 'exam');

-- CreateEnum
CREATE TYPE "DispensationKind" AS ENUM ('sakit', 'izin', 'dinas_kerja');

-- CreateEnum
CREATE TYPE "DispensationStatus" AS ENUM ('pending', 'approved', 'rejected');

-- CreateEnum
CREATE TYPE "DiscussionType" AS ENUM ('grup_kelas', 'forum_sesi');

-- CreateEnum
CREATE TYPE "LiveSessionStatus" AS ENUM ('scheduled', 'live', 'ended', 'cancelled');

-- CreateEnum
CREATE TYPE "AcademyCategory" AS ENUM ('LANGUAGE_COMM', 'DIGITAL_TECH', 'CREATIVE_MEDIA', 'BUSINESS_MGMT', 'FINANCE_ACCOUNTING', 'PROF_SERVICES');

-- CreateEnum
CREATE TYPE "CertificateType" AS ENUM ('COURSE_COMPLETION', 'BNSP_COMPETENCY', 'INDUSTRY_VENDOR');

-- CreateEnum
CREATE TYPE "ExamType" AS ENUM ('quiz', 'uts', 'uas', 'sertifikasi', 'tryout');

-- CreateEnum
CREATE TYPE "SoalType" AS ENUM ('pg', 'esai', 'studi_kasus');

-- CreateEnum
CREATE TYPE "AttemptStatus" AS ENUM ('in_progress', 'submitted', 'auto_submitted', 'pending_assessor_review', 'graded', 'excused');

-- CreateEnum
CREATE TYPE "CertificateStatus" AS ENUM ('active', 'revoked');

-- CreateEnum
CREATE TYPE "SertifikasiEnrollmentStatus" AS ENUM ('pending_payment', 'active', 'completed', 'expired');

-- CreateEnum
CREATE TYPE "TransactionItemType" AS ENUM ('CERTIFICATION', 'ACADEMY_COURSE', 'TUITION', 'EVENT_TICKET');

-- CreateEnum
CREATE TYPE "TransactionStatus" AS ENUM ('pending', 'settlement', 'expire', 'cancel', 'deny', 'refund');

-- CreateEnum
CREATE TYPE "CommissionStatus" AS ENUM ('NONE', 'PENDING_SETTLEMENT', 'ELIGIBLE', 'CANCELLED_REFUND', 'PAID');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" VARCHAR(120) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "nama_lengkap" VARCHAR(120) NOT NULL,
    "no_hp" VARCHAR(20),
    "avatar_url" TEXT,
    "primary_role" "UserRole" NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "last_login_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refresh_tokens" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "token_hash" VARCHAR(255) NOT NULL,
    "user_agent" VARCHAR(255),
    "ip_address" VARCHAR(64),
    "expires_at" TIMESTAMP(3) NOT NULL,
    "revoked_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "program_studis" (
    "id" UUID NOT NULL,
    "kode_prodi" VARCHAR(20) NOT NULL,
    "nama_prodi" VARCHAR(100) NOT NULL,
    "jenjang" VARCHAR(10) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "program_studis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dosen_profiles" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "nidn" VARCHAR(30) NOT NULL,
    "prodi_id" UUID NOT NULL,
    "jabatan_akademik" VARCHAR(80),
    "spesialisasi" VARCHAR(120),
    "is_asesor" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dosen_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mahasiswa_profiles" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "nim" VARCHAR(30) NOT NULL,
    "prodi_id" UUID NOT NULL,
    "angkatan" INTEGER NOT NULL,
    "status_akademik" "AcademicStatus" NOT NULL DEFAULT 'aktif',
    "dosen_pa_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mahasiswa_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public_participant_profiles" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "nik" VARCHAR(30),
    "instansi" VARCHAR(120),
    "jabatan" VARCHAR(100),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "public_participant_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "academic_policies" (
    "id" UUID NOT NULL,
    "kode" VARCHAR(40) NOT NULL,
    "nama" VARCHAR(120) NOT NULL,
    "min_attendance_percent" INTEGER NOT NULL DEFAULT 75,
    "attendance_enforcement" "AttendanceEnforcement" NOT NULL DEFAULT 'warn',
    "late_submission_mode" "LateSubmissionMode" NOT NULL DEFAULT 'require_approval',
    "late_penalty_per_day" INTEGER NOT NULL DEFAULT 10,
    "exam_grace_period_sec" INTEGER NOT NULL DEFAULT 60,
    "grading_scale_json" JSONB NOT NULL,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "academic_policies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activity_logs" (
    "id" UUID NOT NULL,
    "user_id" UUID,
    "action" VARCHAR(80) NOT NULL,
    "entity_type" VARCHAR(60) NOT NULL,
    "entity_id" VARCHAR(64),
    "metadata_json" JSONB,
    "ip_address" VARCHAR(64),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "activity_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tahun_akademiks" (
    "id" UUID NOT NULL,
    "kode" VARCHAR(10) NOT NULL,
    "nama" VARCHAR(80) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT false,
    "krs_start_at" TIMESTAMP(3) NOT NULL,
    "krs_end_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tahun_akademiks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mata_kuliahs" (
    "id" UUID NOT NULL,
    "prodi_id" UUID NOT NULL,
    "kode_mk" VARCHAR(25) NOT NULL,
    "nama_mk" VARCHAR(120) NOT NULL,
    "sks" INTEGER NOT NULL,
    "semester_paket" INTEGER NOT NULL,
    "deskripsi" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mata_kuliahs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kelas_kuliahs" (
    "id" UUID NOT NULL,
    "mata_kuliah_id" UUID NOT NULL,
    "tahun_akademik_id" UUID NOT NULL,
    "dosen_id" UUID NOT NULL,
    "nama_kelas" VARCHAR(30) NOT NULL,
    "kuota" INTEGER NOT NULL,
    "bobot_presensi" INTEGER NOT NULL DEFAULT 15,
    "bobot_tugas" INTEGER NOT NULL DEFAULT 25,
    "bobot_uts" INTEGER NOT NULL DEFAULT 30,
    "bobot_uas" INTEGER NOT NULL DEFAULT 30,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "kelas_kuliahs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enrollments" (
    "id" UUID NOT NULL,
    "mahasiswa_id" UUID NOT NULL,
    "kelas_id" UUID NOT NULL,
    "status" "EnrollmentStatus" NOT NULL DEFAULT 'draft',
    "enrolled_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "approved_at" TIMESTAMP(3),
    "dropped_at" TIMESTAMP(3),
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "enrollments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "announcements" (
    "id" UUID NOT NULL,
    "judul" VARCHAR(160) NOT NULL,
    "konten" TEXT NOT NULL,
    "target_role" VARCHAR(30) NOT NULL DEFAULT 'all',
    "prodi_id" UUID,
    "created_by_id" UUID NOT NULL,
    "published_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "announcements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sesi_kuliahs" (
    "id" UUID NOT NULL,
    "kelas_id" UUID NOT NULL,
    "pertemuan_ke" INTEGER NOT NULL,
    "judul" VARCHAR(160) NOT NULL,
    "deskripsi" TEXT,
    "delivery_mode" "DeliveryMode" NOT NULL DEFAULT 'ONLINE_ASYNC',
    "unlock_at" TIMESTAMP(3),
    "lock_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sesi_kuliahs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bahan_ajars" (
    "id" UUID NOT NULL,
    "mata_kuliah_id" UUID NOT NULL,
    "sesi_id" UUID,
    "judul" VARCHAR(160) NOT NULL,
    "tipe" "BahanAjarType" NOT NULL,
    "file_url" VARCHAR(500) NOT NULL,
    "is_library_master" BOOLEAN NOT NULL DEFAULT false,
    "uploaded_by_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bahan_ajars_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "presensis" (
    "id" UUID NOT NULL,
    "sesi_id" UUID NOT NULL,
    "mahasiswa_id" UUID NOT NULL,
    "status" "PresensiStatus" NOT NULL,
    "sumber" "PresensiSource" NOT NULL,
    "recorded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "presensis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tugas" (
    "id" UUID NOT NULL,
    "kelas_id" UUID NOT NULL,
    "sesi_id" UUID,
    "judul" VARCHAR(160) NOT NULL,
    "instruksi" TEXT NOT NULL,
    "lampiran_url" VARCHAR(500),
    "deadline_at" TIMESTAMP(3) NOT NULL,
    "hard_cutoff_at" TIMESTAMP(3),
    "allow_late" BOOLEAN NOT NULL DEFAULT false,
    "max_file_mb" INTEGER NOT NULL DEFAULT 10,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tugas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tugas_submissions" (
    "id" UUID NOT NULL,
    "tugas_id" UUID NOT NULL,
    "mahasiswa_id" UUID NOT NULL,
    "file_url" VARCHAR(500) NOT NULL,
    "file_hash" VARCHAR(64) NOT NULL,
    "catatan_mahasiswa" TEXT,
    "submitted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "is_late" BOOLEAN NOT NULL DEFAULT false,
    "late_minutes" INTEGER NOT NULL DEFAULT 0,
    "penalty_percent" INTEGER NOT NULL DEFAULT 0,
    "status" "SubmissionStatus" NOT NULL DEFAULT 'submitted',
    "nilai" DECIMAL(5,2),
    "feedback_dosen" TEXT,
    "graded_by_id" UUID,
    "graded_at" TIMESTAMP(3),
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tugas_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "izin_dispensasis" (
    "id" UUID NOT NULL,
    "mahasiswa_id" UUID NOT NULL,
    "kelas_id" UUID NOT NULL,
    "target_type" "DispensationTargetType" NOT NULL,
    "target_id" UUID NOT NULL,
    "jenis" "DispensationKind" NOT NULL,
    "alasan" TEXT NOT NULL,
    "bukti_url" VARCHAR(500) NOT NULL,
    "status" "DispensationStatus" NOT NULL DEFAULT 'pending',
    "extended_deadline_at" TIMESTAMP(3),
    "catatan_reviewer" TEXT,
    "reviewed_by_id" UUID,
    "reviewed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "izin_dispensasis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "discussions" (
    "id" UUID NOT NULL,
    "kelas_id" UUID NOT NULL,
    "sesi_id" UUID,
    "nama" VARCHAR(120) NOT NULL,
    "tipe" "DiscussionType" NOT NULL DEFAULT 'grup_kelas',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "discussions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chat_messages" (
    "id" UUID NOT NULL,
    "discussion_id" UUID NOT NULL,
    "sender_id" UUID NOT NULL,
    "message" TEXT,
    "attachment_url" VARCHAR(500),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "chat_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "private_chat_messages" (
    "id" UUID NOT NULL,
    "sender_id" UUID NOT NULL,
    "recipient_id" UUID NOT NULL,
    "room_key" VARCHAR(100) NOT NULL,
    "message" TEXT NOT NULL,
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "private_chat_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "live_sessions" (
    "id" UUID NOT NULL,
    "kelas_id" UUID NOT NULL,
    "sesi_id" UUID,
    "judul" VARCHAR(160) NOT NULL,
    "room_name" VARCHAR(120) NOT NULL,
    "scheduled_at" TIMESTAMP(3) NOT NULL,
    "started_at" TIMESTAMP(3),
    "ended_at" TIMESTAMP(3),
    "recording_url" VARCHAR(500),
    "status" "LiveSessionStatus" NOT NULL DEFAULT 'scheduled',
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "live_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "nilai_akhirs" (
    "id" UUID NOT NULL,
    "enrollment_id" UUID NOT NULL,
    "skor_presensi" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "skor_tugas" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "skor_uts" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "skor_uas" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "skor_total" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "nilai_huruf" VARCHAR(4) NOT NULL,
    "bobot_mutu" DECIMAL(3,2) NOT NULL,
    "is_lulus" BOOLEAN NOT NULL,
    "is_finalized" BOOLEAN NOT NULL DEFAULT false,
    "finalized_by_id" UUID,
    "finalized_at" TIMESTAMP(3),
    "snapshot_kode_mk" VARCHAR(25),
    "snapshot_nama_mk" VARCHAR(120),
    "snapshot_sks" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "nilai_akhirs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "skema_sertifikasis" (
    "id" UUID NOT NULL,
    "kode_skema" VARCHAR(30) NOT NULL,
    "nama_skema" VARCHAR(160) NOT NULL,
    "deskripsi" TEXT,
    "academy_category" "AcademyCategory" NOT NULL,
    "certificate_type" "CertificateType" NOT NULL,
    "issuer_name" VARCHAR(160) NOT NULL,
    "lsp_scheme_code" VARCHAR(60),
    "is_counted_for_graduation" BOOLEAN NOT NULL DEFAULT true,
    "biaya" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "durasi_menit" INTEGER NOT NULL,
    "passing_grade" DECIMAL(5,2) NOT NULL DEFAULT 75,
    "max_attempts" INTEGER NOT NULL DEFAULT 2,
    "masa_berlaku_bulan" INTEGER,
    "is_published" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "skema_sertifikasis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sertifikasi_enrollments" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "skema_id" UUID NOT NULL,
    "referral_code" VARCHAR(30),
    "transaction_id" UUID,
    "status" "SertifikasiEnrollmentStatus" NOT NULL DEFAULT 'pending_payment',
    "activated_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sertifikasi_enrollments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bank_soals" (
    "id" UUID NOT NULL,
    "skema_id" UUID,
    "mata_kuliah_id" UUID,
    "tipe" "SoalType" NOT NULL,
    "pertanyaan" TEXT NOT NULL,
    "opsi_json" JSONB,
    "kunci_jawaban" TEXT NOT NULL,
    "bobot_poin" INTEGER NOT NULL DEFAULT 1,
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bank_soals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exams" (
    "id" UUID NOT NULL,
    "kelas_id" UUID,
    "skema_id" UUID,
    "jenis" "ExamType" NOT NULL,
    "judul" VARCHAR(160) NOT NULL,
    "window_start" TIMESTAMP(3) NOT NULL,
    "window_end" TIMESTAMP(3) NOT NULL,
    "durasi_menit" INTEGER NOT NULL,
    "jumlah_soal" INTEGER NOT NULL,
    "is_randomized" BOOLEAN NOT NULL DEFAULT true,
    "passing_grade" DECIMAL(5,2) NOT NULL DEFAULT 70,
    "max_attempts" INTEGER NOT NULL DEFAULT 1,
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "exams_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exam_attempts" (
    "id" UUID NOT NULL,
    "exam_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "attempt_no" INTEGER NOT NULL,
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "submitted_at" TIMESTAMP(3),
    "status" "AttemptStatus" NOT NULL DEFAULT 'in_progress',
    "soal_order_json" JSONB NOT NULL,
    "jawaban_json" JSONB NOT NULL DEFAULT '{}',
    "skor_akhir" DECIMAL(5,2),
    "is_passed" BOOLEAN,
    "tab_switch_count" INTEGER NOT NULL DEFAULT 0,
    "catatan_asesor" TEXT,
    "reviewed_by_id" UUID,
    "reviewed_at" TIMESTAMP(3),
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "exam_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "certificates" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "skema_id" UUID NOT NULL,
    "exam_attempt_id" UUID NOT NULL,
    "nomor_sertifikat" VARCHAR(80) NOT NULL,
    "verification_token" UUID NOT NULL,
    "certificate_type" "CertificateType" NOT NULL,
    "issuer_name" VARCHAR(160) NOT NULL,
    "status" "CertificateStatus" NOT NULL DEFAULT 'active',
    "revoke_reason" TEXT,
    "issued_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expired_at" TIMESTAMP(3),
    "pdf_url" VARCHAR(500),

    CONSTRAINT "certificates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transactions" (
    "id" UUID NOT NULL,
    "order_id" VARCHAR(100) NOT NULL,
    "user_id" UUID NOT NULL,
    "item_type" "TransactionItemType" NOT NULL,
    "item_id" UUID NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "status" "TransactionStatus" NOT NULL DEFAULT 'pending',
    "payment_type" VARCHAR(40),
    "referral_code" VARCHAR(30),
    "growth_partner_user_id" UUID,
    "commission_rate_percent" INTEGER NOT NULL DEFAULT 5,
    "commission_amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "commission_status" "CommissionStatus" NOT NULL DEFAULT 'NONE',
    "midtrans_payload_json" JSONB,
    "paid_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transactions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_primary_role_is_active_idx" ON "users"("primary_role", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_tokens_token_hash_key" ON "refresh_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "refresh_tokens_user_id_idx" ON "refresh_tokens"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "program_studis_kode_prodi_key" ON "program_studis"("kode_prodi");

-- CreateIndex
CREATE UNIQUE INDEX "dosen_profiles_user_id_key" ON "dosen_profiles"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "dosen_profiles_nidn_key" ON "dosen_profiles"("nidn");

-- CreateIndex
CREATE INDEX "dosen_profiles_prodi_id_idx" ON "dosen_profiles"("prodi_id");

-- CreateIndex
CREATE UNIQUE INDEX "mahasiswa_profiles_user_id_key" ON "mahasiswa_profiles"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "mahasiswa_profiles_nim_key" ON "mahasiswa_profiles"("nim");

-- CreateIndex
CREATE INDEX "mahasiswa_profiles_prodi_id_angkatan_idx" ON "mahasiswa_profiles"("prodi_id", "angkatan");

-- CreateIndex
CREATE UNIQUE INDEX "public_participant_profiles_user_id_key" ON "public_participant_profiles"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "academic_policies_kode_key" ON "academic_policies"("kode");

-- CreateIndex
CREATE INDEX "activity_logs_user_id_created_at_idx" ON "activity_logs"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "activity_logs_entity_type_entity_id_idx" ON "activity_logs"("entity_type", "entity_id");

-- CreateIndex
CREATE UNIQUE INDEX "tahun_akademiks_kode_key" ON "tahun_akademiks"("kode");

-- CreateIndex
CREATE INDEX "tahun_akademiks_is_active_idx" ON "tahun_akademiks"("is_active");

-- CreateIndex
CREATE UNIQUE INDEX "mata_kuliahs_kode_mk_key" ON "mata_kuliahs"("kode_mk");

-- CreateIndex
CREATE INDEX "mata_kuliahs_prodi_id_semester_paket_idx" ON "mata_kuliahs"("prodi_id", "semester_paket");

-- CreateIndex
CREATE INDEX "kelas_kuliahs_tahun_akademik_id_dosen_id_idx" ON "kelas_kuliahs"("tahun_akademik_id", "dosen_id");

-- CreateIndex
CREATE UNIQUE INDEX "kelas_kuliahs_mata_kuliah_id_tahun_akademik_id_nama_kelas_key" ON "kelas_kuliahs"("mata_kuliah_id", "tahun_akademik_id", "nama_kelas");

-- CreateIndex
CREATE INDEX "enrollments_kelas_id_status_idx" ON "enrollments"("kelas_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "enrollments_mahasiswa_id_kelas_id_key" ON "enrollments"("mahasiswa_id", "kelas_id");

-- CreateIndex
CREATE INDEX "announcements_target_role_published_at_idx" ON "announcements"("target_role", "published_at");

-- CreateIndex
CREATE UNIQUE INDEX "sesi_kuliahs_kelas_id_pertemuan_ke_key" ON "sesi_kuliahs"("kelas_id", "pertemuan_ke");

-- CreateIndex
CREATE INDEX "bahan_ajars_mata_kuliah_id_is_library_master_idx" ON "bahan_ajars"("mata_kuliah_id", "is_library_master");

-- CreateIndex
CREATE INDEX "bahan_ajars_sesi_id_idx" ON "bahan_ajars"("sesi_id");

-- CreateIndex
CREATE INDEX "presensis_mahasiswa_id_idx" ON "presensis"("mahasiswa_id");

-- CreateIndex
CREATE UNIQUE INDEX "presensis_sesi_id_mahasiswa_id_key" ON "presensis"("sesi_id", "mahasiswa_id");

-- CreateIndex
CREATE INDEX "tugas_kelas_id_deadline_at_idx" ON "tugas"("kelas_id", "deadline_at");

-- CreateIndex
CREATE INDEX "tugas_submissions_mahasiswa_id_status_idx" ON "tugas_submissions"("mahasiswa_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "tugas_submissions_tugas_id_mahasiswa_id_key" ON "tugas_submissions"("tugas_id", "mahasiswa_id");

-- CreateIndex
CREATE INDEX "izin_dispensasis_kelas_id_status_idx" ON "izin_dispensasis"("kelas_id", "status");

-- CreateIndex
CREATE INDEX "izin_dispensasis_mahasiswa_id_target_type_target_id_idx" ON "izin_dispensasis"("mahasiswa_id", "target_type", "target_id");

-- CreateIndex
CREATE INDEX "discussions_kelas_id_tipe_idx" ON "discussions"("kelas_id", "tipe");

-- CreateIndex
CREATE INDEX "chat_messages_discussion_id_created_at_idx" ON "chat_messages"("discussion_id", "created_at");

-- CreateIndex
CREATE INDEX "private_chat_messages_room_key_created_at_idx" ON "private_chat_messages"("room_key", "created_at");

-- CreateIndex
CREATE INDEX "private_chat_messages_recipient_id_is_read_idx" ON "private_chat_messages"("recipient_id", "is_read");

-- CreateIndex
CREATE UNIQUE INDEX "live_sessions_room_name_key" ON "live_sessions"("room_name");

-- CreateIndex
CREATE INDEX "live_sessions_kelas_id_scheduled_at_idx" ON "live_sessions"("kelas_id", "scheduled_at");

-- CreateIndex
CREATE UNIQUE INDEX "nilai_akhirs_enrollment_id_key" ON "nilai_akhirs"("enrollment_id");

-- CreateIndex
CREATE UNIQUE INDEX "skema_sertifikasis_kode_skema_key" ON "skema_sertifikasis"("kode_skema");

-- CreateIndex
CREATE INDEX "skema_sertifikasis_academy_category_certificate_type_is_pub_idx" ON "skema_sertifikasis"("academy_category", "certificate_type", "is_published");

-- CreateIndex
CREATE INDEX "sertifikasi_enrollments_status_idx" ON "sertifikasi_enrollments"("status");

-- CreateIndex
CREATE UNIQUE INDEX "sertifikasi_enrollments_user_id_skema_id_key" ON "sertifikasi_enrollments"("user_id", "skema_id");

-- CreateIndex
CREATE INDEX "bank_soals_skema_id_idx" ON "bank_soals"("skema_id");

-- CreateIndex
CREATE INDEX "bank_soals_mata_kuliah_id_idx" ON "bank_soals"("mata_kuliah_id");

-- CreateIndex
CREATE INDEX "exams_kelas_id_jenis_idx" ON "exams"("kelas_id", "jenis");

-- CreateIndex
CREATE INDEX "exams_skema_id_jenis_idx" ON "exams"("skema_id", "jenis");

-- CreateIndex
CREATE INDEX "exam_attempts_status_expires_at_idx" ON "exam_attempts"("status", "expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "exam_attempts_exam_id_user_id_attempt_no_key" ON "exam_attempts"("exam_id", "user_id", "attempt_no");

-- CreateIndex
CREATE UNIQUE INDEX "certificates_exam_attempt_id_key" ON "certificates"("exam_attempt_id");

-- CreateIndex
CREATE UNIQUE INDEX "certificates_nomor_sertifikat_key" ON "certificates"("nomor_sertifikat");

-- CreateIndex
CREATE UNIQUE INDEX "certificates_verification_token_key" ON "certificates"("verification_token");

-- CreateIndex
CREATE INDEX "certificates_user_id_status_idx" ON "certificates"("user_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "transactions_order_id_key" ON "transactions"("order_id");

-- CreateIndex
CREATE INDEX "transactions_user_id_status_idx" ON "transactions"("user_id", "status");

-- CreateIndex
CREATE INDEX "transactions_growth_partner_user_id_commission_status_idx" ON "transactions"("growth_partner_user_id", "commission_status");

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dosen_profiles" ADD CONSTRAINT "dosen_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dosen_profiles" ADD CONSTRAINT "dosen_profiles_prodi_id_fkey" FOREIGN KEY ("prodi_id") REFERENCES "program_studis"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mahasiswa_profiles" ADD CONSTRAINT "mahasiswa_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mahasiswa_profiles" ADD CONSTRAINT "mahasiswa_profiles_prodi_id_fkey" FOREIGN KEY ("prodi_id") REFERENCES "program_studis"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mahasiswa_profiles" ADD CONSTRAINT "mahasiswa_profiles_dosen_pa_id_fkey" FOREIGN KEY ("dosen_pa_id") REFERENCES "dosen_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public_participant_profiles" ADD CONSTRAINT "public_participant_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mata_kuliahs" ADD CONSTRAINT "mata_kuliahs_prodi_id_fkey" FOREIGN KEY ("prodi_id") REFERENCES "program_studis"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kelas_kuliahs" ADD CONSTRAINT "kelas_kuliahs_mata_kuliah_id_fkey" FOREIGN KEY ("mata_kuliah_id") REFERENCES "mata_kuliahs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kelas_kuliahs" ADD CONSTRAINT "kelas_kuliahs_tahun_akademik_id_fkey" FOREIGN KEY ("tahun_akademik_id") REFERENCES "tahun_akademiks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kelas_kuliahs" ADD CONSTRAINT "kelas_kuliahs_dosen_id_fkey" FOREIGN KEY ("dosen_id") REFERENCES "dosen_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_mahasiswa_id_fkey" FOREIGN KEY ("mahasiswa_id") REFERENCES "mahasiswa_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_kelas_id_fkey" FOREIGN KEY ("kelas_id") REFERENCES "kelas_kuliahs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "announcements" ADD CONSTRAINT "announcements_prodi_id_fkey" FOREIGN KEY ("prodi_id") REFERENCES "program_studis"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "announcements" ADD CONSTRAINT "announcements_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sesi_kuliahs" ADD CONSTRAINT "sesi_kuliahs_kelas_id_fkey" FOREIGN KEY ("kelas_id") REFERENCES "kelas_kuliahs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bahan_ajars" ADD CONSTRAINT "bahan_ajars_mata_kuliah_id_fkey" FOREIGN KEY ("mata_kuliah_id") REFERENCES "mata_kuliahs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bahan_ajars" ADD CONSTRAINT "bahan_ajars_sesi_id_fkey" FOREIGN KEY ("sesi_id") REFERENCES "sesi_kuliahs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bahan_ajars" ADD CONSTRAINT "bahan_ajars_uploaded_by_id_fkey" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "presensis" ADD CONSTRAINT "presensis_sesi_id_fkey" FOREIGN KEY ("sesi_id") REFERENCES "sesi_kuliahs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "presensis" ADD CONSTRAINT "presensis_mahasiswa_id_fkey" FOREIGN KEY ("mahasiswa_id") REFERENCES "mahasiswa_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tugas" ADD CONSTRAINT "tugas_kelas_id_fkey" FOREIGN KEY ("kelas_id") REFERENCES "kelas_kuliahs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tugas" ADD CONSTRAINT "tugas_sesi_id_fkey" FOREIGN KEY ("sesi_id") REFERENCES "sesi_kuliahs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tugas_submissions" ADD CONSTRAINT "tugas_submissions_tugas_id_fkey" FOREIGN KEY ("tugas_id") REFERENCES "tugas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tugas_submissions" ADD CONSTRAINT "tugas_submissions_mahasiswa_id_fkey" FOREIGN KEY ("mahasiswa_id") REFERENCES "mahasiswa_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tugas_submissions" ADD CONSTRAINT "tugas_submissions_graded_by_id_fkey" FOREIGN KEY ("graded_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "izin_dispensasis" ADD CONSTRAINT "izin_dispensasis_mahasiswa_id_fkey" FOREIGN KEY ("mahasiswa_id") REFERENCES "mahasiswa_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "izin_dispensasis" ADD CONSTRAINT "izin_dispensasis_kelas_id_fkey" FOREIGN KEY ("kelas_id") REFERENCES "kelas_kuliahs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "izin_dispensasis" ADD CONSTRAINT "izin_dispensasis_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discussions" ADD CONSTRAINT "discussions_kelas_id_fkey" FOREIGN KEY ("kelas_id") REFERENCES "kelas_kuliahs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discussions" ADD CONSTRAINT "discussions_sesi_id_fkey" FOREIGN KEY ("sesi_id") REFERENCES "sesi_kuliahs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_discussion_id_fkey" FOREIGN KEY ("discussion_id") REFERENCES "discussions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "private_chat_messages" ADD CONSTRAINT "private_chat_messages_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "private_chat_messages" ADD CONSTRAINT "private_chat_messages_recipient_id_fkey" FOREIGN KEY ("recipient_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "live_sessions" ADD CONSTRAINT "live_sessions_kelas_id_fkey" FOREIGN KEY ("kelas_id") REFERENCES "kelas_kuliahs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "live_sessions" ADD CONSTRAINT "live_sessions_sesi_id_fkey" FOREIGN KEY ("sesi_id") REFERENCES "sesi_kuliahs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "live_sessions" ADD CONSTRAINT "live_sessions_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nilai_akhirs" ADD CONSTRAINT "nilai_akhirs_enrollment_id_fkey" FOREIGN KEY ("enrollment_id") REFERENCES "enrollments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nilai_akhirs" ADD CONSTRAINT "nilai_akhirs_finalized_by_id_fkey" FOREIGN KEY ("finalized_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sertifikasi_enrollments" ADD CONSTRAINT "sertifikasi_enrollments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sertifikasi_enrollments" ADD CONSTRAINT "sertifikasi_enrollments_skema_id_fkey" FOREIGN KEY ("skema_id") REFERENCES "skema_sertifikasis"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sertifikasi_enrollments" ADD CONSTRAINT "sertifikasi_enrollments_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_soals" ADD CONSTRAINT "bank_soals_skema_id_fkey" FOREIGN KEY ("skema_id") REFERENCES "skema_sertifikasis"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_soals" ADD CONSTRAINT "bank_soals_mata_kuliah_id_fkey" FOREIGN KEY ("mata_kuliah_id") REFERENCES "mata_kuliahs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_soals" ADD CONSTRAINT "bank_soals_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exams" ADD CONSTRAINT "exams_kelas_id_fkey" FOREIGN KEY ("kelas_id") REFERENCES "kelas_kuliahs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exams" ADD CONSTRAINT "exams_skema_id_fkey" FOREIGN KEY ("skema_id") REFERENCES "skema_sertifikasis"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exams" ADD CONSTRAINT "exams_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_attempts" ADD CONSTRAINT "exam_attempts_exam_id_fkey" FOREIGN KEY ("exam_id") REFERENCES "exams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_attempts" ADD CONSTRAINT "exam_attempts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_attempts" ADD CONSTRAINT "exam_attempts_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certificates" ADD CONSTRAINT "certificates_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certificates" ADD CONSTRAINT "certificates_skema_id_fkey" FOREIGN KEY ("skema_id") REFERENCES "skema_sertifikasis"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certificates" ADD CONSTRAINT "certificates_exam_attempt_id_fkey" FOREIGN KEY ("exam_attempt_id") REFERENCES "exam_attempts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_growth_partner_user_id_fkey" FOREIGN KEY ("growth_partner_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
