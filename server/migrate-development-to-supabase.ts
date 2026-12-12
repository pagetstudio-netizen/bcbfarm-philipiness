import pg from "pg";
import { supabaseTlsOptions } from "./supabase-tls";

const { Pool } = pg;
const sourceUrl = process.env.DATABASE_URL;
const destinationUrl = process.env.SUPABASE_DATABASE_URL;

if (process.env.CONFIRM_SUPABASE_DATA_MIGRATION !== "YES") {
  throw new Error(
    "Migration blocked: set CONFIRM_SUPABASE_DATA_MIGRATION=YES after reviewing the source and destination.",
  );
}

if (!sourceUrl || !destinationUrl) {
  throw new Error("DATABASE_URL and SUPABASE_DATABASE_URL are required.");
}

if (sourceUrl === destinationUrl) {
  throw new Error("Source and destination must be different databases.");
}

// Tables are ordered so referenced rows are copied before dependent rows.
// Existing Supabase sessions are preserved; source sessions are merged by sid.
const tables = [
  "countries",
  "users",
  "products",
  "withdrawal_wallets",
  "staking_products",
  "payment_channels",
  "payment_numbers",
  "tasks",
  "gift_codes",
  "user_products",
  "deposits",
  "withdrawals",
  "withdrawal_proofs",
  "user_stakings",
  "referral_commissions",
  "user_tasks",
  "transactions",
  "platform_settings",
  "security_rate_limits",
  "admin_audit_log",
  "gift_code_claims",
  "session",
] as const;

type ColumnInfo = { column_name: string; udt_name: string };

const sourcePool = new Pool({ connectionString: sourceUrl });
const destinationPool = new Pool({
  connectionString: destinationUrl,
  ssl: supabaseTlsOptions,
});

function quoteIdentifier(value: string) {
  return `"${value.replaceAll('"', '""')}"`;
}

async function getColumns(pool: pg.Pool | pg.PoolClient, table: string): Promise<ColumnInfo[]> {
  const result = await pool.query<ColumnInfo>(
    `SELECT column_name, udt_name
     FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = $1
     ORDER BY ordinal_position`,
    [table],
  );
  return result.rows;
}

async function main() {
  const sourceClient = await sourcePool.connect();
  const destinationClient = await destinationPool.connect();
  let activeTable = "preflight";
  let sourceTransactionStarted = false;
  let transactionStarted = false;

  try {
    // Keep one consistent, read-only snapshot while the application may still
    // be writing to the source database.
    await sourceClient.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    sourceTransactionStarted = true;

    await destinationClient.query("BEGIN");
    transactionStarted = true;
    await destinationClient.query(`
      CREATE TABLE IF NOT EXISTS public."session" (
        "sid" varchar NOT NULL PRIMARY KEY,
        "sess" json NOT NULL,
        "expire" timestamp(6) NOT NULL
      );
      CREATE INDEX IF NOT EXISTS "IDX_session_expire" ON public."session" ("expire");
    `);

    // Refuse to merge into or overwrite destination application data.
    // The session table is the exception: Supabase may already have valid sessions.
    for (const table of tables) {
      activeTable = table;
      const sourceColumns = await getColumns(sourceClient, table);
      const destinationColumns = await getColumns(destinationClient, table);
      if (sourceColumns.length === 0 || destinationColumns.length === 0) {
        throw new Error(`Required table is missing: ${table}`);
      }
      const sourceShape = sourceColumns
        .map(({ column_name, udt_name }) => `${column_name}:${udt_name}`)
        .sort();
      const destinationShape = destinationColumns
        .map(({ column_name, udt_name }) => `${column_name}:${udt_name}`)
        .sort();
      if (JSON.stringify(sourceShape) !== JSON.stringify(destinationShape)) {
        throw new Error(`Schema differs for table: ${table}`);
      }

      const targetCount = await destinationClient.query(
        `SELECT COUNT(*)::bigint AS count FROM public.${quoteIdentifier(table)}`,
      );
      if (table !== "session" && Number(targetCount.rows[0].count) !== 0) {
        throw new Error(`Destination table is not empty: ${table}`);
      }
    }

    const expectedCounts: Record<string, number> = {};
    for (const table of tables) {
      activeTable = table;
      const columns = await getColumns(sourceClient, table);
      const columnNames = columns.map(column => column.column_name);
      const quotedColumns = columnNames.map(quoteIdentifier).join(", ");
      const orderColumn = table === "session"
        ? "sid"
        : table === "security_rate_limits"
          ? "key_hash"
          : "id";
      const sourceRows = await sourceClient.query(
        `SELECT ${quotedColumns} FROM public.${quoteIdentifier(table)} ORDER BY ${quoteIdentifier(orderColumn)}`,
      );
      expectedCounts[table] = sourceRows.rows.length;

      if (sourceRows.rows.length > 0) {
        const placeholders = columnNames.map((_, index) => `$${index + 1}`).join(", ");
        const conflictTarget = table === "session" ? ` ON CONFLICT ("sid") DO NOTHING` : "";
        const insertQuery = `INSERT INTO public.${quoteIdentifier(table)} (${quotedColumns}) VALUES (${placeholders})${conflictTarget}`;
        for (const row of sourceRows.rows) {
          await destinationClient.query(insertQuery, columnNames.map(column => row[column]));
        }
      }

      console.log(`${table}: copied ${sourceRows.rows.length} rows`);
    }

    // Confirm every copied table before committing the destination transaction.
    for (const table of tables) {
      activeTable = table;
      const result = await destinationClient.query(
        `SELECT COUNT(*)::bigint AS count FROM public.${quoteIdentifier(table)}`,
      );
      const actualCount = Number(result.rows[0].count);
      const rowCountMismatch = table === "session"
        ? actualCount < expectedCounts[table]
        : actualCount !== expectedCounts[table];
      if (rowCountMismatch) {
        throw new Error(`Row count mismatch for table: ${table}`);
      }

      if (table !== "session" && table !== "security_rate_limits") {
        const sequenceResult = await destinationClient.query(
          "SELECT pg_get_serial_sequence($1, 'id') AS sequence_name",
          [`public.${table}`],
        );
        const sequenceName = sequenceResult.rows[0]?.sequence_name;
        if (sequenceName && actualCount > 0) {
          const maxId = await destinationClient.query(
            `SELECT MAX(${quoteIdentifier("id")}) AS max_id FROM public.${quoteIdentifier(table)}`,
          );
          await destinationClient.query(
            "SELECT setval($1::regclass, $2, true)",
            [sequenceName, Number(maxId.rows[0].max_id)],
          );
        }
      }
    }

    await destinationClient.query("COMMIT");
    transactionStarted = false;
    console.log("Migration completed and verified. No destination rows were overwritten.");
  } catch (error: any) {
    if (transactionStarted) {
      await destinationClient.query("ROLLBACK").catch(() => undefined);
    }
    console.error(`Migration stopped at ${activeTable}.`, error?.code || error?.name || "Unknown error");
    process.exitCode = 1;
  } finally {
    if (sourceTransactionStarted) {
      await sourceClient.query("ROLLBACK").catch(() => undefined);
    }
    sourceClient.release();
    destinationClient.release();
    await Promise.all([sourcePool.end(), destinationPool.end()]);
  }
}

main().catch((error: any) => {
  console.error("Migration failed to initialize.", error?.code || error?.name || "Unknown error");
  process.exitCode = 1;
});
