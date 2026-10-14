// Rebuilds the demo company from scratch: `npm run db:reset`.
// Writes to the local PGlite folder by default. With DATABASE_URL set it wipes
// and rebuilds Supabase instead, which deletes all hosted data, so that also
// needs MASAR_ALLOW_RESET=1. The data itself comes from seed-data.ts.
import { mkdirSync, rmSync } from "node:fs";
import { getTableName, is, sql } from "drizzle-orm";
import { PgTable } from "drizzle-orm/pg-core";
import * as s from "./schema";
import { insertSeed } from "./seed-insert";

const TABLES = Object.values(s).filter((x) => is(x, PgTable)) as PgTable[];
const ENUM_NAMES = (Object.values(s) as unknown[])
  .filter((x) => typeof x === "function" && "enumName" in (x as object))
  .map((x) => (x as { enumName: string }).enumName);

type Exec = { execute: (q: ReturnType<typeof sql.raw>) => Promise<unknown> };

// Drops only our own tables and types; Supabase's own schemas stay untouched.
async function dropOurTables(db: Exec) {
  for (const t of TABLES) await db.execute(sql.raw(`drop table if exists "${getTableName(t)}" cascade`));
  for (const name of ENUM_NAMES) await db.execute(sql.raw(`drop type if exists "${name}" cascade`));
  await db.execute(sql.raw(`drop schema if exists drizzle cascade`));
}

async function openDb() {
  // DATABASE_URL (set by hand) or POSTGRES_URL (set automatically by the
  // Supabase ↔ Vercel integration; it's the pooled connection).
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (url) {
    if (process.env.MASAR_ALLOW_RESET !== "1") {
      throw new Error("db:reset would wipe the hosted database (DATABASE_URL is set). Set MASAR_ALLOW_RESET=1 to do it anyway.");
    }
    const { default: postgres } = await import("postgres");
    const { drizzle } = await import("drizzle-orm/postgres-js");
    const { migrate } = await import("drizzle-orm/postgres-js/migrator");
    const client = postgres(url, { prepare: false, max: 1 });
    const db = drizzle(client, { schema: s });
    await dropOurTables(db);
    await migrate(db, { migrationsFolder: "./src/db/migrations" });
    return { db, close: () => client.end(), target: "Supabase (DATABASE_URL)" };
  }
  const path = process.env.PGLITE_PATH ?? "./.data/pglite";
  rmSync(path, { recursive: true, force: true });
  mkdirSync(path, { recursive: true });
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const client = new PGlite(path);
  const db = drizzle(client, { schema: s });
  await migrate(db, { migrationsFolder: "./src/db/migrations" });
  return { db, close: () => client.close(), target: `PGlite (${path})` };
}

async function main() {
  const { db, close, target } = await openDb();
  const summary = await insertSeed(db);
  console.log(`Seeded ${target}: ${summary}.`);
  await close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
