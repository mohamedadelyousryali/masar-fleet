import "server-only";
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

// Supabase's pooler has two modes on the same host: transaction (6543) and
// session (5432). Transaction mode left queries stuck mid-protocol on
// Vercel functions (504 after 300 s), so we use session mode, which
// behaves like a normal Postgres connection.
function sessionPooler(url: string) {
  return url.includes("pooler.supabase.com:6543") ? url.replace(":6543", ":5432") : url;
}

const POOL_OPTIONS = {
  prepare: false,
  // Session mode allows 15 clients in all, shared by every function instance
  // (old deployments' instances too, until they're reclaimed): keep it tiny.
  // One per instance, handed back after 5 s idle: right after a deploy every
  // sidebar prefetch wakes an instance, and two each overran the 15.
  max: 1,
  fetch_types: false, // skip the type-lookup query on connect
  connect_timeout: 10,
  idle_timeout: 5,
  // Never let a request hang: fail fast after 15 s instead of Vercel's 300 s.
  connection: { statement_timeout: 15_000 },
} as const;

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
    const { migrateHosted } = await import("./hosted-migrate");
    const { attachDatabasePool } = await import("@vercel/functions");
    await migrateHosted(sessionPooler(url));
    // Vercel freezes an instance once its response is sent, and a frozen
    // instance never runs the 5 s idle timer, so its connection kept one of
    // the 15 slots until the instance was reclaimed. attachDatabasePool keeps
    // the instance awake until the connection has closed. It doesn't know
    // postgres-js, so we hand it a pg-style stand-in that fires "release" on
    // every query; the wait covers the longest query plus the idle time.
    const released = new Set<() => void>();
    attachDatabasePool({
      options: { idleTimeoutMillis: POOL_OPTIONS.connection.statement_timeout + POOL_OPTIONS.idle_timeout * 1000 },
      on: (_event: "release", listener: () => void) => void released.add(listener),
    });
    const sql = postgres(sessionPooler(url), {
      ...POOL_OPTIONS,
      debug: () => released.forEach((release) => release()),
    });
    return drizzle(sql, { schema });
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
