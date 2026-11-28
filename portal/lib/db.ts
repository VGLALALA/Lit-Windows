import path from "node:path";
// @ts-ignore - plain ESM module shared with scripts/
import { ensureSeeded } from "./seed.mjs";

type Db = { query: (sql: string, params?: unknown[]) => Promise<any[]> };

const g = globalThis as unknown as { __fergieDb?: Promise<Db> };

async function connect(): Promise<Db> {
  let db: Db;
  if (process.env.DATABASE_URL) {
    const { neon } = await import("@neondatabase/serverless");
    const sql = neon(process.env.DATABASE_URL);
    db = { query: (s, p = []) => sql.query(s, p as any[]) as Promise<any[]> };
  } else {
    const { PGlite } = await import("@electric-sql/pglite");
    const pg = new PGlite(process.env.PGLITE_DIR || path.join(process.cwd(), ".pglite"));
    await pg.waitReady;
    db = { query: async (s, p = []) => (await pg.query(s, p as any[])).rows as any[] };
  }
  await ensureSeeded(db);
  return db;
}

function getDb() {
  if (!g.__fergieDb) g.__fergieDb = connect().catch((e) => { g.__fergieDb = undefined; throw e; });
  return g.__fergieDb;
}

export async function q<T = any>(sql: string, params: unknown[] = []): Promise<T[]> {
  return (await getDb()).query(sql, params) as Promise<T[]>;
}

export async function one<T = any>(sql: string, params: unknown[] = []): Promise<T | null> {
  return ((await q<T>(sql, params))[0] ?? null) as T | null;
}

export async function meta<T = any>(key: string): Promise<T | null> {
  const row = await one<{ value: string }>(`select value from meta where key = $1`, [key]);
  return row ? (JSON.parse(row.value) as T) : null;
}
