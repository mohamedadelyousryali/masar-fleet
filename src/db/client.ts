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

async function connect(): Promise<Db> {
  // DATABASE_URL (set by hand) or POSTGRES_URL (set automatically by the
  // Supabase ↔ Vercel integration; it's the pooled connection).
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (url) {
    const { default: postgres } = await import("postgres");
    const { drizzle } = await import("drizzle-orm/postgres-js");
    // prepare: false is required by Supabase's connection pooler (transaction mode).
    return drizzle(postgres(url, { prepare: false, max: 5 }), { schema });
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  return drizzle(new PGlite(process.env.PGLITE_PATH ?? "./.data/pglite"), { schema }) as unknown as Db;
}

// One connection across hot reloads in dev.
const globalForDb = globalThis as unknown as { db?: Promise<Db> };
const dbPromise = globalForDb.db ?? connect();
if (process.env.NODE_ENV !== "production") globalForDb.db = dbPromise;

export const db = await dbPromise;
