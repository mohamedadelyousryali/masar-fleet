import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db/client";
import { branches } from "@/db/schema";
import { insertSeed } from "@/db/seed-insert";

// First run on a fresh hosted database: build the demo company once.
// Vercel never exposes the database password outside its servers, so the
// seed runs here, inside the deployed app, instead of from a laptop.
// A Postgres advisory lock makes sure two first visitors can't seed twice.
let done = false;

export async function ensureSeeded() {
  if (done) return;
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(branches);
  if (n > 0) {
    done = true;
    return;
  }
  const res = (await db.execute(sql`select pg_try_advisory_lock(424242) as locked`)) as unknown;
  // postgres-js returns the rows array; PGlite returns { rows }.
  const rows = (Array.isArray(res) ? res : (res as { rows: unknown[] }).rows) as { locked: boolean }[];
  if (!rows[0]?.locked) return; // someone else is seeding right now
  try {
    const [{ n: again }] = await db.select({ n: sql<number>`count(*)::int` }).from(branches);
    if (again === 0) await insertSeed(db);
    done = true;
  } finally {
    await db.execute(sql`select pg_advisory_unlock(424242)`);
  }
}
