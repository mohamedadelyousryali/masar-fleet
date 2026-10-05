// WASL mock adapter (simulated integration, labeled as such in the UI).
//
// The real thing: every commercial vehicle in Saudi Arabia must stream its
// GPS to TGA's WASL platform. A vehicle that stops transmitting can be
// blocked from digital waybills and from renewing its operating card
// (Discovery.md §1). We don't have a WASL account, so this module answers
// "is this vehicle transmitting to WASL?" from our own tracker data: if our
// tracker hasn't heard from the vehicle, WASL hasn't either.
//
// Pure: no DB, no clock. A real adapter would call TGA's API and return the
// same shape, and nothing downstream would change.
import { BLOCK_NEW_TRIPS_AFTER_MIN, SILENT_AFTER_MIN } from "../domain/incident/silence";

export type WaslStatus = "transmitting" | "delayed" | "not_transmitting";

// Short gaps happen (tunnels, dead zones), so a few minutes of silence is
// only a warning. From 15 min the vehicle counts as not transmitting (an
// incident opens); from 2 h it is blocked from new trips
// (domain/incident/silence.ts, fixed in the product).
export const WASL_DELAYED_AFTER_MIN = 5;
export const WASL_SILENT_AFTER_MIN = SILENT_AFTER_MIN;
export const WASL_BLOCK_AFTER_MIN = BLOCK_NEW_TRIPS_AFTER_MIN;

export type WaslLink = {
  status: WaslStatus;
  silentMinutes: number; // 0 when transmitting normally
  lastSentAt: number; // epoch ms
  simulated: true;
};

export function waslLink(lastReportAt: number, now: number): WaslLink {
  const silentMinutes = Math.max(0, Math.floor((now - lastReportAt) / 60_000));
  const status: WaslStatus =
    silentMinutes >= WASL_SILENT_AFTER_MIN ? "not_transmitting" : silentMinutes >= WASL_DELAYED_AFTER_MIN ? "delayed" : "transmitting";
  return { status, silentMinutes: status === "transmitting" ? 0 : silentMinutes, lastSentAt: lastReportAt, simulated: true };
}
