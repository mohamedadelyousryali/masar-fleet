import { timingSafeEqual } from "node:crypto";
import { ensureSeeded } from "@/server/bootstrap";
import { runEngine } from "@/server/engine";

// The background scheduler's tick: runs the rules engine whether or not
// anyone has the app open (docs/ux/incidents.md, Tech backlog 2). Called
// every minute by src/instrumentation.ts on a long-running server, or by
// any outside scheduler (Vercel Cron, GitHub Actions, cron-job.org) that
// sends "Authorization: Bearer $CRON_SECRET".
function authorized(request: Request) {
  const secret = process.env.CRON_SECRET || process.env.ENGINE_TICK_SECRET;
  if (!secret) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function GET(request: Request) {
  if (!authorized(request)) return new Response("Unauthorized", { status: 401 });
  const started = Date.now();
  await ensureSeeded();
  await runEngine();
  return Response.json({ ok: true, ms: Date.now() - started });
}
