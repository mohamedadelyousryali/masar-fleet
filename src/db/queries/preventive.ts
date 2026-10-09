import "server-only";
import { and, eq, like } from "drizzle-orm";
import { db } from "../client";
import * as s from "../schema";
import {
  odometerAt,
  overdueIssuePrefix,
  SERVICES,
  serviceOfTitle,
  serviceStatus,
  type DueState,
  type ServiceKey,
} from "@/domain/maintenance/preventive";
import { getThresholds } from "@/server/settings";

const DAY = 86_400_000;
const DONE: s.WorkOrderStatus[] = ["completed", "closed"];
const STATE_ORDER: Record<DueState, number> = { overdue: 0, due_soon: 1, ok: 2 };

// Every vehicle × every scheduled service, with where it stands today.
export async function listServiceSchedule(now = new Date(), filter: { branchId?: string; vehicleId?: string } = {}) {
  const [vehicles, workOrders, fills, pmIssues, thresholds] = await Promise.all([
    db.select().from(s.vehicles).orderBy(s.vehicles.id),
    db
      .select({
        id: s.workOrders.id,
        number: s.workOrders.number,
        vehicleId: s.workOrders.vehicleId,
        titleAr: s.workOrders.titleAr,
        titleEn: s.workOrders.titleEn,
        status: s.workOrders.status,
        completedAt: s.workOrders.completedAt,
      })
      .from(s.workOrders),
    db
      .select({ vehicleId: s.fuelTransactions.vehicleId, at: s.fuelTransactions.at, odometerKm: s.fuelTransactions.odometerKm })
      .from(s.fuelTransactions)
      .orderBy(s.fuelTransactions.at),
    db
      .select({ id: s.issues.id, status: s.issues.status })
      .from(s.issues)
      .where(and(like(s.issues.id, "iss-pm-%"), eq(s.issues.status, "open"))),
    getThresholds(),
  ]);

  const rows = [];
  for (const v of vehicles) {
    if (v.status === "retired") continue;
    if (filter.branchId && v.branchId !== filter.branchId) continue;
    if (filter.vehicleId && v.id !== filter.vehicleId) continue;
    const readings = fills.filter((f) => f.vehicleId === v.id);
    const odometerNow = Math.max(v.odometerKm, readings.at(-1)?.odometerKm ?? 0);
    const mine = workOrders
      .filter((w) => w.vehicleId === v.id)
      .map((w) => ({ ...w, service: serviceOfTitle(w.titleAr, w.titleEn) }))
      .filter((w) => w.service !== null);

    for (const template of SERVICES) {
      const done = mine
        .filter((w) => w.service === template.key && DONE.includes(w.status) && w.completedAt)
        .sort((a, b) => b.completedAt!.getTime() - a.completedAt!.getTime())[0];
      const open = mine.find((w) => w.service === template.key && !DONE.includes(w.status) && w.status !== "cancelled") ?? null;
      const lastDoneKm = done ? odometerAt(readings, done.completedAt!, v.odometerKm) : null;
      // Never serviced (not in this demo, but possible) → treat as overdue.
      const kmSince = lastDoneKm === null ? Infinity : Math.max(0, odometerNow - lastDoneKm);
      const daysSince = done ? (now.getTime() - done.completedAt!.getTime()) / DAY : Infinity;
      const status = serviceStatus({
        template,
        type: v.type,
        kmSince,
        daysSince,
        soonKm: thresholds.serviceSoonKm,
        soonDays: thresholds.serviceSoonDays,
      });
      rows.push({
        vehicle: v,
        service: template,
        lastDoneAt: done?.completedAt ?? null,
        lastDoneKm,
        odometerNow,
        status,
        openWorkOrder: open ? { id: open.id, number: open.number, status: open.status } : null,
        overdueIssueIds: pmIssues.filter((i) => i.id.startsWith(overdueIssuePrefix(v.id, template.key))).map((i) => i.id),
      });
    }
  }
  return rows;
}
export type ServiceRow = Awaited<ReturnType<typeof listServiceSchedule>>[number];

// Overdue first, then what runs out soonest.
export function byUrgency(a: ServiceRow, b: ServiceRow) {
  const share = (r: ServiceRow) => {
    const km = r.status.kmLeft !== null && r.service.km ? r.status.kmLeft / r.service.km[r.vehicle.type] : Infinity;
    return Math.min(km, r.status.daysLeft / r.service.days);
  };
  return STATE_ORDER[a.status.state] - STATE_ORDER[b.status.state] || share(a) - share(b);
}

// "What needs a service?"
export async function listDueServices(now = new Date(), filter: { branchId?: string } = {}) {
  const rows = await listServiceSchedule(now, filter);
  return rows.filter((r) => r.status.state !== "ok").sort(byUrgency);
}

// Due or overdue and not booked yet: the number on the Preventive tab.
export async function countUnbookedDue(now = new Date()) {
  return (await listDueServices(now)).filter((r) => !r.openWorkOrder).length;
}

export const isServiceKey = (x: string): x is ServiceKey => SERVICES.some((s) => s.key === x);
