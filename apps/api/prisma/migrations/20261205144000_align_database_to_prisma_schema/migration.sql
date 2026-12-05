-- CreateEnum
CREATE TYPE "SkemaAssignmentRole" AS ENUM ('INSTRUKTUR', 'ASESOR');

-- CreateEnum
CREATE TYPE "PraAsesmenStatus" AS ENUM ('NOT_SUBMITTED', 'SUBMITTED', 'APPROVED', 'REVISION_NEEDED');

-- CreateEnum
CREATE TYPE "MahasiswaDocType" AS ENUM ('PAS_FOTO', 'SURAT_KEABSAHAN', 'KTP', 'IJAZAH', 'TRANSKRIP_RPL');

-- CreateEnum
CREATE TYPE "MahasiswaDocStatus" AS ENUM ('pending', 'verified', 'revision_needed');

-- CreateEnum
CREATE TYPE "CalendarEventCategory" AS ENUM ('REGISTRASI', 'PEMBAYARAN', 'PERKULIAHAN', 'UJIAN', 'YUDISIUM', 'UMUM');

-- AlterEnum
ALTER TYPE "ExamType" ADD VALUE 'pmb_seleksi';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PmbStatus" ADD VALUE 'revision_needed';
ALTER TYPE "PmbStatus" ADD VALUE 'selection_test';
ALTER TYPE "PmbStatus" ADD VALUE 're_registration_pending';
ALTER TYPE "PmbStatus" ADD VALUE 're_registered';

-- AlterEnum
ALTER TYPE "PresensiStatus" ADD VALUE 'terlambat';

-- AlterTable
ALTER TABLE "academic_policies" ADD COLUMN     "attendance_open_before_min" INTEGER NOT NULL DEFAULT 15,
ADD COLUMN     "attendance_tolerance_min" INTEGER NOT NULL DEFAULT 15;

-- AlterTable
ALTER TABLE "announcements" ADD COLUMN     "kelas_id" UUID;

-- AlterTable
ALTER TABLE "bank_soals" ADD COLUMN     "pmb_period_id" UUID;

-- AlterTable
ALTER TABLE "enrollments" ADD COLUMN     "tuton_activated_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "exams" ADD COLUMN     "pmb_period_id" UUID;

-- AlterTable
ALTER TABLE "kelas_kuliahs" ADD COLUMN     "hari" VARCHAR(20),
ADD COLUMN     "jam_mulai" VARCHAR(10),
ADD COLUMN     "jam_selesai" VARCHAR(10),
ADD COLUMN     "lokasi" VARCHAR(120) DEFAULT 'LMS MySTIEPI (Online)',
ADD COLUMN     "metode_pembelajaran" VARCHAR(60) DEFAULT 'Tuweb / Tuton',
ADD COLUMN     "tanggal_mulai" DATE;

-- AlterTable
ALTER TABLE "mahasiswa_profiles" ADD COLUMN     "layanan_studi" VARCHAR(60) DEFAULT 'Reguler',
ADD COLUMN     "masa_registrasi_awal" VARCHAR(40),
ADD COLUMN     "pokjar" VARCHAR(120),
ADD COLUMN     "unit_kampus" VARCHAR(120) DEFAULT 'Kampus Pusat - STIEPI';

-- AlterTable
ALTER TABLE "pmb_applicants" ADD COLUMN     "asal_perguruan_tinggi" VARCHAR(150),
ADD COLUMN     "cbt_score" DECIMAL(5,2),
ADD COLUMN     "ijazah_url" VARCHAR(500),
ADD COLUMN     "interview_score" DECIMAL(5,2),
ADD COLUMN     "is_rpl" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "ktp_url" VARCHAR(500),
ADD COLUMN     "pas_foto_url" VARCHAR(500),
ADD COLUMN     "re_registration_tx_id" UUID,
ADD COLUMN     "transkrip_rpl_url" VARCHAR(500),
ADD COLUMN     "user_id" UUID;

-- AlterTable
ALTER TABLE "pmb_periods" ADD COLUMN     "biaya_daftar_ulang" DECIMAL(12,2) NOT NULL DEFAULT 0,
ADD COLUMN     "requires_cbt" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "presensis" ADD COLUMN     "late_minutes" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "sertifikasi_enrollments" ADD COLUMN     "portfolio_url" VARCHAR(500),
ADD COLUMN     "pra_asesmen_note" TEXT,
ADD COLUMN     "pra_asesmen_status" "PraAsesmenStatus" NOT NULL DEFAULT 'NOT_SUBMITTED',
ADD COLUMN     "pra_asesmen_verified_at" TIMESTAMP(3),
ADD COLUMN     "pra_asesmen_verified_by_id" UUID,
ADD COLUMN     "self_assessment_notes" TEXT;

-- AlterTable
ALTER TABLE "sesi_kuliahs" ADD COLUMN     "attendance_pin" VARCHAR(10),
ADD COLUMN     "bap_recorded_at" TIMESTAMP(3),
ADD COLUMN     "bap_summary" TEXT;

-- AlterTable
ALTER TABLE "transactions" ADD COLUMN     "billing_title" VARCHAR(160),
ADD COLUMN     "due_date" TIMESTAMP(3),
ADD COLUMN     "tahun_akademik_id" UUID;

-- CreateTable
CREATE TABLE "skema_assessors" (
    "id" UUID NOT NULL,
    "skema_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "assignment_role" "SkemaAssignmentRole" NOT NULL DEFAULT 'ASESOR',
    "assigned_by_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "skema_assessors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mahasiswa_biodatas" (
    "id" UUID NOT NULL,
    "mahasiswa_id" UUID NOT NULL,
    "nik" VARCHAR(20),
    "tempat_lahir" VARCHAR(80),
    "tanggal_lahir" DATE,
    "agama" VARCHAR(30),
    "jenis_kelamin" VARCHAR(20),
    "kewarganegaraan" VARCHAR(10) DEFAULT 'WNI',
    "nama_ibu" VARCHAR(120),
    "alamat_lengkap" TEXT,
    "no_telp_rumah" VARCHAR(25),
    "no_telp_kantor" VARCHAR(25),
    "no_hp_2" VARCHAR(25),
    "no_kontak_kerabat" VARCHAR(25),
    "email_alternatif" VARCHAR(120),
    "akun_fb" VARCHAR(120),
    "akun_ig" VARCHAR(120),
    "akun_tw" VARCHAR(120),
    "jenjang_pendidikan_terakhir" VARCHAR(60),
    "pernah_kuliah" BOOLEAN NOT NULL DEFAULT false,
    "nomor_ijazah" VARCHAR(80),
    "tahun_ijazah_sma" VARCHAR(10),
    "jurusan_sma" VARCHAR(80),
    "tahun_ijazah_akhir" VARCHAR(10),
    "nilai_nem_ipk" VARCHAR(20),
    "ajukan_alih_kredit" BOOLEAN NOT NULL DEFAULT false,
    "nama_pt_asal" VARCHAR(150),
    "status_pekerjaan" VARCHAR(80),
    "sumber_informasi" VARCHAR(120),
    "tujuan_masuk" VARCHAR(150),
    "rencana_lama_studi" VARCHAR(40),
    "nama_bank" VARCHAR(80),
    "nomor_rekening" VARCHAR(50),
    "nama_pemilik_rekening" VARCHAR(120),
    "alamat_bahan_ajar" TEXT,
    "is_difabel" BOOLEAN NOT NULL DEFAULT false,
    "kategori_difabel" VARCHAR(120),
    "pakai_alat_bantu" BOOLEAN NOT NULL DEFAULT false,
    "is_guru" BOOLEAN NOT NULL DEFAULT false,
    "no_nuptk" VARCHAR(40),
    "tingkat_mengajar" VARCHAR(80),
    "bidang_studi_guru" VARCHAR(120),
    "tempat_mengajar" VARCHAR(150),
    "lama_mengajar_tahun" INTEGER DEFAULT 0,
    "status_guru" VARCHAR(80),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mahasiswa_biodatas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mahasiswa_documents" (
    "id" UUID NOT NULL,
    "mahasiswa_id" UUID NOT NULL,
    "jenis_dokumen" "MahasiswaDocType" NOT NULL,
    "file_url" VARCHAR(500) NOT NULL,
    "status" "MahasiswaDocStatus" NOT NULL DEFAULT 'pending',
    "catatan" TEXT,
    "verified_by_id" UUID,
    "verified_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mahasiswa_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "academic_calendar_events" (
    "id" UUID NOT NULL,
    "tahun_akademik_id" UUID NOT NULL,
    "judul" VARCHAR(160) NOT NULL,
    "kategori" "CalendarEventCategory" NOT NULL DEFAULT 'UMUM',
    "tanggal_mulai" DATE NOT NULL,
    "tanggal_selesai" DATE NOT NULL,
    "deskripsi" TEXT,
    "is_published" BOOLEAN NOT NULL DEFAULT true,
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "academic_calendar_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "skema_assessors_user_id_idx" ON "skema_assessors"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "skema_assessors_skema_id_user_id_key" ON "skema_assessors"("skema_id", "user_id");

-- CreateIndex
CREATE UNIQUE INDEX "mahasiswa_biodatas_mahasiswa_id_key" ON "mahasiswa_biodatas"("mahasiswa_id");

-- CreateIndex
CREATE INDEX "mahasiswa_biodatas_nik_idx" ON "mahasiswa_biodatas"("nik");

-- CreateIndex
CREATE UNIQUE INDEX "mahasiswa_documents_mahasiswa_id_jenis_dokumen_key" ON "mahasiswa_documents"("mahasiswa_id", "jenis_dokumen");

-- CreateIndex
CREATE INDEX "academic_calendar_events_tahun_akademik_id_tanggal_mulai_ta_idx" ON "academic_calendar_events"("tahun_akademik_id", "tanggal_mulai", "tanggal_selesai");

-- CreateIndex
CREATE INDEX "announcements_kelas_id_published_at_idx" ON "announcements"("kelas_id", "published_at");

-- CreateIndex
CREATE INDEX "bank_soals_pmb_period_id_idx" ON "bank_soals"("pmb_period_id");

-- CreateIndex
CREATE INDEX "exams_pmb_period_id_jenis_idx" ON "exams"("pmb_period_id", "jenis");

-- CreateIndex
CREATE UNIQUE INDEX "pmb_applicants_period_id_nik_key" ON "pmb_applicants"("period_id", "nik");

-- AddForeignKey
ALTER TABLE "announcements" ADD CONSTRAINT "announcements_kelas_id_fkey" FOREIGN KEY ("kelas_id") REFERENCES "kelas_kuliahs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sertifikasi_enrollments" ADD CONSTRAINT "sertifikasi_enrollments_pra_asesmen_verified_by_id_fkey" FOREIGN KEY ("pra_asesmen_verified_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "skema_assessors" ADD CONSTRAINT "skema_assessors_skema_id_fkey" FOREIGN KEY ("skema_id") REFERENCES "skema_sertifikasis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "skema_assessors" ADD CONSTRAINT "skema_assessors_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "skema_assessors" ADD CONSTRAINT "skema_assessors_assigned_by_id_fkey" FOREIGN KEY ("assigned_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bank_soals" ADD CONSTRAINT "bank_soals_pmb_period_id_fkey" FOREIGN KEY ("pmb_period_id") REFERENCES "pmb_periods"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exams" ADD CONSTRAINT "exams_pmb_period_id_fkey" FOREIGN KEY ("pmb_period_id") REFERENCES "pmb_periods"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_tahun_akademik_id_fkey" FOREIGN KEY ("tahun_akademik_id") REFERENCES "tahun_akademiks"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pmb_applicants" ADD CONSTRAINT "pmb_applicants_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pmb_applicants" ADD CONSTRAINT "pmb_applicants_re_registration_tx_id_fkey" FOREIGN KEY ("re_registration_tx_id") REFERENCES "transactions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mahasiswa_biodatas" ADD CONSTRAINT "mahasiswa_biodatas_mahasiswa_id_fkey" FOREIGN KEY ("mahasiswa_id") REFERENCES "mahasiswa_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mahasiswa_documents" ADD CONSTRAINT "mahasiswa_documents_mahasiswa_id_fkey" FOREIGN KEY ("mahasiswa_id") REFERENCES "mahasiswa_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mahasiswa_documents" ADD CONSTRAINT "mahasiswa_documents_verified_by_id_fkey" FOREIGN KEY ("verified_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "academic_calendar_events" ADD CONSTRAINT "academic_calendar_events_tahun_akademik_id_fkey" FOREIGN KEY ("tahun_akademik_id") REFERENCES "tahun_akademiks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "academic_calendar_events" ADD CONSTRAINT "academic_calendar_events_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
