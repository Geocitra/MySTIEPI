-- CreateEnum
CREATE TYPE "ProgramKind" AS ENUM ('PELATIHAN', 'SERTIFIKASI_LSP');

-- CreateEnum
CREATE TYPE "TrainingDeliveryMode" AS ENUM ('ONLINE', 'OFFLINE', 'BLENDED');

-- CreateEnum
CREATE TYPE "ProgramAudience" AS ENUM ('MAHASISWA_ONLY', 'UMUM_EXTERNAL', 'ALL');

-- CreateEnum
CREATE TYPE "TrainingAttendanceStatus" AS ENUM ('registered', 'attending', 'completed', 'failed');

-- AlterTable
ALTER TABLE "certificates" ALTER COLUMN "exam_attempt_id" DROP NOT NULL;

-- AlterTable
ALTER TABLE "skema_sertifikasis" ADD COLUMN     "delivery_mode" "TrainingDeliveryMode" NOT NULL DEFAULT 'ONLINE',
ADD COLUMN     "external_portal_url" VARCHAR(500),
ADD COLUMN     "jadwal_mulai" TIMESTAMP(3),
ADD COLUMN     "jadwal_selesai" TIMESTAMP(3),
ADD COLUMN     "lokasi_offline" VARCHAR(200),
ADD COLUMN     "prerequisite_skema_id" UUID,
ADD COLUMN     "program_kind" "ProgramKind" NOT NULL DEFAULT 'PELATIHAN',
ADD COLUMN     "target_audience" "ProgramAudience" NOT NULL DEFAULT 'MAHASISWA_ONLY';

-- CreateTable
CREATE TABLE "training_attendances" (
    "id" UUID NOT NULL,
    "enrollment_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "skema_id" UUID NOT NULL,
    "status" "TrainingAttendanceStatus" NOT NULL DEFAULT 'registered',
    "notes" TEXT,
    "verified_by_id" UUID,
    "verified_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "training_attendances_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "training_attendances_enrollment_id_key" ON "training_attendances"("enrollment_id");

-- CreateIndex
CREATE INDEX "training_attendances_skema_id_status_idx" ON "training_attendances"("skema_id", "status");

-- CreateIndex
CREATE INDEX "skema_sertifikasis_program_kind_delivery_mode_target_audien_idx" ON "skema_sertifikasis"("program_kind", "delivery_mode", "target_audience", "is_published");

-- AddForeignKey
ALTER TABLE "skema_sertifikasis" ADD CONSTRAINT "skema_sertifikasis_prerequisite_skema_id_fkey" FOREIGN KEY ("prerequisite_skema_id") REFERENCES "skema_sertifikasis"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_attendances" ADD CONSTRAINT "training_attendances_enrollment_id_fkey" FOREIGN KEY ("enrollment_id") REFERENCES "sertifikasi_enrollments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_attendances" ADD CONSTRAINT "training_attendances_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_attendances" ADD CONSTRAINT "training_attendances_skema_id_fkey" FOREIGN KEY ("skema_id") REFERENCES "skema_sertifikasis"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_attendances" ADD CONSTRAINT "training_attendances_verified_by_id_fkey" FOREIGN KEY ("verified_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
