-- Add reschedule metadata and hybrid gate mode to sesi_kuliahs
ALTER TABLE "sesi_kuliahs"
  ADD COLUMN "original_unlock_at" TIMESTAMP(3),
  ADD COLUMN "rescheduled_at" TIMESTAMP(3),
  ADD COLUMN "reschedule_reason" TEXT,
  ADD COLUMN "is_rescheduled" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "attendance_gate_mode" VARCHAR(30) NOT NULL DEFAULT 'scheduled_auto';

-- Add manual override audit fields to presensis
ALTER TABLE "presensis"
  ADD COLUMN "override_reason" VARCHAR(255),
  ADD COLUMN "overridden_by_id" UUID;

-- Add configurable late-to-alpha ratio to academic_policies (default 0 = disabled)
ALTER TABLE "academic_policies"
  ADD COLUMN "late_to_alpha_ratio" INTEGER NOT NULL DEFAULT 0;
