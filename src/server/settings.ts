import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { systemState } from "@/db/schema";
import { cleanThresholds, type Thresholds } from "@/domain/settings/thresholds";

// Alert thresholds live in system_state (a small key/value table), so the
// admin can change them without a deploy and without a schema change.
const KEY = "alert_thresholds";

export async function getThresholds(): Promise<Thresholds> {
  const [row] = await db.select().from(systemState).where(eq(systemState.key, KEY));
  return cleanThresholds(row?.value);
}

export async function saveThresholds(input: unknown) {
  const value = cleanThresholds(input);
  await db.insert(systemState).values({ key: KEY, value }).onConflictDoUpdate({ target: systemState.key, set: { value } });
  return value;
}
