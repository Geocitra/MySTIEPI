-- CreateEnum
CREATE TYPE "LibraryAnnotationKind" AS ENUM ('BOOKMARK', 'NOTE');

-- CreateTable
CREATE TABLE "library_annotations" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "book_key" VARCHAR(120) NOT NULL,
    "page_number" INTEGER NOT NULL,
    "kind" "LibraryAnnotationKind" NOT NULL DEFAULT 'BOOKMARK',
    "note_text" TEXT NOT NULL DEFAULT '',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "library_annotations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "library_annotations_user_id_book_key_page_number_idx" ON "library_annotations"("user_id", "book_key", "page_number");

-- AddForeignKey
ALTER TABLE "library_annotations" ADD CONSTRAINT "library_annotations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
