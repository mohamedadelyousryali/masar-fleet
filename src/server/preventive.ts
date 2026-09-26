import "server-only";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { listServiceSchedule } from "@/db/queries/preventive";
import { overdueIssueId, serviceByKey, type ServiceKey } from "@/domain/maintenance/preventive";
import { createWorkOrder } from "./operations";

type Actor = { userId?: string; driverId?: string };

// One click on a due service → a normal work order (the P3 flow: assigned
// to the branch's own workshop, driver told where to go). Its title is the
// service title, which is what marks the service as done once it's completed.
export async function createServiceWorkOrder(vehicleId: string, key: ServiceKey, actor: Actor) {
  const template = serviceByKey(key);
  if (!template) throw new Error("Unknown service");
  const [row] = await listServiceSchedule(new Date(), { vehicleId }).then((rows) => rows.filter((r) => r.service.key === key));
  if (!row) throw new Error("Vehicle not found");
  if (row.openWorkOrder) return row.openWorkOrder.id; // already booked: don't book twice

  const workshops = await db.select().from(s.workshops).where(eq(s.workshops.branchId, row.vehicle.branchId));
  const workshop = workshops.find((w) => w.internal) ?? workshops[0] ?? null;
  return createWorkOrder({
    vehicleId,
    titleAr: template.titleAr,
    titleEn: template.titleEn,
    workshopId: workshop?.id ?? null,
    issueIds: row.overdueIssueIds, // the "overdue" notice rides along and closes with the order
    actor,
  });
}

const fmt = (n: number, locale: "ar-SA" | "en") => new Intl.NumberFormat(locale).format(n);

// Rules engine step: an overdue service raises a maintenance-due alert for the
// maintenance supervisor. It's stored as an issue (source "inspection"), not
// an incident: nothing is broken yet, it's planned work, so it belongs in the
// maintenance queue and not in everyone's "needs attention" feed.
export async function maintenanceRules(now: Date) {
  const rows = await listServiceSchedule(now);
  const due = rows.filter((r) => r.status.state === "overdue" && !r.openWorkOrder);
  if (!due.length) return 0;
  const ids = due.map((r) => overdueIssueId(r.vehicle.id, r.service.key, r.lastDoneAt));
  const existing = new Set(
    (await db.select({ id: s.issues.id }).from(s.issues).where(inArray(s.issues.id, ids))).map((x) => x.id)
  );
  let raised = 0;
  for (const [i, r] of due.entries()) {
    if (existing.has(ids[i])) continue;
    const byKm = r.status.by === "km" && r.status.kmLeft !== null && r.status.kmLeft < 0;
    const over = byKm ? Math.abs(r.status.kmLeft!) : Math.abs(r.status.daysLeft);
    await db
      .insert(s.issues)
      .values({
        id: ids[i],
        vehicleId: r.vehicle.id,
        category: r.service.category,
        source: "inspection",
        severity: "medium",
        descriptionAr: `${r.service.titleAr}: متأخرة ${fmt(over, "ar-SA")} ${byKm ? "كم" : "يوم"}`,
        descriptionEn: `${r.service.titleEn}: overdue by ${fmt(over, "en")} ${byKm ? "km" : "days"}`,
        canContinue: true,
        status: "open",
        createdAt: now,
      })
      .onConflictDoNothing();
    raised++;
  }
  return raised;
}
