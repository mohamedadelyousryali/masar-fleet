import "server-only";
import { db } from "../client";
import * as s from "../schema";
import {
  odometerAt,
  SERVICES,
  serviceStatus,
  type DueState,
  type ServiceKey,
} from "@/domain/maintenance/preventive";
import { getThresholds } from "@/server/settings";
import { servicesOf } from "@/domain/maintenance/faults";
import { isOffRoad } from "@/domain/maintenance/work-order";
import { addPlanDays, reserve, riyadhDay, suggestDay, type PlanLoad } from "@/domain/maintenance/planning";
import { and, eq, gte, inArray, isNotNull } from "drizzle-orm";

const DAY = 86_400_000;
const DONE: s.WorkOrderStatus[] = ["completed", "closed"];
const STATE_ORDER: Record<DueState, number> = { overdue: 0, due_soon: 1, ok: 2 };

// Every vehicle × every scheduled service, with where it stands today.
export async function listServiceSchedule(now = new Date(), filter: { branchId?: string; vehicleId?: string } = {}) {
  const [vehicles, workOrders, fills, thresholds] = await Promise.all([
    db.select().from(s.vehicles).orderBy(s.vehicles.id),
    db
      .select({
        id: s.workOrders.id,
        number: s.workOrders.number,
        vehicleId: s.workOrders.vehicleId,
        titleAr: s.workOrders.titleAr,
        titleEn: s.workOrders.titleEn,
        serviceKeys: s.workOrders.serviceKeys,
        status: s.workOrders.status,
        completedAt: s.workOrders.completedAt,
      })
      .from(s.workOrders),
    db
      .select({ vehicleId: s.fuelTransactions.vehicleId, at: s.fuelTransactions.at, odometerKm: s.fuelTransactions.odometerKm })
      .from(s.fuelTransactions)
      .orderBy(s.fuelTransactions.at),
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
      .map((w) => ({ ...w, services: servicesOf(w) }))
      .filter((w) => w.services.length > 0);

    for (const template of SERVICES) {
      const done = mine
        .filter((w) => w.services.includes(template.key) && DONE.includes(w.status) && w.completedAt)
        .sort((a, b) => b.completedAt!.getTime() - a.completedAt!.getTime())[0];
      const open = mine.find((w) => w.services.includes(template.key) && !DONE.includes(w.status) && w.status !== "cancelled") ?? null;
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

// The branch's own workshop takes its services (internal first).
export function serviceWorkshop<W extends { branchId: string; internal: boolean }>(workshops: W[], branchId: string) {
  const mine = workshops.filter((w) => w.branchId === branchId);
  return mine.find((w) => w.internal) ?? mine[0] ?? null;
}

// A suggested day for each row ("vehicleId:serviceKey" → "YYYY-MM-DD"),
// most urgent first, each one counted before the next so they spread out
// (domain/maintenance/planning.ts).
export async function suggestServiceDays(rows: ServiceRow[], now = new Date()) {
  const from = addPlanDays(riyadhDay(now), 1);
  const [workshops, openWos, trips, t] = await Promise.all([
    db.select().from(s.workshops),
    db
      .select({ workshopId: s.workOrders.workshopId, status: s.workOrders.status, scheduledAt: s.workOrders.scheduledAt, branchId: s.vehicles.branchId })
      .from(s.workOrders)
      .innerJoin(s.vehicles, eq(s.vehicles.id, s.workOrders.vehicleId))
      .where(inArray(s.workOrders.status, ["assigned", "in_progress", "repairing", "waiting_parts", "completed"])),
    db
      .select({ vehicleId: s.trips.vehicleId, windowStart: s.trips.windowStart })
      .from(s.trips)
      .where(and(isNotNull(s.trips.vehicleId), inArray(s.trips.status, ["planned", "assigned", "in_progress"]), gte(s.trips.windowEnd, now))),
    getThresholds(),
  ]);

  const workshopBooked = new Map<string, Map<string, number>>();
  const branchOffRoad = new Map<string, Map<string, number>>();
  const bump = (m: Map<string, Map<string, number>>, key: string, day: string) => {
    const inner = m.get(key) ?? new Map<string, number>();
    inner.set(day, (inner.get(day) ?? 0) + 1);
    m.set(key, inner);
  };
  for (const w of openWos) {
    if (isOffRoad(w.status)) {
      // Already in: assume it's back in a couple of days.
      for (let i = 0; i < 2; i++) bump(branchOffRoad, w.branchId, addPlanDays(from, i));
    } else {
      const day = w.scheduledAt ? riyadhDay(w.scheduledAt) : from;
      bump(branchOffRoad, w.branchId, day);
      if (w.workshopId) bump(workshopBooked, w.workshopId, day);
    }
  }

  const out = new Map<string, string>();
  for (const r of rows) {
    const ws = serviceWorkshop(workshops, r.vehicle.branchId);
    const load: PlanLoad = {
      tripDays: new Set(trips.filter((x) => x.vehicleId === r.vehicle.id).map((x) => riyadhDay(x.windowStart))),
      workshopBooked: workshopBooked.get(ws?.id ?? "") ?? new Map(),
      branchOffRoad: branchOffRoad.get(r.vehicle.branchId) ?? new Map(),
    };
    // A second service of the same vehicle goes on the same visit.
    const same = [...out].find(([k]) => k.startsWith(`${r.vehicle.id}:`));
    const day = same ? same[1] : suggestDay({ from, load, capacity: t.workshopDailyCapacity, maxOffRoad: t.maxOffRoadPerBranch });
    if (!same) {
      reserve(load, day);
      if (ws) workshopBooked.set(ws.id, load.workshopBooked);
      branchOffRoad.set(r.vehicle.branchId, load.branchOffRoad);
    }
    out.set(`${r.vehicle.id}:${r.service.key}`, day);
  }
  return out;
}
