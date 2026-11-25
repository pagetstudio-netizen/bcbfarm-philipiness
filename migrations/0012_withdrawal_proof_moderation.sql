ALTER TABLE "withdrawal_proofs"
  ADD COLUMN IF NOT EXISTS "status" text NOT NULL DEFAULT 'approved',
  ADD COLUMN IF NOT EXISTS "reward_amount" integer,
  ADD COLUMN IF NOT EXISTS "reviewed_at" timestamp,
  ADD COLUMN IF NOT EXISTS "reviewed_by" integer,
  ADD COLUMN IF NOT EXISTS "rejection_reason" text;

ALTER TABLE "withdrawal_proofs"
  ALTER COLUMN "status" SET DEFAULT 'pending';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'withdrawal_proofs_reviewed_by_users_id_fk'
  ) THEN
    ALTER TABLE "withdrawal_proofs"
      ADD CONSTRAINT "withdrawal_proofs_reviewed_by_users_id_fk"
      FOREIGN KEY ("reviewed_by") REFERENCES "users"("id") ON DELETE SET NULL;
  END IF;
END $$;
