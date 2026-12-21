-- CreateTable
CREATE TABLE "sub_modul_sesis" (
    "id" UUID NOT NULL,
    "sesi_id" UUID NOT NULL,
    "judul" VARCHAR(160) NOT NULL,
    "deskripsi" TEXT,
    "urutan" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sub_modul_sesis_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "bahan_ajars"
ADD COLUMN "sub_modul_id" UUID,
ADD COLUMN "urutan" INTEGER NOT NULL DEFAULT 0;

-- CreateIndex
CREATE INDEX "sub_modul_sesis_sesi_id_urutan_idx" ON "sub_modul_sesis"("sesi_id", "urutan");

-- CreateIndex
CREATE INDEX "bahan_ajars_sub_modul_id_idx" ON "bahan_ajars"("sub_modul_id");

-- AddForeignKey
ALTER TABLE "sub_modul_sesis" ADD CONSTRAINT "sub_modul_sesis_sesi_id_fkey" FOREIGN KEY ("sesi_id") REFERENCES "sesi_kuliahs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bahan_ajars" ADD CONSTRAINT "bahan_ajars_sub_modul_id_fkey" FOREIGN KEY ("sub_modul_id") REFERENCES "sub_modul_sesis"("id") ON DELETE SET NULL ON UPDATE CASCADE;
