// Brings the hosted database (Supabase) up to date when the app starts.
// Vercel never exposes the database password outside its servers, so the
// migrations run here, inside the deployed app, like the seed does.
//
// - Tracked by Drizzle (drizzle.__drizzle_migrations exists): apply any new
//   migrations. Nothing happens when it's already current.
// - Not tracked: either a brand-new database, or the early demo database whose
//   first migrations were applied by hand. Either way it only holds demo data,
//   so our tables are dropped and rebuilt from all migrations; ensureSeeded()
//   then fills in a fresh demo company. After this the database is tracked,
//   so the rebuild never runs again.
import { getTableName, is, sql } from "drizzle-orm";
import { PgTable } from "drizzle-orm/pg-core";
import * as s from "./schema";

const TABLES = Object.values(s).filter((x) => is(x, PgTable)) as PgTable[];
const ENUM_NAMES = (Object.values(s) as unknown[])
  .filter((x) => typeof x === "function" && "enumName" in (x as object))
  .map((x) => (x as { enumName: string }).enumName);

const MIGRATIONS = "./src/db/migrations";
const LOCK_KEY = 424243;

type Exec = { execute: (q: ReturnType<typeof sql.raw>) => Promise<unknown> };

// Drops only our own tables and types; Supabase's own schemas stay untouched.
export async function dropOurTables(db: Exec) {
  for (const t of TABLES) await db.execute(sql.raw(`drop table if exists "${getTableName(t)}" cascade`));
  for (const name of ENUM_NAMES) await db.execute(sql.raw(`drop type if exists "${name}" cascade`));
  await db.execute(sql.raw(`drop schema if exists drizzle cascade`));
}

export async function migrateHosted(url: string) {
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
    if (!tracked) await dropOurTables(db);
    await migrate(db, { migrationsFolder: MIGRATIONS });
  } finally {
    await client`select pg_advisory_unlock(${LOCK_KEY})`.catch(() => {});
    await client.end();
  }
}
