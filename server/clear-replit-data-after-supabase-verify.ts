import { createHash } from "node:crypto";
import pg from "pg";
import { supabaseTlsOptions } from "./supabase-tls";

const { Pool } = pg;
const sourceUrl = process.env.DATABASE_URL;
const destinationUrl = process.env.SUPABASE_DATABASE_URL;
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
  "user_stakings",
  "referral_commissions",
  "user_tasks",
  "transactions",
  "platform_settings",
  "admin_audit_log",
  "gift_code_claims",
  "session",
] as const;

if (!sourceUrl || !destinationUrl) {
  throw new Error("Both Replit DATABASE_URL and SUPABASE_DATABASE_URL are required.");
}

if (process.env.CONFIRM_REPLIT_SOURCE_CLEAR !== "YES") {
  throw new Error("Blocked: set CONFIRM_REPLIT_SOURCE_CLEAR=YES to clear the verified Replit source.");
}

const sourceAddress = new URL(sourceUrl);
const destinationAddress = new URL(destinationUrl);
if (sourceAddress.host === destinationAddress.host && sourceAddress.pathname === destinationAddress.pathname) {
  throw new Error("Source and destination must be different databases.");
}

const sourcePool = new Pool({ connectionString: sourceUrl });
const destinationPool = new Pool({
  connectionString: destinationUrl,
  ssl: supabaseTlsOptions,
});

type ColumnInfo = { column_name: string; udt_name: string };

function quoteIdentifier(value: string) {
  if (!/^[a-z_][a-z0-9_]*$/.test(value)) throw new Error("Unexpected database identifier.");
  return `"${value}"`;
}

function normalizeValue(value: unknown): unknown {
  if (value instanceof Date) return { type: "date", value: value.toISOString() };
  if (Buffer.isBuffer(value)) return { type: "buffer", value: value.toString("base64") };
  if (Array.isArray(value)) return value.map(normalizeValue);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value).sort().map((key) => [key, normalizeValue((value as Record<string, unknown>)[key])]),
    );
  }
  return value;
}

function rowsDigest(rows: Record<string, unknown>[], columns: ColumnInfo[]) {
  const hash = createHash("sha256");
  for (const row of rows) {
    const values = columns.map(({ column_name }) => normalizeValue(row[column_name]));
    hash.update(JSON.stringify(values));
    hash.update("\n");
  }
  return hash.digest("hex");
}

async function getColumns(client: pg.PoolClient, table: string): Promise<ColumnInfo[]> {
  const result = await client.query<ColumnInfo>(
    `SELECT column_name, udt_name
     FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = $1
     ORDER BY ordinal_position`,
    [table],
  );
  return result.rows;
}

async function getRows(
  client: pg.PoolClient,
  table: string,
  columns: ColumnInfo[],
): Promise<Record<string, unknown>[]> {
  const columnNames = columns.map(({ column_name }) => quoteIdentifier(column_name)).join(", ");
  const orderColumn = table === "session" ? "sid" : "id";
  const result = await client.query(
    `SELECT ${columnNames} FROM public.${quoteIdentifier(table)} ORDER BY ${quoteIdentifier(orderColumn)}`,
  );
  return result.rows;
}

async function getPublicTables(client: pg.PoolClient) {
  const result = await client.query<{ table_name: string }>(
    `SELECT table_name
     FROM information_schema.tables
     WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
     ORDER BY table_name`,
  );
  return result.rows.map(({ table_name }) => table_name);
}

async function main() {
  const sourceClient = await sourcePool.connect();
  const destinationClient = await destinationPool.connect();
  let sourceTransactionStarted = false;
  let destinationTransactionStarted = false;

  try {
    await sourceClient.query("BEGIN ISOLATION LEVEL REPEATABLE READ");
    sourceTransactionStarted = true;
    await sourceClient.query(
      `LOCK TABLE ${tables.map((table) => `public.${quoteIdentifier(table)}`).join(", ")} IN SHARE ROW EXCLUSIVE MODE`,
    );

    await destinationClient.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    destinationTransactionStarted = true;

    const sourceTables = await getPublicTables(sourceClient);
    const sortedExpectedTables = [...tables].sort();
    if (JSON.stringify(sourceTables) !== JSON.stringify(sortedExpectedTables)) {
      throw new Error("The Replit source has unexpected public tables; refusing to clear it.");
    }

    const destinationTables = await getPublicTables(destinationClient);
    const unexpectedDestinationTables = destinationTables.filter((table) => !tables.includes(table as typeof tables[number]));
    if (unexpectedDestinationTables.length > 0) {
      throw new Error("Supabase contains additional public tables; refusing to continue.");
    }

    let totalSourceRows = 0;
    for (const table of tables) {
      const sourceColumns = await getColumns(sourceClient, table);
      const destinationColumns = await getColumns(destinationClient, table);
      if (sourceColumns.length === 0 || destinationColumns.length === 0) {
        throw new Error(`Required table is missing: ${table}`);
      }

      const orderedSourceColumns = [...sourceColumns].sort((left, right) =>
        left.column_name.localeCompare(right.column_name),
      );
      const orderedDestinationColumns = [...destinationColumns].sort((left, right) =>
        left.column_name.localeCompare(right.column_name),
      );
      const sourceShape = orderedSourceColumns.map(({ column_name, udt_name }) => `${column_name}:${udt_name}`);
      const destinationShape = orderedDestinationColumns.map(({ column_name, udt_name }) => `${column_name}:${udt_name}`);
      if (JSON.stringify(sourceShape) !== JSON.stringify(destinationShape)) {
        throw new Error(`Schema differs for table: ${table}`);
      }

      const sourceRows = await getRows(sourceClient, table, orderedSourceColumns);
      const destinationRows = await getRows(destinationClient, table, orderedSourceColumns);
      totalSourceRows += sourceRows.length;

      if (table === "session") {
        const destinationById = new Map(destinationRows.map((row) => [row.sid, row]));
        for (const sourceRow of sourceRows) {
          const destinationRow = destinationById.get(sourceRow.sid);
          if (!destinationRow || rowsDigest([sourceRow], orderedSourceColumns) !== rowsDigest([destinationRow], orderedSourceColumns)) {
            throw new Error("A Replit session is missing or differs in Supabase.");
          }
        }
      } else if (
        sourceRows.length !== destinationRows.length ||
        rowsDigest(sourceRows, orderedSourceColumns) !== rowsDigest(destinationRows, orderedSourceColumns)
      ) {
        throw new Error(`Supabase data verification failed for table: ${table}`);
      }
    }

    await destinationClient.query("COMMIT");
    destinationTransactionStarted = false;

    await sourceClient.query(
      `TRUNCATE TABLE ${tables.map((table) => `public.${quoteIdentifier(table)}`).join(", ")} RESTART IDENTITY`,
    );

    for (const table of tables) {
      const result = await sourceClient.query(
        `SELECT COUNT(*)::bigint AS count FROM public.${quoteIdentifier(table)}`,
      );
      if (Number(result.rows[0].count) !== 0) {
        throw new Error(`Replit source table was not emptied: ${table}`);
      }
    }

    await sourceClient.query("COMMIT");
    sourceTransactionStarted = false;
    console.log(`Verified all ${totalSourceRows} source rows against Supabase; emptied ${tables.length} Replit application tables. Schemas were retained.`);
  } catch (error: any) {
    if (destinationTransactionStarted) {
      await destinationClient.query("ROLLBACK").catch(() => undefined);
    }
    if (sourceTransactionStarted) {
      await sourceClient.query("ROLLBACK").catch(() => undefined);
    }
    console.error("Source cleanup stopped without committing.", error?.code || error?.name || "Unknown error");
    process.exitCode = 1;
  } finally {
    sourceClient.release();
    destinationClient.release();
    await Promise.all([sourcePool.end(), destinationPool.end()]);
  }
}

main().catch((error: any) => {
  console.error("Source cleanup failed to initialize.", error?.code || error?.name || "Unknown error");
  process.exitCode = 1;
});
