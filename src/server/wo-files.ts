import "server-only";
import { count, eq } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { getCurrentUser } from "@/lib/session";
import { accessTo } from "@/lib/auth/permissions";
import { baseType, fileBytesOk, fileNameAndTypeOk } from "@/lib/file-types";
import { newId } from "./incidents";

// Work-order files live in Postgres (docs/ux/maintenance.md, Flow 4): free,
// and small enough once photos are shrunk in the browser. One file per
// request keeps each upload under the host's 4.5 MB body limit.
export const MAX_FILE_BYTES = 4 * 1024 * 1024;
export const MAX_FILES_PER_WO = 20;
// Only the allow-list (src/lib/file-types.ts): the declared type, the file
// name's extension and the first bytes must all agree. No SVG or HTML.
export const fileOk = (file: { name: string; type: string; data: Uint8Array }) =>
  fileNameAndTypeOk(file.name, file.type) && fileBytesOk(file.type, file.data);

// The signed-in office user who may see (or, with act, add to) work orders.
export async function maintenanceUser(level: "view" | "act") {
  const user = await getCurrentUser();
  const access = user && accessTo(user.role, "maintenance");
  if (!user || !access || (level === "act" && access !== "act")) return null;
  return user;
}

async function syncCount(workOrderId: string) {
  const [{ n }] = await db.select({ n: count() }).from(s.workOrderFiles).where(eq(s.workOrderFiles.workOrderId, workOrderId));
  await db.update(s.workOrders).set({ attachments: n }).where(eq(s.workOrders.id, workOrderId));
}

export async function addWoFile(workOrderId: string, file: { name: string; type: string; data: Buffer }, userId: string) {
  if (file.data.length > MAX_FILE_BYTES) return { ok: false as const, code: "too_big" as const };
  if (!fileOk(file)) return { ok: false as const, code: "type" as const };
  const [wo] = await db.select({ id: s.workOrders.id }).from(s.workOrders).where(eq(s.workOrders.id, workOrderId));
  if (!wo) return { ok: false as const, code: "not_found" as const };
  const [{ n }] = await db.select({ n: count() }).from(s.workOrderFiles).where(eq(s.workOrderFiles.workOrderId, workOrderId));
  if (n >= MAX_FILES_PER_WO) return { ok: false as const, code: "too_many" as const };
  const id = newId("wof");
  await db.insert(s.workOrderFiles).values({
    id,
    workOrderId,
    name: file.name.slice(0, 120) || "file",
    type: baseType(file.type),
    size: file.data.length,
    data: file.data,
    createdByUserId: userId,
  });
  await syncCount(workOrderId);
  return { ok: true as const, id };
}

export async function getWoFile(id: string) {
  const [f] = await db.select().from(s.workOrderFiles).where(eq(s.workOrderFiles.id, id));
  return f ?? null;
}

export async function removeWoFile(id: string) {
  const [f] = await db.delete(s.workOrderFiles).where(eq(s.workOrderFiles.id, id)).returning({ workOrderId: s.workOrderFiles.workOrderId });
  if (f) await syncCount(f.workOrderId);
  return Boolean(f);
}
