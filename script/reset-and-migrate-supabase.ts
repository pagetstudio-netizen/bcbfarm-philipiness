import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import pg from "pg";

const { Pool } = pg;
pg.types.setTypeParser(1114, (value) => value);
pg.types.setTypeParser(1184, (value) => value);

const sourceUrl = process.env.DATABASE_URL;
const destinationUrl = process.env.SUPABASE_DATABASE_URL;

const dryRun = process.env.SUPABASE_RESET_DRY_RUN === "YES";
if (!dryRun && process.env.CONFIRM_SUPABASE_RESET !== "YES") {
  throw new Error("Blocked: set CONFIRM_SUPABASE_RESET=YES to reset the Supabase application schema.");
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

type TableRow = { table_name: string };
type ColumnInfo = { column_name: string; udt_name: string };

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
    `SELECT column_name, udt_name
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
      throw new Error("The source schema contains a circular foreign-key dependency; no data was cleared.");
    }
    for (const table of ready.sort()) {
      ordered.push(table);
      remaining.delete(table);
    }
  }
  return ordered;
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

    const sourceTablesResult = await source.query<TableRow>(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
       ORDER BY table_name`,
    );
    const sourceTables = sourceTablesResult.rows.map(({ table_name }) => table_name);
    const requiredTables = [
      "countries",
      "users",
      "products",
      "user_products",
      "transactions",
      "platform_settings",
      "security_rate_limits",
      "withdrawal_proofs",
      "session",
    ];
    const missingSourceTables = requiredTables.filter((table) => !sourceTables.includes(table));
    if (missingSourceTables.length > 0) {
      throw new Error(`Replit source is missing required current tables: ${missingSourceTables.join(", ")}`);
    }

    for (const table of sourceTables) {
      const columns = await getColumns(source, table);
      if (columns.length === 0 || await getPrimaryKeyColumns(source, table).then((keys) => keys.length === 0)) {
        throw new Error(`Source table ${table} has no columns or primary key; no data was cleared.`);
      }
    }
    const copyOrder = await getCopyOrder(source, sourceTables);
    const sourceCounts: Record<string, number> = {};
    for (const table of sourceTables) {
      const result = await source.query<{ count: string }>(
        `SELECT count(*)::text AS count FROM public.${quoteIdentifier(table)}`,
      );
      sourceCounts[table] = Number(result.rows[0].count);
    }

    if (dryRun) {
      const destinationTables = await destinationPool.query<TableRow>(
        `SELECT table_name
         FROM information_schema.tables
         WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
         ORDER BY table_name`,
      );
      console.log("Preflight passed. No database changes were made.");
      console.log(`Source: ${sourceTables.length} tables; ${Object.values(sourceCounts).reduce((sum, count) => sum + count, 0)} rows.`);
      console.log(`Destination: ${destinationTables.rows.length} public tables currently present.`);
      console.log(`Copy order: ${copyOrder.join(" → ")}`);
      return;
    }

    console.log(`Source database verified; ${sourceTables.length} application tables will be copied.`);
    console.log(`Supabase destination verified; existing public application tables will be replaced.`);

    const destination = await destinationPool.connect();
    try {
      await destination.query("BEGIN");
      const relations = await destination.query<{ name: string; kind: string; extension_owned: boolean }>(
        `SELECT c.relname AS name,
                c.relkind AS kind,
                EXISTS (
                  SELECT 1
                  FROM pg_depend d
                  WHERE d.classid = 'pg_class'::regclass
                    AND d.objid = c.oid
                    AND d.deptype = 'e'
                ) AS extension_owned
         FROM pg_class c
         JOIN pg_namespace n ON n.oid = c.relnamespace
         WHERE n.nspname = 'public'
           AND c.relkind IN ('r', 'p', 'v', 'm', 'S')
         ORDER BY c.relkind, c.relname`,
      );
      const dropOrder = [
        { kinds: ["m"], keyword: "MATERIALIZED VIEW" },
        { kinds: ["v"], keyword: "VIEW" },
        { kinds: ["r", "p"], keyword: "TABLE" },
        { kinds: ["S"], keyword: "SEQUENCE" },
      ];
      for (const group of dropOrder) {
        for (const relation of relations.rows) {
          if (relation.extension_owned || !group.kinds.includes(relation.kind)) continue;
          await destination.query(
            `DROP ${group.keyword} IF EXISTS public.${quoteIdentifier(relation.name)} CASCADE`,
          );
        }
      }
      await destination.query("COMMIT");
    } catch (error) {
      await destination.query("ROLLBACK").catch(() => undefined);
      throw error;
    } finally {
      destination.release();
    }

    console.log("Cleared old public application tables; Supabase system schemas and extensions were left intact.");
    console.log("Creating the current project schema in Supabase...");
    execFileSync("npm", ["run", "db:push"], { stdio: "inherit", env: process.env });

    const target = await destinationPool.connect();
    try {
      await target.query(`
        CREATE TABLE IF NOT EXISTS public."session" (
          "sid" varchar NOT NULL,
          "sess" json NOT NULL,
          "expire" timestamp(6) NOT NULL,
          CONSTRAINT "session_pkey" PRIMARY KEY ("sid")
        )
      `);
      await target.query(
        `CREATE INDEX IF NOT EXISTS "IDX_session_expire" ON public."session" ("expire")`,
      );

      const destinationTablesResult = await target.query<TableRow>(
        `SELECT table_name
         FROM information_schema.tables
         WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
         ORDER BY table_name`,
      );
      const destinationTables = new Set(destinationTablesResult.rows.map(({ table_name }) => table_name));
      const missingDestinationTables = sourceTables.filter((table) => !destinationTables.has(table));
      if (missingDestinationTables.length > 0) {
        throw new Error(`Fresh Supabase schema is missing source tables: ${missingDestinationTables.join(", ")}`);
      }

      await target.query("BEGIN");
      try {
        for (const table of copyOrder) {
          const sourceColumns = await getColumns(source, table);
          const destinationColumns = await getColumns(target, table);
          const sourceShape = sourceColumns.map(({ column_name, udt_name }) => `${column_name}:${udt_name}`);
          const destinationShape = destinationColumns.map(({ column_name, udt_name }) => `${column_name}:${udt_name}`);
          if (JSON.stringify(sourceShape) !== JSON.stringify(destinationShape)) {
            throw new Error(`Schema differs after reset for table ${table}; data copy rolled back.`);
          }

          const columnSql = sourceColumns.map(({ column_name }) => quoteIdentifier(column_name)).join(", ");
          const primaryKeyColumns = await getPrimaryKeyColumns(source, table);
          const orderBySql = primaryKeyColumns.map(quoteIdentifier).join(", ");
          const rows = await source.query<Record<string, unknown>>(
            `SELECT ${columnSql} FROM public.${quoteIdentifier(table)} ORDER BY ${orderBySql}`,
          );
          if (rows.rows.length > 0) {
            const placeholders = sourceColumns.map((_, index) => `$${index + 1}`).join(", ");
            const insertSql =
              `INSERT INTO public.${quoteIdentifier(table)} (${columnSql}) VALUES (${placeholders})`;
            for (const row of rows.rows) {
              await target.query(insertSql, sourceColumns.map(({ column_name }) => row[column_name]));
            }
          }

          const targetRows = await target.query<Record<string, unknown>>(
            `SELECT ${columnSql} FROM public.${quoteIdentifier(table)} ORDER BY ${orderBySql}`,
          );
          if (
            rows.rows.length !== sourceCounts[table] ||
            targetRows.rows.length !== sourceCounts[table] ||
            digestRows(rows.rows, sourceColumns) !== digestRows(targetRows.rows, destinationColumns)
          ) {
            throw new Error(`Data verification failed for table ${table}; data copy rolled back.`);
          }

          const sequence = await target.query<{ sequence_name: string | null }>(
            "SELECT pg_get_serial_sequence($1, 'id') AS sequence_name",
            [`public.${table}`],
          );
          if (sequence.rows[0]?.sequence_name) {
            const maxId = await target.query<{ max_id: string | null }>(
              `SELECT max(id)::text AS max_id FROM public.${quoteIdentifier(table)}`,
            );
            await target.query(
              "SELECT setval($1::regclass, $2, $3)",
              [sequence.rows[0].sequence_name, maxId.rows[0].max_id ?? "1", Boolean(maxId.rows[0].max_id)],
            );
          }
          console.log(`${table}: ${rows.rows.length} rows copied and verified`);
        }
        await target.query("COMMIT");
      } catch (error) {
        await target.query("ROLLBACK").catch(() => undefined);
        throw error;
      }
    } finally {
      target.release();
    }

    console.log("Supabase now contains the current project schema and verified Replit data.");
  } finally {
    if (sourceTransactionStarted) await source.query("ROLLBACK").catch(() => undefined);
    source.release();
    await Promise.all([sourcePool.end(), destinationPool.end()]);
  }
}

main().catch((error: any) => {
  console.error("Supabase reset/migration stopped:", error?.message || "Unknown error");
  process.exitCode = 1;
});
