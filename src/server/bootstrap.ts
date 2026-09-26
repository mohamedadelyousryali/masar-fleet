import "server-only";
import { eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { branches, drivers, users } from "@/db/schema";
import { DEMO_PASSWORD, DEMO_PIN } from "@/db/demo-credentials";
import { hashSecret } from "@/lib/auth/secret";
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

// Sign-in details for the demo accounts. The hosted database was seeded before
// sign-in existed, so this fills in whatever is missing (emails, password and
// PIN hashes) once per server instance. On a fresh database it runs right
// after the seed.
const DEMO_EMAILS: Record<string, string> = {
  "u-admin": "admin@masar.demo",
  "u-ops": "ops@masar.demo",
  "u-dispatch": "dispatch@masar.demo",
  "u-maint": "maintenance@masar.demo",
  "u-fuel": "fuel@masar.demo",
  "u-owner": "owner@masar.demo",
};
let credentialsDone = false;

export async function ensureCredentials() {
  if (credentialsDone) return;
  await ensureSeeded();
  const noEmail = await db.select({ id: users.id }).from(users).where(isNull(users.email));
  for (const u of noEmail) if (DEMO_EMAILS[u.id]) await db.update(users).set({ email: DEMO_EMAILS[u.id] }).where(eq(users.id, u.id));
  const noPassword = await db.select({ id: users.id }).from(users).where(isNull(users.passwordHash));
  if (noPassword.length) {
    const hash = await hashSecret(DEMO_PASSWORD);
    for (const u of noPassword) await db.update(users).set({ passwordHash: hash }).where(eq(users.id, u.id));
  }
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(drivers).where(isNull(drivers.pinHash));
  if (n > 0) await db.update(drivers).set({ pinHash: await hashSecret(DEMO_PIN) }).where(isNull(drivers.pinHash));
  credentialsDone = true;
}
