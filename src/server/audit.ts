import "server-only";
import { db } from "@/db/client";
import { auditLog } from "@/db/schema";
import { newId } from "./incidents";

// One line per change to users, alert rules and branches: who, what, when.
// (Incident changes already have their own timeline.)
export async function logChange(actorUserId: string | null, action: string, targetId: string | null, data: Record<string, unknown> = {}) {
  await db.insert(auditLog).values({ id: newId("log"), at: new Date(), actorUserId, action, targetId, data });
}
