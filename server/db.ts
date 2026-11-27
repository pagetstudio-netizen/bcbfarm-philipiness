import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";
import { supabaseTlsOptions } from "./supabase-tls";

const { Pool } = pg;

export const databaseUrl = process.env.SUPABASE_DATABASE_URL || process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("SUPABASE_DATABASE_URL or DATABASE_URL is not configured.");
}

export const pool = new Pool({
  connectionString: databaseUrl,
  ssl: process.env.SUPABASE_DATABASE_URL
    ? supabaseTlsOptions
    : { rejectUnauthorized: true },
});
export const db = drizzle(pool, { schema });
