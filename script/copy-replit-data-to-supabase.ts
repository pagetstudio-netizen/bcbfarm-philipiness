import { createHash } from "node:crypto";
import pg from "pg";

const { Pool } = pg;
pg.types.setTypeParser(1114, (value) => value);
pg.types.setTypeParser(1184, (value) => value);

const sourceUrl = process.env.DATABASE_URL;
const destinationUrl = process.env.SUPABASE_DATABASE_URL;

if (process.env.CONFIRM_SUPABASE_DATA_COPY !== "YES") {
  throw new Error("Blocked: set CONFIRM_SUPABASE_DATA_COPY=YES to copy Replit data to Supabase.");
}
if (!sourceUrl || !destinationUrl) {
  throw new Error("Both DATABASE_URL and SUPABASE_DATABASE_URL must be configured.");
}

const sourceAddress = new URL(sourceUrl);
const destinationAddress = new URL(destinationUrl);
if (
  sourceAddress.host === destinationAddress.host &&
  sourceAddress.pathname === destinationAddress.pathname
) {
  throw new Error("Source and destination must be different databases.");
}

const sourcePool = new Pool({
  connectionString: sourceUrl,
  ssl: { rejectUnauthorized: false },
});
const destinationPool = new Pool({
  connectionString: destinationUrl,
  ssl: { rejectUnauthorized: false },
});

type ColumnInfo = {
  column_name: string;
  udt_name: string;
  is_nullable: "YES" | "NO";
  column_default: string | null;
};
type TableRow = { table_name: string };

function quoteIdentifier(value: string) {
  return `"${value.replaceAll('"', '""')}"`;
}

function normalizeValue(value: unknown): unknown {
  if (Buffer.isBuffer(value)) return { binary: value.toString("base64") };
  if (Array.isArray(value)) return value.map(normalizeValue);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value as Record<string, unknown>)
        .sort()
        .map((key) => [key, normalizeValue((value as Record<string, unknown>)[key])]),
    );
  }
  return value;
}

function digestRows(rows: Record<string, unknown>[], columns: ColumnInfo[]) {
  const hash = createHash("sha256");
  for (const row of rows) {
    hash.update(JSON.stringify(columns.map(({ column_name }) => normalizeValue(row[column_name]))));
    hash.update("\n");
  }
  return hash.digest("hex");
}

async function getColumns(client: pg.PoolClient, table: string): Promise<ColumnInfo[]> {
  const result = await client.query<ColumnInfo>(
    `SELECT column_name, udt_name, is_nullable, column_default
     FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = $1
     ORDER BY ordinal_position`,
    [table],
  );
  return result.rows;
}

async function getPrimaryKeyColumns(client: pg.PoolClient, table: string): Promise<string[]> {
  const result = await client.query<{ column_name: string }>(
    `SELECT kcu.column_name
     FROM information_schema.table_constraints tc
     JOIN information_schema.key_column_usage kcu
       ON kcu.constraint_name = tc.constraint_name
      AND kcu.constraint_schema = tc.constraint_schema
      AND kcu.table_name = tc.table_name
     WHERE tc.table_schema = 'public'
       AND tc.table_name = $1
       AND tc.constraint_type = 'PRIMARY KEY'
     ORDER BY kcu.ordinal_position`,
    [table],
  );
  return result.rows.map(({ column_name }) => column_name);
}

async function getCopyOrder(client: pg.PoolClient, tables: string[]) {
  const tableSet = new Set(tables);
  const dependencies = new Map(tables.map((table) => [table, new Set<string>()]));
  const foreignKeys = await client.query<{ child: string; parent: string }>(
    `SELECT child.relname AS child, parent.relname AS parent
     FROM pg_constraint fk
     JOIN pg_class child ON child.oid = fk.conrelid
     JOIN pg_namespace child_ns ON child_ns.oid = child.relnamespace
     JOIN pg_class parent ON parent.oid = fk.confrelid
     JOIN pg_namespace parent_ns ON parent_ns.oid = parent.relnamespace
     WHERE fk.contype = 'f'
       AND child_ns.nspname = 'public'
       AND parent_ns.nspname = 'public'`,
  );
  for (const { child, parent } of foreignKeys.rows) {
    if (child !== parent && tableSet.has(child) && tableSet.has(parent)) {
      dependencies.get(child)!.add(parent);
    }
  }

  const remaining = new Set(tables);
  const ordered: string[] = [];
  while (remaining.size > 0) {
    const ready = [...remaining].filter((table) =>
      [...dependencies.get(table)!].every((dependency) => !remaining.has(dependency)),
    );
    if (ready.length === 0) {
      throw new Error("Circular foreign-key dependency found; no data was copied.");
    }
    for (const table of ready.sort()) {
      ordered.push(table);
      remaining.delete(table);
    }
  }
  return ordered;
}

async function getTableNames(client: pg.PoolClient): Promise<string[]> {
  const result = await client.query<TableRow>(
    `SELECT table_name
     FROM information_schema.tables
     WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
     ORDER BY table_name`,
  );
  return result.rows.map(({ table_name }) => table_name);
}

async function getSessionRows(client: pg.PoolClient) {
  const result = await client.query<{ sid: string; session_json: string; expire: string }>(
    `SELECT sid, sess::jsonb::text AS session_json,
            to_char(expire, 'YYYY-MM-DD HH24:MI:SS.US') AS expire
     FROM public.session
     ORDER BY sid`,
  );
  return result.rows;
}

async function main() {
  const source = await sourcePool.connect();
  let sourceTransactionStarted = false;

  try {
    await source.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    sourceTransactionStarted = true;

    const [sourceIdentity, destinationIdentity] = await Promise.all([
      source.query<{ database_name: string; server_address: string | null }>(
        "SELECT current_database() AS database_name, inet_server_addr()::text AS server_address",
      ),
      destinationPool.query<{ database_name: string; server_address: string | null }>(
        "SELECT current_database() AS database_name, inet_server_addr()::text AS server_address",
      ),
    ]);
    if (
      sourceIdentity.rows[0].database_name === destinationIdentity.rows[0].database_name &&
      sourceIdentity.rows[0].server_address === destinationIdentity.rows[0].server_address
    ) {
      throw new Error("Source and destination resolve to the same PostgreSQL database.");
    }

    const sourceTables = await getTableNames(source);
    const destinationCheck = await destinationPool.connect();
    let destinationTransactionStarted = false;
    try {
      await destinationCheck.query("BEGIN");
      destinationTransactionStarted = true;
      const destinationTables = await getTableNames(destinationCheck);
      const missingDestinationTables = sourceTables.filter((table) => !destinationTables.includes(table));
      if (missingDestinationTables.length > 0) {
        throw new Error(`Supabase is missing project tables: ${missingDestinationTables.join(", ")}`);
      }
      const unexpectedTables = destinationTables.filter((table) => !sourceTables.includes(table));
      if (unexpectedTables.length > 0) {
        throw new Error(`Unexpected Supabase public tables found: ${unexpectedTables.join(", ")}`);
      }

      const sourceCounts: Record<string, number> = {};
      let destinationRowCount = 0;
      for (const table of sourceTables) {
        const columns = await getColumns(source, table);
        const primaryKey = await getPrimaryKeyColumns(source, table);
        if (columns.length === 0 || primaryKey.length === 0) {
          throw new Error(`Source table ${table} has no columns or primary key.`);
        }
        const count = await source.query<{ count: string }>(
          `SELECT count(*)::text AS count FROM public.${quoteIdentifier(table)}`,
        );
        sourceCounts[table] = Number(count.rows[0].count);

        const targetCount = await destinationCheck.query<{ count: string }>(
          `SELECT count(*)::text AS count FROM public.${quoteIdentifier(table)}`,
        );
        destinationRowCount += Number(targetCount.rows[0].count);
      }

      const copyOrder = await getCopyOrder(source, sourceTables);
      console.log(
        `Preflight passed: ${sourceTables.length} tables, ` +
        `${Object.values(sourceCounts).reduce((a, b) => a + b, 0)} source rows; ` +
        `${destinationRowCount} existing Supabase rows will be replaced transactionally.`,
      );
      console.log(`Copy order: ${copyOrder.join(" → ")}`);
      await destinationCheck.query("ROLLBACK");
      destinationTransactionStarted = false;
    } catch (error) {
      if (destinationTransactionStarted) {
        await destinationCheck.query("ROLLBACK").catch(() => undefined);
      }
      throw error;
    } finally {
      destinationCheck.release();
    }

    const destination = await destinationPool.connect();
    try {
      await destination.query("BEGIN");
      try {
        const copyOrder = await getCopyOrder(source, sourceTables);
        for (const table of [...copyOrder].reverse()) {
          await destination.query(`DELETE FROM public.${quoteIdentifier(table)}`);
        }

        for (const table of copyOrder) {
          const sourceColumns = await getColumns(source, table);
          const destinationColumns = await getColumns(destination, table);
          const destinationByName = new Map(
            destinationColumns.map((column) => [column.column_name, column]),
          );
          const missingColumns = sourceColumns.filter(
            (column) => !destinationByName.has(column.column_name),
          );
          const mismatchedColumns = sourceColumns.filter((column) => {
            const destinationColumn = destinationByName.get(column.column_name);
            return destinationColumn && destinationColumn.udt_name !== column.udt_name;
          });
          const unsafeAdditionalColumns = destinationColumns.filter((column) =>
            !sourceColumns.some((sourceColumn) => sourceColumn.column_name === column.column_name) &&
            column.is_nullable === "NO" &&
            !column.column_default,
          );
          if (missingColumns.length || mismatchedColumns.length || unsafeAdditionalColumns.length) {
            throw new Error(`Incompatible schema in ${table}; copy transaction rolled back.`);
          }

          const columnSql = sourceColumns.map(({ column_name }) => quoteIdentifier(column_name)).join(", ");
          const primaryKeySql = (await getPrimaryKeyColumns(source, table)).map(quoteIdentifier).join(", ");
          const sourceRows = await source.query<Record<string, unknown>>(
            `SELECT ${columnSql} FROM public.${quoteIdentifier(table)} ORDER BY ${primaryKeySql}`,
          );
          if (sourceRows.rows.length > 0) {
            const placeholders = sourceColumns.map((_, index) => `$${index + 1}`).join(", ");
            const insertSql =
              `INSERT INTO public.${quoteIdentifier(table)} (${columnSql}) VALUES (${placeholders})`;
            for (const row of sourceRows.rows) {
              await destination.query(insertSql, sourceColumns.map(({ column_name }) => row[column_name]));
            }
          }

          const destinationRows = await destination.query<Record<string, unknown>>(
            `SELECT ${columnSql} FROM public.${quoteIdentifier(table)} ORDER BY ${primaryKeySql}`,
          );
          if (sourceRows.rows.length !== destinationRows.rows.length) {
            throw new Error(`Row count mismatch in ${table}; copy transaction rolled back.`);
          }
          if (
            table !== "session" &&
            digestRows(sourceRows.rows, sourceColumns) !== digestRows(destinationRows.rows, sourceColumns)
          ) {
            throw new Error(`Data integrity check failed in ${table}; copy transaction rolled back.`);
          }

          if (sourceColumns.some(({ column_name }) => column_name === "id")) {
            const sequence = await destination.query<{ sequence_name: string | null }>(
              "SELECT pg_get_serial_sequence($1, 'id') AS sequence_name",
              [`public.${table}`],
            );
            if (sequence.rows[0]?.sequence_name) {
              const maxId = await destination.query<{ max_id: string | null }>(
                `SELECT max(id)::text AS max_id FROM public.${quoteIdentifier(table)}`,
              );
              await destination.query(
                "SELECT setval($1::regclass, $2, $3)",
                [sequence.rows[0].sequence_name, maxId.rows[0].max_id ?? "1", Boolean(maxId.rows[0].max_id)],
              );
            }
          }
          console.log(`${table}: ${sourceRows.rows.length} rows copied`);
        }

        const sourceSessions = await getSessionRows(source);
        const destinationSessions = await getSessionRows(destination);
        const destinationSessionsById = new Map(
          destinationSessions.map((session) => [session.sid, session]),
        );
        const sessionsMatch =
          sourceSessions.length === destinationSessions.length &&
          sourceSessions.every((sourceSession) => {
            const destinationSession = destinationSessionsById.get(sourceSession.sid);
            return destinationSession &&
              sourceSession.session_json === destinationSession.session_json &&
              sourceSession.expire === destinationSession.expire;
          });
        if (!sessionsMatch) {
          throw new Error("Session data integrity check failed; copy transaction rolled back.");
        }
        await destination.query("COMMIT");
      } catch (error) {
        await destination.query("ROLLBACK").catch(() => undefined);
        throw error;
      }
    } finally {
      destination.release();
    }

    console.log("All Replit rows were copied and verified in Supabase.");
  } finally {
    if (sourceTransactionStarted) await source.query("ROLLBACK").catch(() => undefined);
    source.release();
    await Promise.all([sourcePool.end(), destinationPool.end()]);
  }
}

main().catch((error: any) => {
  console.error("Replit-to-Supabase copy stopped:", error?.message || "Unknown error");
  process.exitCode = 1;
});
