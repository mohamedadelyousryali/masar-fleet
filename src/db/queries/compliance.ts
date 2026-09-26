import "server-only";
import { eq, inArray, isNull } from "drizzle-orm";
import { db } from "../client";
import * as s from "../schema";
import { daysUntil, expiryStatus } from "@/domain/compliance/expiry";
import { driverBlockReasons, vehicleBlockReasons, type BlockReason } from "@/domain/compliance/block-rules";
import { complianceScore, expiryBucket, nextActions } from "@/domain/compliance/dashboard";
import { ACTIVE_STATUSES } from "@/domain/incident/lifecycle";
import { waslLink, type WaslLink } from "@/integrations/wasl";
import { silentSinceFor } from "@/simulator/engine";

// Demo control "cut WASL signal": { vehicleId: epoch ms when it went quiet }.
export const WASL_OUTAGES_KEY = "wasl_outages";

export async function getWaslOutages(): Promise<Record<string, number>> {
  const [row] = await db.select().from(s.systemState).where(eq(s.systemState.key, WASL_OUTAGES_KEY));
  return (row?.value as Record<string, number> | undefined) ?? {};
}

export async function setWaslOutages(value: Record<string, number>) {
  await db
    .insert(s.systemState)
    .values({ key: WASL_OUTAGES_KEY, value })
    .onConflictDoUpdate({ target: s.systemState.key, set: { value } });
}

// Incident types that are about compliance (a WASL alert can also be grouped
// into a "tracker offline" incident: same root cause, D13).
export const COMPLIANCE_INCIDENT_TYPES: s.AlertType[] = ["document_expired", "wasl_not_transmitting", "tracker_offline"];

// Everything compliance knows about the fleet at one moment. The fleet is
// small (tens of vehicles), so it's computed in JS from a few table reads,
// like the other fleet queries. The engine, dispatch, and the screens all
// read this, so they can never disagree about who is blocked and why.
export async function complianceSnapshot(now = new Date()) {
  const [vehicles, drivers, assignments, documents, outages, incidents] = await Promise.all([
    db.select().from(s.vehicles).orderBy(s.vehicles.id),
    db.select().from(s.drivers).orderBy(s.drivers.id),
    db.select().from(s.driverAssignments).where(isNull(s.driverAssignments.endedAt)),
    db.select().from(s.documents),
    getWaslOutages(),
    db.select().from(s.incidents).where(inArray(s.incidents.status, ACTIVE_STATUSES)),
  ]);
  const nowMs = now.getTime();
  const docs = documents.map((d) => {
    const days = daysUntil(d.expiresAt, now);
    return { ...d, days, status: expiryStatus(d.expiresAt, now), bucket: expiryBucket(days) };
  });

  const driverRows = drivers.map((d) => {
    const vehicleId = assignments.find((a) => a.driverId === d.id)?.vehicleId ?? null;
    return { driver: d, vehicleId, reasons: driverBlockReasons(d.id, docs.filter((x) => x.driverId === d.id), now) };
  });

  const vehicleRows = vehicles.map((v) => {
    const driverId = assignments.find((a) => a.vehicleId === v.id)?.driverId ?? null;
    const lastReport = silentSinceFor({ id: v.id, silentSince: outages[v.id] ?? null }, nowMs) ?? nowMs;
    const wasl: WaslLink = waslLink(lastReport, nowMs);
    const reasons = vehicleBlockReasons(docs.filter((x) => x.vehicleId === v.id), wasl, now);
    const driverRow = driverRows.find((d) => d.driver.id === driverId) ?? null;
    return {
      vehicle: v,
      driver: driverRow?.driver ?? null,
      wasl,
      reasons,
      driverReasons: driverRow?.reasons ?? [],
      incidents: incidents.filter((i) => i.vehicleId === v.id && COMPLIANCE_INCIDENT_TYPES.includes(i.primaryType)),
    };
  });

  const checks = vehicleRows.map((r) => ({ id: r.vehicle.id, status: r.vehicle.status, wasl: r.wasl }));
  return {
    now: nowMs,
    vehicles: vehicleRows,
    drivers: driverRows,
    docs,
    score: complianceScore(checks, docs, now),
    actions: nextActions(checks, docs, now),
  };
}
export type ComplianceSnapshot = Awaited<ReturnType<typeof complianceSnapshot>>;
export type ComplianceVehicle = ComplianceSnapshot["vehicles"][number];

// Can this vehicle take a trip right now? Empty list = yes.
// Vehicle reasons (documents, WASL) + its current driver's reasons.
export async function dispatchBlockReasonsFor(vehicleId: string, now = new Date()): Promise<BlockReason[]> {
  const snap = await complianceSnapshot(now);
  const row = snap.vehicles.find((v) => v.vehicle.id === vehicleId);
  return row ? [...row.reasons, ...row.driverReasons] : [];
}

// Problems blocking the fleet right now, for the sidebar badge.
export function blockingCount(snap: ComplianceSnapshot) {
  return snap.actions.filter((a) => a.urgency === "blocking").length;
}

export async function getDocument(id: string) {
  const [doc] = await db.select().from(s.documents).where(eq(s.documents.id, id));
  if (!doc) return null;
  const [[vehicle], [driver]] = await Promise.all([
    doc.vehicleId ? db.select().from(s.vehicles).where(eq(s.vehicles.id, doc.vehicleId)) : Promise.resolve([]),
    doc.driverId ? db.select().from(s.drivers).where(eq(s.drivers.id, doc.driverId)) : Promise.resolve([]),
  ]);
  const now = new Date();
  return { ...doc, days: daysUntil(doc.expiresAt, now), status: expiryStatus(doc.expiresAt, now), vehicle: vehicle ?? null, driver: driver ?? null };
}
