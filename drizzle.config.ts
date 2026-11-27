import { defineConfig } from "drizzle-kit";
import { resolve } from "node:path";

const databaseUrl = process.env.SUPABASE_DATABASE_URL || process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("SUPABASE_DATABASE_URL or DATABASE_URL is not configured.");
}

const drizzleDatabaseUrl = process.env.SUPABASE_DATABASE_URL
  ? (() => {
      const url = new URL(databaseUrl);
      url.searchParams.set("sslmode", "verify-full");
      url.searchParams.set(
        "sslrootcert",
        resolve(process.cwd(), "server/certs/supabase-root-ca.crt"),
      );
      return url.toString();
    })()
  : databaseUrl;

export default defineConfig({
  out: "./migrations",
  schema: "./shared/schema.ts",
  dialect: "postgresql",
  dbCredentials: {
    url: drizzleDatabaseUrl,
  },
});
