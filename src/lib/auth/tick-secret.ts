import { createHash } from "node:crypto";

// The bearer secret for /api/engine. CRON_SECRET when one is configured (an
// outside scheduler needs to know it); otherwise derived from the server's
// own secrets, so the built-in scheduler (instrumentation.ts) and the route
// agree even when Next runs them in different processes.
export function engineTickSecret() {
  if (process.env.CRON_SECRET) return process.env.CRON_SECRET;
  const base = process.env.AUTH_SECRET || process.env.DATABASE_URL || process.env.POSTGRES_URL || "masar-local-dev-only";
  return createHash("sha256").update(`masar-engine-tick:${base}`).digest("base64url");
}
