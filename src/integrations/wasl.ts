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

export type WaslStatus = "transmitting" | "delayed" | "not_transmitting";

// Short gaps happen (tunnels, dead zones), so a few minutes of silence is
// only a warning. Past this limit the vehicle counts as not transmitting
// and is blocked from dispatch.
export const WASL_DELAYED_AFTER_MIN = 5;
export const WASL_BLOCK_AFTER_MIN = 15;

export type WaslLink = {
  status: WaslStatus;
  silentMinutes: number; // 0 when transmitting normally
  lastSentAt: number; // epoch ms
  simulated: true;
};

export function waslLink(lastReportAt: number, now: number): WaslLink {
  const silentMinutes = Math.max(0, Math.floor((now - lastReportAt) / 60_000));
  const status: WaslStatus =
    silentMinutes >= WASL_BLOCK_AFTER_MIN ? "not_transmitting" : silentMinutes >= WASL_DELAYED_AFTER_MIN ? "delayed" : "transmitting";
  return { status, silentMinutes: status === "transmitting" ? 0 : silentMinutes, lastSentAt: lastReportAt, simulated: true };
}
