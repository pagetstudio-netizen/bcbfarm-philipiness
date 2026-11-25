ALTER TABLE "deposits"
  ADD COLUMN IF NOT EXISTS "resubmitted_from_deposit_id" integer;

CREATE UNIQUE INDEX IF NOT EXISTS "deposits_resubmitted_from_deposit_unique"
  ON "deposits" ("resubmitted_from_deposit_id");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'deposits_resubmitted_from_deposit_id_fk'
      AND conrelid = 'deposits'::regclass
  ) THEN
    ALTER TABLE "deposits"
      ADD CONSTRAINT "deposits_resubmitted_from_deposit_id_fk"
      FOREIGN KEY ("resubmitted_from_deposit_id")
      REFERENCES "deposits" ("id")
      ON DELETE CASCADE;
  END IF;
END
$$;
