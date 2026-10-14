import { createHash } from "node:crypto";
import { authSecret } from "@/lib/env";

// The bearer secret for /api/engine. CRON_SECRET when one is configured (an
// outside scheduler needs to know it); otherwise derived from AUTH_SECRET, so
// the built-in scheduler (instrumentation.ts) and the route agree even when Next runs them in different processes.
export function engineTickSecret() {
  if (process.env.CRON_SECRET) return process.env.CRON_SECRET;
  return createHash("sha256").update(`masar-engine-tick:${authSecret()}`).digest("base64url");
}
