import "server-only";
import { and, eq, inArray, isNull, lt, gte, ne, or } from "drizzle-orm";
import { db } from "../client";
import * as s from "../schema";
import { ACTIVE_STATUSES } from "@/domain/incident/lifecycle";
import { riyadhDayStart } from "@/domain/dispatch/day-plan";
import { CRITICAL_DRIVER_DOCS } from "@/domain/compliance/block-rules";
import { CRITICAL_VEHICLE_DOCS } from "@/domain/compliance/expiry";
import { complianceScore } from "@/domain/compliance/dashboard";
import { complianceSnapshot } from "./compliance";
import { listDueServices } from "./preventive";

const DAY = 86_400_000;

// "Needs attention" on the Overview (docs/ux/overview.md). A row shows only
// when someone has to decide or act now, waiting costs something (a vehicle
// or a shipment stops, safety, a legal deadline), and nobody has it yet or
// it's stuck. Work moving along on its own stays on its module page.
//
// - Incidents: not picked up yet (open), or escalated. SOS and impact are
//   always critical. Fuel anomalies are counted under Fuel instead.
// - Compliance: a vehicle blocked by an expired critical document (one row
//   per vehicle, oldest document), a driver blocked the same way, and
//   critical documents running out within 7 days. 8–30 days stays on the
//   Compliance page. WASL silence is already an incident.
// - Maintenance: quotes waiting for approval, and overdue services nobody
//   has booked (one row per vehicle).
// - Fuel: checks waiting for a verdict.
// - Shipments: today's shipments with no vehicle, the ones whose vehicle
//   went down first.
export type AttentionGroup = "incidents" | "compliance" | "maintenance" | "fuel" | "shipments";
export const ATTENTION_GROUPS: AttentionGroup[] = ["incidents", "compliance", "shipments", "maintenance", "fuel"];
export type AttentionSeverity = "critical" | "high" | "medium";

type Plate = { id: string; plateLetters: string; plateNumber: string };
type Person = { id: string; nameAr: string; nameEn: string };

export type AttentionItem = { group: AttentionGroup; severity: AttentionSeverity; at: Date } & (
  | { kind: "incident"; id: string; type: s.AlertType; escalated: boolean; vehicle: Plate }
  | { kind: "vehicle_blocked"; docType: s.DocumentType; days: number; vehicle: Plate }
  | { kind: "driver_blocked"; docType: s.DocumentType; days: number; driver: Person }
  | { kind: "doc_expiring"; id: string; docType: s.DocumentType; days: number; vehicle: Plate | null; driver: Person | null }
  | { kind: "quote_pending"; id: string; number: number; sar: number | null; vehicle: Plate }
  | { kind: "service_overdue"; count: number; vehicle: Plate }
  | { kind: "fuel_check"; incidentId: string; vehicle: Plate }
  | { kind: "shipment"; id: string; number: number; reassign: boolean; customerAr: string; customerEn: string }
);

const SEVERITY_RANK: Record<AttentionSeverity, number> = { critical: 0, high: 1, medium: 2 };
const SOON_DAYS = 7;

export async function getAttention(opts: { branchId?: string | null }, now = new Date()) {
  const branchId = opts.branchId ?? null;
  const dayStart = riyadhDayStart(now);
  const [snap, incidents, quotes, checks, trips, due] = await Promise.all([
    complianceSnapshot(now),
    db
      .select()
      .from(s.incidents)
      .where(and(inArray(s.incidents.status, ACTIVE_STATUSES), or(eq(s.incidents.status, "open"), gte(s.incidents.escalationLevel, 1)))),
    db
      .select()
      .from(s.workOrders)
      .where(and(eq(s.workOrders.approval, "pending"), inArray(s.workOrders.status, ["open", "assigned", "in_progress", "repairing", "waiting_parts"]))),
    db
      .select({ incidentId: s.fuelInvestigations.incidentId, vehicleId: s.fuelInvestigations.vehicleId, openedAt: s.incidents.openedAt })
      .from(s.fuelInvestigations)
      .innerJoin(s.incidents, eq(s.incidents.id, s.fuelInvestigations.incidentId))
      .where(isNull(s.fuelInvestigations.verdict)),
    db
      .select()
      .from(s.trips)
      .where(and(ne(s.trips.status, "cancelled"), gte(s.trips.windowEnd, dayStart), lt(s.trips.windowStart, new Date(dayStart.getTime() + DAY)))),
    listDueServices(now, branchId ? { branchId } : {}),
  ]);

  const vehicles = new Map(snap.vehicles.map((r) => [r.vehicle.id, r.vehicle]));
  const inBranch = (vehicleId: string | null) => !branchId || vehicles.get(vehicleId ?? "")?.branchId === branchId;
  const plate = (id: string): Plate => {
    const v = vehicles.get(id)!;
    return { id: v.id, plateLetters: v.plateLetters, plateNumber: v.plateNumber };
  };
  const items: AttentionItem[] = [];

  for (const i of incidents) {
    if (i.primaryType === "fuel_anomaly" || !inBranch(i.vehicleId)) continue;
    const escalated = i.escalationLevel > 0;
    const severity: AttentionSeverity =
      i.primaryType === "sos" || i.primaryType === "hard_impact" || i.severity === "critical"
        ? "critical"
        : i.severity === "high" || escalated
          ? "high"
          : "medium";
    items.push({ group: "incidents", kind: "incident", severity, at: i.openedAt, id: i.id, type: i.primaryType, escalated, vehicle: plate(i.vehicleId) });
  }

  for (const r of snap.vehicles) {
    if (r.vehicle.status === "retired" || !inBranch(r.vehicle.id)) continue;
    const doc = r.reasons.find((x) => x.kind === "document_expired");
    if (doc?.kind === "document_expired")
      items.push({
        group: "compliance",
        kind: "vehicle_blocked",
        severity: "critical",
        at: new Date(now.getTime() - doc.daysAgo * DAY),
        docType: doc.docType,
        days: doc.daysAgo,
        vehicle: plate(r.vehicle.id),
      });
  }
  for (const r of snap.drivers) {
    if (branchId && r.driver.branchId !== branchId) continue;
    const doc = r.reasons[0];
    if (doc?.kind === "driver_document_expired")
      items.push({
        group: "compliance",
        kind: "driver_blocked",
        severity: "high",
        at: new Date(now.getTime() - doc.daysAgo * DAY),
        docType: doc.docType,
        days: doc.daysAgo,
        driver: r.driver,
      });
  }
  const drivers = new Map(snap.drivers.map((r) => [r.driver.id, r.driver]));
  for (const d of snap.docs) {
    if (d.days < 0 || d.days > SOON_DAYS) continue;
    const critical = d.driverId ? CRITICAL_DRIVER_DOCS.includes(d.type) : CRITICAL_VEHICLE_DOCS.includes(d.type);
    if (!critical) continue;
    const driver = d.driverId ? (drivers.get(d.driverId) ?? null) : null;
    if (d.vehicleId && (vehicles.get(d.vehicleId)?.status === "retired" || !inBranch(d.vehicleId))) continue;
    if (driver && branchId && driver.branchId !== branchId) continue;
    items.push({
      group: "compliance",
      kind: "doc_expiring",
      severity: "medium",
      at: d.expiresAt,
      id: d.id,
      docType: d.type,
      days: d.days,
      vehicle: d.vehicleId ? plate(d.vehicleId) : null,
      driver,
    });
  }

  for (const wo of quotes) {
    if (!inBranch(wo.vehicleId)) continue;
    const sar = wo.quotePartsSar != null || wo.quoteLaborSar != null ? (wo.quotePartsSar ?? 0) + (wo.quoteLaborSar ?? 0) : null;
    items.push({ group: "maintenance", kind: "quote_pending", severity: "high", at: wo.quotedAt ?? wo.createdAt, id: wo.id, number: wo.number, sar, vehicle: plate(wo.vehicleId) });
  }
  const overdue = new Map<string, number>();
  for (const r of due) if (r.status.state === "overdue" && !r.openWorkOrder) overdue.set(r.vehicle.id, (overdue.get(r.vehicle.id) ?? 0) + 1);
  for (const [vehicleId, count] of overdue)
    items.push({ group: "maintenance", kind: "service_overdue", severity: "medium", at: now, count, vehicle: plate(vehicleId) });

  for (const c of checks) {
    if (!inBranch(c.vehicleId)) continue;
    items.push({ group: "fuel", kind: "fuel_check", severity: "medium", at: c.openedAt, incidentId: c.incidentId, vehicle: plate(c.vehicleId) });
  }

  const today = trips.filter((tr) => !branchId || tr.branchId === branchId);
  for (const tr of today) {
    if (tr.status !== "planned" || (tr.vehicleId && !tr.needsReassignment)) continue;
    // A shipment due to leave within 2 hours with no vehicle is urgent.
    const soon = tr.windowStart.getTime() - now.getTime() < 2 * 3_600_000;
    items.push({
      group: "shipments",
      kind: "shipment",
      severity: tr.needsReassignment || soon ? "high" : "medium",
      at: tr.windowStart,
      id: tr.id,
      number: tr.number,
      reassign: tr.needsReassignment,
      customerAr: tr.customerAr,
      customerEn: tr.customerEn,
    });
  }

  // Most severe first, then by group, then the oldest (or the soonest due).
  items.sort(
    (a, b) =>
      SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] ||
      ATTENTION_GROUPS.indexOf(a.group) - ATTENTION_GROUPS.indexOf(b.group) ||
      a.at.getTime() - b.at.getTime()
  );
  const counts = Object.fromEntries(ATTENTION_GROUPS.map((g) => [g, items.filter((i) => i.group === g).length])) as Record<AttentionGroup, number>;

  // The fleet right now, for the same branch.
  const live = snap.vehicles.filter((r) => r.vehicle.status !== "retired" && inBranch(r.vehicle.id));
  const ids = new Set(live.map((r) => r.vehicle.id));
  const score = complianceScore(
    live.map((r) => ({ id: r.vehicle.id, status: r.vehicle.status, wasl: r.wasl })),
    snap.docs.filter((d) => (d.vehicleId ? ids.has(d.vehicleId) : !branchId || drivers.get(d.driverId ?? "")?.branchId === branchId)),
    now
  ).score;
  const fleet = {
    active: live.filter((r) => r.vehicle.status === "active").length,
    maintenance: live.filter((r) => r.vehicle.status === "in_maintenance").length,
    blocked: live.filter((r) => r.vehicle.status === "blocked").length,
    total: live.length,
    drivers: snap.drivers.filter((r) => r.driver.status === "on_duty" && (!branchId || r.driver.branchId === branchId)).length,
    compliance: score,
    // Today's shipments, and how many still need a vehicle.
    tripsToday: today.length,
    uncovered: counts.shipments,
  };

  return { items, counts, fleet };
}
