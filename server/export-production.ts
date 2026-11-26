import pg from "pg";

const { Pool } = pg;

const SUPABASE_URL = process.env.SUPABASE_DATABASE_URL;

if (!SUPABASE_URL) {
  console.error("SUPABASE_DATABASE_URL must be set");
  process.exit(1);
}

const supabasePool = new Pool({ connectionString: SUPABASE_URL });

async function run() {
  const result = await supabasePool.query("SELECT COUNT(*) FROM users");
  console.log(`Current users in Supabase: ${result.rows[0].count}`);
  await supabasePool.end();
}

run().catch(console.error);
