-- Stage H2: Database Integrity Hardening
-- 1. Separate PMB transaction item types from TUITION
ALTER TYPE "TransactionItemType" ADD VALUE IF NOT EXISTS 'PMB_REGISTRATION';
ALTER TYPE "TransactionItemType" ADD VALUE IF NOT EXISTS 'PMB_REREGISTRATION';

-- 2. Foreign key & index on presensis.overridden_by_id -> users.id
CREATE INDEX IF NOT EXISTS "presensis_overridden_by_id_idx" ON "presensis"("overridden_by_id");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'presensis_overridden_by_id_fkey'
  ) THEN
    ALTER TABLE "presensis"
      ADD CONSTRAINT "presensis_overridden_by_id_fkey"
      FOREIGN KEY ("overridden_by_id") REFERENCES "users"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- 3. Partial unique index ensuring at most one default AcademicPolicy
CREATE UNIQUE INDEX IF NOT EXISTS "academic_policies_single_default_idx"
  ON "academic_policies" ("is_default")
  WHERE "is_default" = true;
