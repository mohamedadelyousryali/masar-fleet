// Rebuilds the demo company from scratch: `npm run db:reset`.
// Writes to Supabase when DATABASE_URL is set (in .env.local), otherwise to
// the local PGlite folder. The data itself comes from seed-data.ts.
import { mkdirSync, rmSync } from "node:fs";
import * as s from "./schema";
import { dropOurTables } from "./hosted-migrate";
import { insertSeed } from "./seed-insert";

async function openDb() {
  // DATABASE_URL (set by hand) or POSTGRES_URL (set automatically by the
  // Supabase ↔ Vercel integration; it's the pooled connection).
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (url) {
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
