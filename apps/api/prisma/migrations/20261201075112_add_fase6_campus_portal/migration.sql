-- CreateEnum
CREATE TYPE "PmbJalur" AS ENUM ('reguler', 'karyawan', 'beasiswa', 'pindahan');

-- CreateEnum
CREATE TYPE "PmbStatus" AS ENUM ('draft', 'pending_payment', 'verified', 'passed', 'rejected', 'converted');

-- CreateEnum
CREATE TYPE "TicketCategory" AS ENUM ('PPID_INFORMASI', 'PPID_KEBERATAN', 'PENGADUAN_LAYANAN', 'HELPDESK_LMS');

-- CreateEnum
CREATE TYPE "TicketStatus" AS ENUM ('open', 'in_review', 'responded', 'closed');

-- CreateEnum
CREATE TYPE "DataChangeStatus" AS ENUM ('pending', 'approved', 'rejected');

-- CreateEnum
CREATE TYPE "PublicDocCategory" AS ENUM ('AKREDITASI', 'PANDUAN', 'LAPORAN_AMI', 'LAPORAN_KEUANGAN', 'KALENDER_AKADEMIK');

-- CreateEnum
CREATE TYPE "CmsPostType" AS ENUM ('BERITA', 'AGENDA');

-- CreateTable
CREATE TABLE "pmb_periods" (
    "id" UUID NOT NULL,
    "tahun_akademik_id" UUID NOT NULL,
    "nama_gelombang" VARCHAR(120) NOT NULL,
    "jalur" "PmbJalur" NOT NULL,
    "biaya_pendaftaran" DECIMAL(12,2) NOT NULL DEFAULT 250000,
    "open_at" TIMESTAMP(3) NOT NULL,
    "close_at" TIMESTAMP(3) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pmb_periods_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pmb_applicants" (
    "id" UUID NOT NULL,
    "no_pendaftaran" VARCHAR(40) NOT NULL,
    "period_id" UUID NOT NULL,
    "prodi_pilihan_1_id" UUID NOT NULL,
    "prodi_pilihan_2_id" UUID,
    "nama_lengkap" VARCHAR(120) NOT NULL,
    "email" VARCHAR(120) NOT NULL,
    "no_hp" VARCHAR(20) NOT NULL,
    "nik" VARCHAR(20) NOT NULL,
    "asal_sekolah" VARCHAR(150) NOT NULL,
    "referral_code" VARCHAR(30),
    "transaction_id" UUID,
    "status" "PmbStatus" NOT NULL DEFAULT 'pending_payment',
    "catatan_seleksi" TEXT,
    "converted_user_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pmb_applicants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public_tickets" (
    "id" UUID NOT NULL,
    "ticket_number" VARCHAR(40) NOT NULL,
    "kategori" "TicketCategory" NOT NULL,
    "user_id" UUID,
    "is_anonymous" BOOLEAN NOT NULL DEFAULT false,
    "pemohon_nama" VARCHAR(120),
    "pemohon_email" VARCHAR(120),
    "subjek" VARCHAR(160) NOT NULL,
    "deskripsi" TEXT NOT NULL,
    "lampiran_url" VARCHAR(500),
    "status" "TicketStatus" NOT NULL DEFAULT 'open',
    "response_text" TEXT,
    "handled_by_id" UUID,
    "responded_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "public_tickets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "data_change_requests" (
    "id" UUID NOT NULL,
    "mahasiswa_id" UUID NOT NULL,
    "field_changes_json" JSONB NOT NULL,
    "reason" TEXT NOT NULL,
    "bukti_url" VARCHAR(500) NOT NULL,
    "status" "DataChangeStatus" NOT NULL DEFAULT 'pending',
    "catatan_reviewer" TEXT,
    "reviewed_by_id" UUID,
    "reviewed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "data_change_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public_documents" (
    "id" UUID NOT NULL,
    "kategori" "PublicDocCategory" NOT NULL,
    "judul" VARCHAR(160) NOT NULL,
    "deskripsi" TEXT,
    "file_url" VARCHAR(500) NOT NULL,
    "is_published" BOOLEAN NOT NULL DEFAULT true,
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "public_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cms_posts" (
    "id" UUID NOT NULL,
    "tipe" "CmsPostType" NOT NULL,
    "slug" VARCHAR(160) NOT NULL,
    "judul" VARCHAR(160) NOT NULL,
    "ringkasan" VARCHAR(500),
    "konten" TEXT NOT NULL,
    "thumbnail_url" VARCHAR(500),
    "event_date" TIMESTAMP(3),
    "is_published" BOOLEAN NOT NULL DEFAULT true,
    "created_by_id" UUID NOT NULL,
    "published_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cms_posts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "pmb_periods_is_active_open_at_close_at_idx" ON "pmb_periods"("is_active", "open_at", "close_at");

-- CreateIndex
CREATE UNIQUE INDEX "pmb_applicants_no_pendaftaran_key" ON "pmb_applicants"("no_pendaftaran");

-- CreateIndex
CREATE UNIQUE INDEX "pmb_applicants_converted_user_id_key" ON "pmb_applicants"("converted_user_id");

-- CreateIndex
CREATE INDEX "pmb_applicants_status_idx" ON "pmb_applicants"("status");

-- CreateIndex
CREATE UNIQUE INDEX "pmb_applicants_period_id_email_key" ON "pmb_applicants"("period_id", "email");

-- CreateIndex
CREATE UNIQUE INDEX "public_tickets_ticket_number_key" ON "public_tickets"("ticket_number");

-- CreateIndex
CREATE INDEX "public_tickets_kategori_status_idx" ON "public_tickets"("kategori", "status");

-- CreateIndex
CREATE INDEX "data_change_requests_status_created_at_idx" ON "data_change_requests"("status", "created_at");

-- CreateIndex
CREATE INDEX "public_documents_kategori_is_published_idx" ON "public_documents"("kategori", "is_published");

-- CreateIndex
CREATE UNIQUE INDEX "cms_posts_slug_key" ON "cms_posts"("slug");

-- CreateIndex
CREATE INDEX "cms_posts_tipe_is_published_published_at_idx" ON "cms_posts"("tipe", "is_published", "published_at");

-- AddForeignKey
ALTER TABLE "pmb_periods" ADD CONSTRAINT "pmb_periods_tahun_akademik_id_fkey" FOREIGN KEY ("tahun_akademik_id") REFERENCES "tahun_akademiks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pmb_applicants" ADD CONSTRAINT "pmb_applicants_period_id_fkey" FOREIGN KEY ("period_id") REFERENCES "pmb_periods"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pmb_applicants" ADD CONSTRAINT "pmb_applicants_prodi_pilihan_1_id_fkey" FOREIGN KEY ("prodi_pilihan_1_id") REFERENCES "program_studis"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pmb_applicants" ADD CONSTRAINT "pmb_applicants_prodi_pilihan_2_id_fkey" FOREIGN KEY ("prodi_pilihan_2_id") REFERENCES "program_studis"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pmb_applicants" ADD CONSTRAINT "pmb_applicants_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pmb_applicants" ADD CONSTRAINT "pmb_applicants_converted_user_id_fkey" FOREIGN KEY ("converted_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public_tickets" ADD CONSTRAINT "public_tickets_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public_tickets" ADD CONSTRAINT "public_tickets_handled_by_id_fkey" FOREIGN KEY ("handled_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "data_change_requests" ADD CONSTRAINT "data_change_requests_mahasiswa_id_fkey" FOREIGN KEY ("mahasiswa_id") REFERENCES "mahasiswa_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "data_change_requests" ADD CONSTRAINT "data_change_requests_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public_documents" ADD CONSTRAINT "public_documents_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cms_posts" ADD CONSTRAINT "cms_posts_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
