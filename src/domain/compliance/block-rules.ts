// Block rules (Features.md §8, vehicle lifecycle D6): when a vehicle or a
// driver may NOT be dispatched, and why. Pure functions: the engine, the
// dispatch server logic, and every screen call the same rules, so the
// reason a dispatcher sees is exactly the reason the server refused.
import type { DocumentType, VehicleStatus } from "@/db/schema";
import type { WaslLink } from "@/integrations/wasl";
import { blocksNewTrips } from "../incident/silence";
import { CRITICAL_VEHICLE_DOCS, daysUntil } from "./expiry";

// A driver can't legally drive a commercial trip without these.
export const CRITICAL_DRIVER_DOCS: DocumentType[] = ["license", "driver_card", "iqama"];

type Doc = { id: string; type: DocumentType; expiresAt: Date };

export type BlockReason =
  | { kind: "document_expired"; docId: string; docType: DocumentType; daysAgo: number }
  | { kind: "wasl_not_transmitting"; silentMinutes: number }
  | { kind: "driver_document_expired"; docId: string; docType: DocumentType; daysAgo: number; driverId: string };

function expiredCritical(docs: Doc[], critical: DocumentType[], today: Date) {
  return docs
    .filter((d) => critical.includes(d.type) && daysUntil(d.expiresAt, today) < 0)
    .sort((a, b) => a.expiresAt.getTime() - b.expiresAt.getTime());
}

// Vehicle-level reasons: these change the vehicle's availability to "blocked".
export function vehicleBlockReasons(docs: Doc[], wasl: WaslLink | null, today: Date): BlockReason[] {
  const reasons: BlockReason[] = expiredCritical(docs, CRITICAL_VEHICLE_DOCS, today).map((d) => ({
    kind: "document_expired",
    docId: d.id,
    docType: d.type,
    daysAgo: -daysUntil(d.expiresAt, today),
  }));
  // 15 min of silence opens an incident; only 2 h blocks new trips (silence.ts).
  if (wasl && blocksNewTrips(wasl.silentMinutes)) reasons.push({ kind: "wasl_not_transmitting", silentMinutes: wasl.silentMinutes });
  return reasons;
}

// Driver-level reasons: the vehicle itself is fine, but it can't go out
// with this driver. Dispatch assigns a vehicle together with its driver,
// so these also stop the assignment.
export function driverBlockReasons(driverId: string, docs: Doc[], today: Date): BlockReason[] {
  return expiredCritical(docs, CRITICAL_DRIVER_DOCS, today).map((d) => ({
    kind: "driver_document_expired",
    docId: d.id,
    docType: d.type,
    daysAgo: -daysUntil(d.expiresAt, today),
    driverId,
  }));
}

// Availability (D6): only active ⇄ blocked is decided here. A vehicle in the
// workshop or out of service keeps that status; the reasons still show, and
// they apply again the moment it comes back.
export function availabilityFor(current: VehicleStatus, vehicleReasons: BlockReason[]): VehicleStatus {
  if (current === "active" && vehicleReasons.length > 0) return "blocked";
  if (current === "blocked" && vehicleReasons.length === 0) return "active";
  return current;
}

// The one question dispatch asks. Empty = OK to assign.
export function dispatchBlockReasons(vehicleReasons: BlockReason[], driverReasons: BlockReason[]) {
  return [...vehicleReasons, ...driverReasons];
}

// How long a renewed document is valid by default (the form lets the user
// change it). Rough Saudi norms, good enough for a demo default.
export const DEFAULT_VALIDITY_YEARS: Record<DocumentType, number> = {
  istimara: 3,
  insurance: 1,
  fahas: 1,
  operating_card: 1,
  license: 10,
  iqama: 1,
  driver_card: 1,
};
