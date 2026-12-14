-- CreateEnum
CREATE TYPE "StudyServiceScheme" AS ENUM ('SIPAS_NON_TTM', 'SIPAS_TTM', 'REGULER_NON_PAKET');

-- CreateEnum
CREATE TYPE "EnrollmentKind" AS ENUM ('PAKET', 'REGULER', 'ULANG');

-- CreateEnum
CREATE TYPE "GradingMode" AS ENUM ('CAMPUS_HYBRID', 'UT_TUTON');

-- CreateEnum
CREATE TYPE "MataKuliahCategory" AS ENUM ('INTI', 'NON_INTI', 'PILIHAN');

-- AlterEnum
BEGIN;
CREATE TYPE "PmbStatus_new" AS ENUM ('pending_payment', 'verified', 'revision_needed', 'selection_test', 'passed', 're_registration_pending', 're_registered', 'rejected', 'converted');
ALTER TABLE "public"."pmb_applicants" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "pmb_applicants" ALTER COLUMN "status" TYPE "PmbStatus_new" USING ("status"::text::"PmbStatus_new");
ALTER TYPE "PmbStatus" RENAME TO "PmbStatus_old";
ALTER TYPE "PmbStatus_new" RENAME TO "PmbStatus";
DROP TYPE "public"."PmbStatus_old";
ALTER TABLE "pmb_applicants" ALTER COLUMN "status" SET DEFAULT 'pending_payment';
COMMIT;

-- AlterEnum
ALTER TYPE "PublicDocCategory" ADD VALUE 'EBOOK_UMUM';

-- AlterEnum
BEGIN;
CREATE TYPE "TransactionItemType_new" AS ENUM ('CERTIFICATION', 'ACADEMY_COURSE', 'TUITION');
ALTER TABLE "transactions" ALTER COLUMN "item_type" TYPE "TransactionItemType_new" USING ("item_type"::text::"TransactionItemType_new");
ALTER TYPE "TransactionItemType" RENAME TO "TransactionItemType_old";
ALTER TYPE "TransactionItemType_new" RENAME TO "TransactionItemType";
DROP TYPE "public"."TransactionItemType_old";
COMMIT;

-- AlterTable
ALTER TABLE "academic_policies" ADD COLUMN     "enforce_session_attendance_gate" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "require_tuton_activation" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "bank_soals" ADD COLUMN     "is_archived" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "discussions" ADD COLUMN     "is_graded" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "lock_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "enrollments" ADD COLUMN     "ikut_tuton" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "jenis_pengambilan" "EnrollmentKind" NOT NULL DEFAULT 'REGULER',
ADD COLUMN     "registration_tx_id" UUID,
ADD COLUMN     "tata_tertib_accepted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "exams" ADD COLUMN     "sesi_id" UUID;

-- AlterTable
ALTER TABLE "kelas_kuliahs" ADD COLUMN     "bobot_diskusi" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "grading_mode" "GradingMode" NOT NULL DEFAULT 'CAMPUS_HYBRID',
ADD COLUMN     "min_uas_for_tuton" INTEGER NOT NULL DEFAULT 30,
ADD COLUMN     "tuton_contribution_percent" INTEGER NOT NULL DEFAULT 30;

-- AlterTable
ALTER TABLE "live_sessions" ADD COLUMN     "external_join_url" VARCHAR(500);

-- AlterTable
ALTER TABLE "mahasiswa_profiles" ADD COLUMN     "skema_layanan" "StudyServiceScheme" NOT NULL DEFAULT 'SIPAS_NON_TTM',
ADD COLUMN     "skema_ujian" VARCHAR(40),
ADD COLUMN     "sks_alih_kredit" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "sks_maksimal" INTEGER NOT NULL DEFAULT 24,
ADD COLUMN     "wilayah_ujian" VARCHAR(80);

-- AlterTable
ALTER TABLE "mata_kuliahs" ADD COLUMN     "kategori_mk" "MataKuliahCategory" NOT NULL DEFAULT 'INTI',
ADD COLUMN     "kode_setara_lama" VARCHAR(25),
ADD COLUMN     "kode_waktu_ujian" VARCHAR(10);

-- AlterTable
ALTER TABLE "nilai_akhirs" ADD COLUMN     "skor_diskusi" DECIMAL(5,2) NOT NULL DEFAULT 0,
ADD COLUMN     "skor_tuton" DECIMAL(5,2) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "public_documents" ADD COLUMN     "daftar_isi_url" VARCHAR(500),
ADD COLUMN     "edisi" VARCHAR(20),
ADD COLUMN     "isbn" VARCHAR(30),
ADD COLUMN     "jumlah_modul" INTEGER,
ADD COLUMN     "kode_bahan_ajar" VARCHAR(30),
ADD COLUMN     "tinjauan_url" VARCHAR(500);

-- CreateTable
CREATE TABLE "material_accesses" (
    "id" UUID NOT NULL,
    "bahan_ajar_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "first_accessed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_accessed_at" TIMESTAMP(3) NOT NULL,
    "access_count" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "material_accesses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "forum_scores" (
    "id" UUID NOT NULL,
    "kelas_id" UUID NOT NULL,
    "discussion_id" UUID NOT NULL,
    "enrollment_id" UUID NOT NULL,
    "nilai" DECIMAL(5,2) NOT NULL,
    "feedback_dosen" TEXT,
    "graded_by_id" UUID NOT NULL,
    "graded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "forum_scores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tutor_feedback_submissions" (
    "id" UUID NOT NULL,
    "kelas_id" UUID NOT NULL,
    "mahasiswa_id" UUID NOT NULL,
    "submitted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tutor_feedback_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tutor_feedbacks" (
    "id" UUID NOT NULL,
    "kelas_id" UUID NOT NULL,
    "rating_penguasaan" INTEGER NOT NULL,
    "rating_respon" INTEGER NOT NULL,
    "rating_keaktifan" INTEGER NOT NULL,
    "komentar" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tutor_feedbacks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mata_kuliah_documents" (
    "id" UUID NOT NULL,
    "mata_kuliah_id" UUID NOT NULL,
    "public_document_id" UUID NOT NULL,
    "is_primary" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mata_kuliah_documents_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "material_accesses_user_id_idx" ON "material_accesses"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "material_accesses_bahan_ajar_id_user_id_key" ON "material_accesses"("bahan_ajar_id", "user_id");

-- CreateIndex
CREATE INDEX "forum_scores_kelas_id_enrollment_id_idx" ON "forum_scores"("kelas_id", "enrollment_id");

-- CreateIndex
CREATE INDEX "forum_scores_enrollment_id_idx" ON "forum_scores"("enrollment_id");

-- CreateIndex
CREATE INDEX "forum_scores_graded_by_id_idx" ON "forum_scores"("graded_by_id");

-- CreateIndex
CREATE UNIQUE INDEX "forum_scores_discussion_id_enrollment_id_key" ON "forum_scores"("discussion_id", "enrollment_id");

-- CreateIndex
CREATE INDEX "tutor_feedback_submissions_mahasiswa_id_idx" ON "tutor_feedback_submissions"("mahasiswa_id");

-- CreateIndex
CREATE UNIQUE INDEX "tutor_feedback_submissions_kelas_id_mahasiswa_id_key" ON "tutor_feedback_submissions"("kelas_id", "mahasiswa_id");

-- CreateIndex
CREATE INDEX "tutor_feedbacks_kelas_id_idx" ON "tutor_feedbacks"("kelas_id");

-- CreateIndex
CREATE INDEX "mata_kuliah_documents_public_document_id_idx" ON "mata_kuliah_documents"("public_document_id");

-- CreateIndex
CREATE UNIQUE INDEX "mata_kuliah_documents_mata_kuliah_id_public_document_id_key" ON "mata_kuliah_documents"("mata_kuliah_id", "public_document_id");

-- CreateIndex
CREATE INDEX "academic_calendar_events_created_by_id_idx" ON "academic_calendar_events"("created_by_id");

-- CreateIndex
CREATE INDEX "announcements_prodi_id_idx" ON "announcements"("prodi_id");

-- CreateIndex
CREATE INDEX "announcements_created_by_id_idx" ON "announcements"("created_by_id");

-- CreateIndex
CREATE INDEX "bahan_ajars_uploaded_by_id_idx" ON "bahan_ajars"("uploaded_by_id");

-- CreateIndex
CREATE INDEX "bank_soals_created_by_id_idx" ON "bank_soals"("created_by_id");

-- CreateIndex
CREATE INDEX "certificates_skema_id_idx" ON "certificates"("skema_id");

-- CreateIndex
CREATE INDEX "chat_messages_sender_id_idx" ON "chat_messages"("sender_id");

-- CreateIndex
CREATE INDEX "cms_posts_created_by_id_idx" ON "cms_posts"("created_by_id");

-- CreateIndex
CREATE INDEX "data_change_requests_mahasiswa_id_idx" ON "data_change_requests"("mahasiswa_id");

-- CreateIndex
CREATE INDEX "data_change_requests_reviewed_by_id_idx" ON "data_change_requests"("reviewed_by_id");

-- CreateIndex
CREATE INDEX "discussions_sesi_id_idx" ON "discussions"("sesi_id");

-- CreateIndex
CREATE INDEX "enrollments_registration_tx_id_idx" ON "enrollments"("registration_tx_id");

-- CreateIndex
CREATE INDEX "exam_attempts_user_id_idx" ON "exam_attempts"("user_id");

-- CreateIndex
CREATE INDEX "exam_attempts_reviewed_by_id_idx" ON "exam_attempts"("reviewed_by_id");

-- CreateIndex
CREATE INDEX "exams_sesi_id_idx" ON "exams"("sesi_id");

-- CreateIndex
CREATE INDEX "exams_created_by_id_idx" ON "exams"("created_by_id");

-- CreateIndex
CREATE INDEX "izin_dispensasis_target_type_target_id_idx" ON "izin_dispensasis"("target_type", "target_id");

-- CreateIndex
CREATE INDEX "izin_dispensasis_reviewed_by_id_idx" ON "izin_dispensasis"("reviewed_by_id");

-- CreateIndex
CREATE INDEX "kelas_kuliahs_dosen_id_idx" ON "kelas_kuliahs"("dosen_id");

-- CreateIndex
CREATE INDEX "live_sessions_sesi_id_idx" ON "live_sessions"("sesi_id");

-- CreateIndex
CREATE INDEX "live_sessions_created_by_id_idx" ON "live_sessions"("created_by_id");

-- CreateIndex
CREATE INDEX "mahasiswa_documents_status_idx" ON "mahasiswa_documents"("status");

-- CreateIndex
CREATE INDEX "mahasiswa_documents_verified_by_id_idx" ON "mahasiswa_documents"("verified_by_id");

-- CreateIndex
CREATE INDEX "mahasiswa_profiles_dosen_pa_id_idx" ON "mahasiswa_profiles"("dosen_pa_id");

-- CreateIndex
CREATE INDEX "nilai_akhirs_finalized_by_id_idx" ON "nilai_akhirs"("finalized_by_id");

-- CreateIndex
CREATE INDEX "pmb_applicants_user_id_idx" ON "pmb_applicants"("user_id");

-- CreateIndex
CREATE INDEX "pmb_applicants_prodi_pilihan_1_id_idx" ON "pmb_applicants"("prodi_pilihan_1_id");

-- CreateIndex
CREATE INDEX "pmb_applicants_prodi_pilihan_2_id_idx" ON "pmb_applicants"("prodi_pilihan_2_id");

-- CreateIndex
CREATE INDEX "pmb_applicants_transaction_id_idx" ON "pmb_applicants"("transaction_id");

-- CreateIndex
CREATE INDEX "pmb_applicants_re_registration_tx_id_idx" ON "pmb_applicants"("re_registration_tx_id");

-- CreateIndex
CREATE INDEX "pmb_periods_tahun_akademik_id_idx" ON "pmb_periods"("tahun_akademik_id");

-- CreateIndex
CREATE INDEX "private_chat_messages_sender_id_idx" ON "private_chat_messages"("sender_id");

-- CreateIndex
CREATE UNIQUE INDEX "public_documents_kode_bahan_ajar_key" ON "public_documents"("kode_bahan_ajar");

-- CreateIndex
CREATE INDEX "public_documents_created_by_id_idx" ON "public_documents"("created_by_id");

-- CreateIndex
CREATE INDEX "public_tickets_user_id_idx" ON "public_tickets"("user_id");

-- CreateIndex
CREATE INDEX "public_tickets_handled_by_id_idx" ON "public_tickets"("handled_by_id");

-- CreateIndex
CREATE INDEX "refresh_tokens_expires_at_idx" ON "refresh_tokens"("expires_at");

-- CreateIndex
CREATE INDEX "sertifikasi_enrollments_skema_id_idx" ON "sertifikasi_enrollments"("skema_id");

-- CreateIndex
CREATE INDEX "sertifikasi_enrollments_transaction_id_idx" ON "sertifikasi_enrollments"("transaction_id");

-- CreateIndex
CREATE INDEX "sertifikasi_enrollments_pra_asesmen_verified_by_id_idx" ON "sertifikasi_enrollments"("pra_asesmen_verified_by_id");

-- CreateIndex
CREATE INDEX "skema_assessors_assigned_by_id_idx" ON "skema_assessors"("assigned_by_id");

-- CreateIndex
CREATE INDEX "skema_sertifikasis_prerequisite_skema_id_idx" ON "skema_sertifikasis"("prerequisite_skema_id");

-- CreateIndex
CREATE INDEX "training_attendances_user_id_idx" ON "training_attendances"("user_id");

-- CreateIndex
CREATE INDEX "training_attendances_verified_by_id_idx" ON "training_attendances"("verified_by_id");

-- CreateIndex
CREATE INDEX "transactions_item_type_item_id_idx" ON "transactions"("item_type", "item_id");

-- CreateIndex
CREATE INDEX "transactions_status_due_date_idx" ON "transactions"("status", "due_date");

-- CreateIndex
CREATE INDEX "transactions_tahun_akademik_id_idx" ON "transactions"("tahun_akademik_id");

-- CreateIndex
CREATE INDEX "tugas_sesi_id_idx" ON "tugas"("sesi_id");

-- CreateIndex
CREATE INDEX "tugas_submissions_graded_by_id_idx" ON "tugas_submissions"("graded_by_id");

-- AddForeignKey
ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_registration_tx_id_fkey" FOREIGN KEY ("registration_tx_id") REFERENCES "transactions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "material_accesses" ADD CONSTRAINT "material_accesses_bahan_ajar_id_fkey" FOREIGN KEY ("bahan_ajar_id") REFERENCES "bahan_ajars"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "material_accesses" ADD CONSTRAINT "material_accesses_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "forum_scores" ADD CONSTRAINT "forum_scores_kelas_id_fkey" FOREIGN KEY ("kelas_id") REFERENCES "kelas_kuliahs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "forum_scores" ADD CONSTRAINT "forum_scores_discussion_id_fkey" FOREIGN KEY ("discussion_id") REFERENCES "discussions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "forum_scores" ADD CONSTRAINT "forum_scores_enrollment_id_fkey" FOREIGN KEY ("enrollment_id") REFERENCES "enrollments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "forum_scores" ADD CONSTRAINT "forum_scores_graded_by_id_fkey" FOREIGN KEY ("graded_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tutor_feedback_submissions" ADD CONSTRAINT "tutor_feedback_submissions_kelas_id_fkey" FOREIGN KEY ("kelas_id") REFERENCES "kelas_kuliahs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tutor_feedback_submissions" ADD CONSTRAINT "tutor_feedback_submissions_mahasiswa_id_fkey" FOREIGN KEY ("mahasiswa_id") REFERENCES "mahasiswa_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tutor_feedbacks" ADD CONSTRAINT "tutor_feedbacks_kelas_id_fkey" FOREIGN KEY ("kelas_id") REFERENCES "kelas_kuliahs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exams" ADD CONSTRAINT "exams_sesi_id_fkey" FOREIGN KEY ("sesi_id") REFERENCES "sesi_kuliahs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mata_kuliah_documents" ADD CONSTRAINT "mata_kuliah_documents_mata_kuliah_id_fkey" FOREIGN KEY ("mata_kuliah_id") REFERENCES "mata_kuliahs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mata_kuliah_documents" ADD CONSTRAINT "mata_kuliah_documents_public_document_id_fkey" FOREIGN KEY ("public_document_id") REFERENCES "public_documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

