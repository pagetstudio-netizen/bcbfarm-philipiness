import { defineConfig } from "drizzle-kit";
import { resolve } from "node:path";

const databaseUrl = process.env.SUPABASE_DATABASE_URL;

if (!databaseUrl) {
  throw new Error("SUPABASE_DATABASE_URL is not configured.");
}

const url = new URL(databaseUrl);
url.searchParams.set("sslmode", "verify-full");
url.searchParams.set(
  "sslrootcert",
  resolve(process.cwd(), "server/certs/supabase-root-ca.crt"),
);
const drizzleDatabaseUrl = url.toString();

export default defineConfig({
  out: "./migrations",
  schema: "./shared/schema.ts",
  dialect: "postgresql",
  dbCredentials: {
    url: drizzleDatabaseUrl,
  },
});
