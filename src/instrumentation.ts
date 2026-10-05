// Background scheduler (docs/ux/incidents.md, Tech backlog 2): the rules
// engine runs every minute even when no page is open, so time limits,
// escalation and self-clearing problems don't wait for someone to look.
//
// On a long-running server (`next dev`, `next start`, a container) this
// process ticks /api/engine itself. Serverless hosts (Vercel) freeze the
// process between requests, so there an outside scheduler must call
// /api/engine every minute with CRON_SECRET; the open pages' heartbeat
// (/api/tick) still runs the engine too.
import { randomBytes } from "node:crypto";

const EVERY_MS = 60_000;

export function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.VERCEL || process.env.NEXT_PHASE === "phase-production-build") return;
  if (process.env.ENGINE_SCHEDULER === "off") return;
  const g = globalThis as unknown as { masarScheduler?: ReturnType<typeof setInterval> };
  if (g.masarScheduler) return; // once per process, also across hot reloads
  // A secret only this process knows, unless one was configured.
  process.env.ENGINE_TICK_SECRET ??= randomBytes(24).toString("base64url");
  const secret = process.env.CRON_SECRET || process.env.ENGINE_TICK_SECRET;
  const url = `http://127.0.0.1:${process.env.PORT ?? 3000}/api/engine`;
  g.masarScheduler = setInterval(() => {
    fetch(url, { headers: { authorization: `Bearer ${secret}` } }).catch(() => {
      // Server still starting or shutting down: the next tick tries again.
    });
  }, EVERY_MS);
  g.masarScheduler.unref?.();
}
