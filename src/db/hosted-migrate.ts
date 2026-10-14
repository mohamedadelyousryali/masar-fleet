// Brings the hosted database (Supabase) up to date: `npm run db:migrate:hosted`.
// It's a deploy step, not part of app start: run it from the Vercel build
// command or by hand (see docs/deploy.md). The app itself never migrates or
// drops anything on the hosted database.
//
// Forward-only and non-destructive: it applies the Drizzle migrations in
// src/db/migrations that aren't in drizzle.__drizzle_migrations yet, all in
// one transaction. Nothing happens when the database is already current.
//
// - Tracked (drizzle.__drizzle_migrations exists): apply new migrations.
// - Not tracked and none of our tables exist: a brand-new database, so every
//   migration runs; the app's ensureSeeded() then fills in the demo company.
// - Not tracked but our tables exist (restored backup, migrations table
//   removed by hand): stop with an error. Nothing is dropped; a person has to
//   decide (see docs/deploy.md).
// - No DATABASE_URL / POSTGRES_URL (local dev, Vercel previews): nothing to do.
import { getTableName, is } from "drizzle-orm";
import { PgTable } from "drizzle-orm/pg-core";
import * as s from "./schema";
import { sessionPooler } from "./pooler";

const TABLE_NAMES = Object.values(s)
  .filter((x) => is(x, PgTable))
  .map((t) => getTableName(t as PgTable));

const MIGRATIONS = "./src/db/migrations";
const LOCK_KEY = 424243;

async function migrateHosted(url: string) {
  const { default: postgres } = await import("postgres");
  const { drizzle } = await import("drizzle-orm/postgres-js");
  const { migrate } = await import("drizzle-orm/postgres-js/migrator");
  // One dedicated connection: the advisory lock belongs to the session, so it
  // must not hop between pooled connections. No statement timeout here.
  const client = postgres(url, { prepare: false, max: 1, connect_timeout: 10, onnotice: () => {} });
  const db = drizzle(client, { schema: s });
  try {
    await client`select pg_advisory_lock(${LOCK_KEY})`;
    const [{ tracked }] = await client<{ tracked: boolean }[]>`
      select to_regclass('drizzle.__drizzle_migrations') is not null as tracked`;
    if (!tracked) {
      const existing = await client<{ tablename: string }[]>`
        select tablename from pg_tables where schemaname = 'public' and tablename in ${client(TABLE_NAMES)}`;
      if (existing.length > 0) {
        throw new Error(
          `The database has ${existing.length} of our tables but no drizzle.__drizzle_migrations, ` +
            `so it's unclear which migrations already ran. Nothing was changed. See docs/deploy.md.`,
        );
      }
    }
    await migrate(db, { migrationsFolder: MIGRATIONS });
  } finally {
    await client`select pg_advisory_unlock(${LOCK_KEY})`.catch(() => {});
    await client.end();
  }
}

async function main() {
  // Same variables as the app (src/db/client.ts).
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) {
    console.log("db:migrate:hosted: no DATABASE_URL or POSTGRES_URL, nothing to migrate.");
    return;
  }
  await migrateHosted(sessionPooler(url));
  console.log("db:migrate:hosted: hosted database is up to date.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
