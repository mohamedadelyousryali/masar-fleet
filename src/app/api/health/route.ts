import { sql } from "drizzle-orm";
import { db } from "@/db/client";

// Called once a day by a Vercel cron (vercel.json). Supabase's free plan
// pauses a project after 7 days without activity; one real query a day
// keeps the live demo awake. Also handy as a quick "is it up?" check.
export async function GET() {
  const started = Date.now();
  await db.execute(sql`select 1`);
  return Response.json({ ok: true, dbMs: Date.now() - started });
}
