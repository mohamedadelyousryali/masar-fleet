// Document expiry rules (Features.md §8). Pure functions, no UI and no DB,
// so the seed script, the pages, and later the alert engine all share them.
import type { DocumentType } from "@/db/schema";

export type ExpiryStatus = "valid" | "expiring" | "expired";

// "Expiring" window. Renewals in Saudi (Absher/TAMM) are usually started a
// month ahead, so 30 days is the default warning.
export const EXPIRING_WITHIN_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;

export function daysUntil(expiresAt: Date, today: Date = new Date()): number {
  const a = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  // Expiry dates are stored as calendar dates (UTC midnight).
  const b = Date.UTC(expiresAt.getUTCFullYear(), expiresAt.getUTCMonth(), expiresAt.getUTCDate());
  return Math.round((b - a) / DAY_MS);
}

export function expiryStatus(
  expiresAt: Date,
  today: Date = new Date()
): ExpiryStatus {
  const days = daysUntil(expiresAt, today);
  if (days < 0) return "expired";
  if (days <= EXPIRING_WITHIN_DAYS) return "expiring";
  return "valid";
}

// A vehicle can't legally run a trip if any of these is expired
// (block rule, Features.md §8, vehicle lifecycle D6).
export const CRITICAL_VEHICLE_DOCS: DocumentType[] = [
  "istimara",
  "insurance",
  "operating_card",
];

export function blocksVehicle(type: DocumentType, status: ExpiryStatus) {
  return status === "expired" && CRITICAL_VEHICLE_DOCS.includes(type);
}
