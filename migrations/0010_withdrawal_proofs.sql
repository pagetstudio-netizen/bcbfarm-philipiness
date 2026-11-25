CREATE TABLE IF NOT EXISTS "withdrawal_proofs" (
  "id" serial PRIMARY KEY NOT NULL,
  "withdrawal_id" integer NOT NULL,
  "user_id" integer NOT NULL,
  "comment" text NOT NULL,
  "screenshot" text NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  CONSTRAINT "withdrawal_proofs_withdrawal_id_unique" UNIQUE ("withdrawal_id"),
  CONSTRAINT "withdrawal_proofs_withdrawal_id_withdrawals_id_fk"
    FOREIGN KEY ("withdrawal_id") REFERENCES "withdrawals"("id") ON DELETE CASCADE,
  CONSTRAINT "withdrawal_proofs_user_id_users_id_fk"
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
);
