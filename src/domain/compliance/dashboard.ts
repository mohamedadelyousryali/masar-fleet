// The compliance dashboard's math (Features.md §8): one score, its
// breakdown, and "what do I do next?". Pure, so it's easy to explain:
// every number on the screen comes from a few lines here.
import type { DocumentType, VehicleStatus } from "@/db/schema";
import type { WaslLink } from "@/integrations/wasl";
import { blocksNewTrips } from "../incident/silence";
import { CRITICAL_DRIVER_DOCS } from "./block-rules";
import { CRITICAL_VEHICLE_DOCS, daysUntil } from "./expiry";

export type ScoreCategory = "wasl" | "vehicle_docs" | "operating_cards" | "driver_docs";
export const SCORE_CATEGORIES: ScoreCategory[] = ["wasl", "vehicle_docs", "operating_cards", "driver_docs"];

// Product.md: compliance score target is above 95%.
export const SCORE_TARGET = 95;

type Doc = {
  id: string;
  type: DocumentType;
  vehicleId: string | null;
  driverId: string | null;
  expiresAt: Date;
  renewalStartedAt: Date | null;
};
type VehicleCheck = { id: string; status: VehicleStatus; wasl: WaslLink };

export type ScoreBreakdown = Record<ScoreCategory, { ok: number; total: number }>;

// Every check is one line item: a document that isn't expired, or a vehicle
// that's transmitting to WASL. Score = passing checks / all checks.
// Retired vehicles don't count; they're not on the road.
export function complianceScore(vehicles: VehicleCheck[], docs: Doc[], today: Date) {
  const counted = new Set(vehicles.filter((v) => v.status !== "retired").map((v) => v.id));
  const b: ScoreBreakdown = {
    wasl: { ok: 0, total: 0 },
    vehicle_docs: { ok: 0, total: 0 },
    operating_cards: { ok: 0, total: 0 },
    driver_docs: { ok: 0, total: 0 },
  };
  for (const v of vehicles) {
    if (!counted.has(v.id)) continue;
    b.wasl.total++;
    if (v.wasl.status !== "not_transmitting") b.wasl.ok++;
  }
  for (const d of docs) {
    if (d.vehicleId && !counted.has(d.vehicleId)) continue;
    const cat: ScoreCategory = d.driverId ? "driver_docs" : d.type === "operating_card" ? "operating_cards" : "vehicle_docs";
    b[cat].total++;
    if (daysUntil(d.expiresAt, today) >= 0) b[cat].ok++;
  }
  const ok = SCORE_CATEGORIES.reduce((a, c) => a + b[c].ok, 0);
  const total = SCORE_CATEGORIES.reduce((a, c) => a + b[c].total, 0);
  // Round down: one failing check must never show as 100%.
  return { score: total ? Math.floor((ok / total) * 100) : 100, ok, total, breakdown: b };
}

// Expiry tracker windows (30 / 60 / 90 days).
export type ExpiryBucket = "expired" | "d30" | "d60" | "d90" | "later";
export function expiryBucket(days: number): ExpiryBucket {
  if (days < 0) return "expired";
  if (days <= 30) return "d30";
  if (days <= 60) return "d60";
  if (days <= 90) return "d90";
  return "later";
}

export type NextAction =
  | { kind: "renew"; urgency: "blocking" | "expired" | "soon"; doc: Doc; days: number }
  | { kind: "wasl"; urgency: "blocking" | "soon"; vehicleId: string; silentMinutes: number };

const RANK = { blocking: 0, expired: 1, soon: 2 } as const;

// "What should I do next?", most urgent first:
// 1. anything blocking a vehicle or driver right now (expired critical doc, WASL down)
// 2. other expired documents (e.g. Fahas)
// 3. WASL warnings and documents expiring within `soonDays`, soonest first
export function nextActions(vehicles: VehicleCheck[], docs: Doc[], today: Date, soonDays = 14): NextAction[] {
  const out: NextAction[] = [];
  for (const d of docs) {
    const days = daysUntil(d.expiresAt, today);
    const critical = d.driverId ? CRITICAL_DRIVER_DOCS.includes(d.type) : CRITICAL_VEHICLE_DOCS.includes(d.type);
    if (days < 0) out.push({ kind: "renew", urgency: critical ? "blocking" : "expired", doc: d, days });
    else if (days <= soonDays) out.push({ kind: "renew", urgency: "soon", doc: d, days });
  }
  for (const v of vehicles) {
    if (v.status === "retired") continue;
    if (blocksNewTrips(v.wasl.silentMinutes)) out.push({ kind: "wasl", urgency: "blocking", vehicleId: v.id, silentMinutes: v.wasl.silentMinutes });
    else if (v.wasl.status !== "transmitting") out.push({ kind: "wasl", urgency: "soon", vehicleId: v.id, silentMinutes: v.wasl.silentMinutes });
  }
  // WASL warnings come before documents due in days: minutes vs. days.
  const sortKey = (a: NextAction) => (a.kind === "wasl" ? -1000 - a.silentMinutes : a.days);
  return out.sort((a, b) => RANK[a.urgency] - RANK[b.urgency] || sortKey(a) - sortKey(b));
}
