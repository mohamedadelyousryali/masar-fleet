import "server-only";
import { sql } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "./schema";

// Two ways to reach Postgres, same Drizzle code on top:
// - DATABASE_URL set (Supabase): the real hosted database, used by the
//   live demo and by anyone who puts the connection string in .env.local.
// - Not set: PGlite, real Postgres compiled to WebAssembly in ./.data, so the
//   project still runs offline with zero setup.
// Both drivers expose the same query API; we type it once as the
// postgres-js flavour so the rest of the code sees a single type.
type Db = PostgresJsDatabase<typeof schema>;

// Supabase's pooler has two modes on the same host:
// - session (5432): one real connection per client, 15 clients in all,
//   shared by every Vercel function instance. Page loads hit that ceiling
//   ("EMAXCONNSESSION max clients reached"), so pages failed or crawled.
// - transaction (6543): built for serverless; hundreds of clients share the
//   real connections, each borrowed only for one query or transaction.
// Queries use transaction mode. Migrations take a session-level advisory
// lock, which only works in session mode (in transaction mode the unlock can
// land on another connection, leave the lock held forever, and every later
// cold start waits on it until Vercel's 300 s timeout), so they use session
// mode, and only when a migration is actually pending.
const SUPABASE_POOLER = "pooler.supabase.com";
const sessionPooler = (url: string) => (url.includes(SUPABASE_POOLER) ? url.replace(":6543", ":5432") : url);
const transactionPooler = (url: string) => (url.includes(SUPABASE_POOLER) ? url.replace(":5432", ":6543") : url);

const POOL_OPTIONS = {
  prepare: false, // transaction mode can't keep prepared statements
  // A few per instance, so a page's parallel queries really run in parallel.
  max: 4,
  fetch_types: false, // skip the type-lookup query on connect
  connect_timeout: 10,
  idle_timeout: 5,
} as const;

// Skips the migration step (and its session-mode connection) on the cold
// starts where the database is already current, which is nearly all of them.
async function migrationsPending(db: Db) {
  const { readFile } = await import("node:fs/promises");
  const journal = JSON.parse(await readFile("./src/db/migrations/meta/_journal.json", "utf8")) as {
    entries: { when: number }[];
  };
  const latest = journal.entries.at(-1)?.when ?? 0;
  try {
    const rows = (await db.execute(sql`select max(created_at)::bigint as at from drizzle.__drizzle_migrations`)) as unknown as {
      at: string | null;
    }[];
    return Number(rows[0]?.at ?? 0) < latest;
  } catch {
    return true; // not tracked yet: migrateHosted() sets it up
  }
}

async function connect(): Promise<Db> {
  // DATABASE_URL (set by hand) or POSTGRES_URL (set automatically by the
  // Supabase ↔ Vercel integration; it's the pooled connection).
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  // `next build` imports every route to collect its config; it never needs
  // the database, and taking a pooler slot there failed the deploy when the
  // pool was full. Migrations run on the first request instead.
  if (url && process.env.NEXT_PHASE === "phase-production-build") return noDb("next build");
  if (url) {
    const { default: postgres } = await import("postgres");
    const { drizzle } = await import("drizzle-orm/postgres-js");
    const db = drizzle(postgres(transactionPooler(url), POOL_OPTIONS), { schema });
    if (await migrationsPending(db)) {
      const { migrateHosted } = await import("./hosted-migrate");
      await migrateHosted(sessionPooler(url));
    }
    return db;
  }
  // Next's dev server also imports page modules in helper processes
  // (jest-worker children that look for generateStaticParams). PGlite is
  // single-process: opening ./.data/pglite from a second process corrupts it.
  // Those helpers never query, so they get a stand-in that fails loudly if one does.
  if (process.argv[1]?.includes("jest-worker")) return noDb("Next's static-params worker");
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  // Vercel preview deploys get no database URL (it's Production only), so
  // each one runs its own throwaway PGlite in /tmp, the only writable folder
  // there, and builds the tables on connect; ensureSeeded() then fills in the
  // demo company. Locally we don't migrate here: `npm run db:reset` does it,
  // and writing on every connect corrupted the folder when two dev processes
  // opened it at once.
  if (process.env.VERCEL) {
    const preview = drizzle(new PGlite(process.env.PGLITE_PATH ?? "/tmp/pglite"), { schema });
    await migrate(preview, { migrationsFolder: "./src/db/migrations" });
    return preview as unknown as Db;
  }
  return drizzle(new PGlite(process.env.PGLITE_PATH ?? "./.data/pglite"), { schema }) as unknown as Db;
}

// A stand-in for processes that load this file but never query.
function noDb(where: string): Db {
  return new Proxy({} as Db, {
    get(_, prop) {
      if (prop === "then") return undefined; // not a promise
      throw new Error(`No database in ${where}`);
    },
  });
}

// One pool per process: across hot reloads in dev, and in production across
// the separate server bundles (pages, route handlers) that each load this file.
const globalForDb = globalThis as unknown as { db?: Promise<Db> };
const dbPromise = globalForDb.db ?? connect();
globalForDb.db = dbPromise;

export const db = await dbPromise;
