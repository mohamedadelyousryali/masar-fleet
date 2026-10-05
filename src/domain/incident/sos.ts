// SOS or accident (docs/ux/incidents.md, Flow 5). Pure rules, no database:
// the "Are you OK?" check on the driver's phone, who hears about it, how fast
// the office must take it, and the SMS used when the phone has no internet.
import type { AlertType, Role, SafetyAnswer } from "@/db/schema";
import { DEPOTS, DESTINATIONS, type Place } from "@/simulator/places";

// Both starts open the same check: SOS (pressed, or "Accident" in Report a
// problem) and a hard impact reported by the tracker.
export const EMERGENCY_TYPES: AlertType[] = ["sos", "hard_impact"];
export const isEmergency = (type: AlertType) => EMERGENCY_TYPES.includes(type);

// The driver has 60 seconds to answer. No answer counts as "I need help":
// someone injured or unconscious can't press anything.
export const SAFETY_CHECK_SECONDS = 60;
// The server only decides "no answer" a little after the phone would, so a
// late tap on the phone still counts as the driver's own answer.
export const SERVER_GRACE_SECONDS = 10;

// "I'm OK" is logged with no alert (a false alarm). Everything else is an emergency.
export const raisesIncident = (answer: SafetyAnswer) => answer !== "ok";

// The office must take it within 2 minutes, otherwise escalation applies.
export const EMERGENCY_TAKE_MINUTES = 2;

// Ops Manager and Dispatcher are notified together.
export const EMERGENCY_ROLES: Role[] = ["ops_manager", "dispatcher"];

// The roles told about a new incident: its team, or both for an emergency.
export function notifiedRoles(i: { primaryType: AlertType; ownerRole: Role }): Role[] {
  return isEmergency(i.primaryType) ? EMERGENCY_ROLES : [i.ownerRole];
}

// ---------- offline fallback: the SOS as an SMS ----------
// No internet on the phone → the app writes an SMS to the office number with
// everything the office needs. The office's SMS gateway hands it back to the
// server (app/api/sms/inbound), which opens the same incident. This is the
// only use of SMS for incidents.

const SMS_PREFIX = "MASAR SOS";
const SMS_ANSWER: Record<Exclude<SafetyAnswer, "ok">, string> = { help: "HELP", hurt: "HURT", no_answer: "NO-ANSWER" };

export function sosSmsBody(input: {
  answer: Exclude<SafetyAnswer, "ok">;
  trigger: AlertType;
  plate: string;
  driverName: string;
  lat?: number | null;
  lng?: number | null;
}) {
  const where = input.lat != null && input.lng != null ? ` ${input.lat.toFixed(5)},${input.lng.toFixed(5)}` : "";
  const kind = input.trigger === "hard_impact" ? " IMPACT" : "";
  return `${SMS_PREFIX} ${SMS_ANSWER[input.answer]}${kind}${where} · ${input.driverName} · ${input.plate}`;
}

export function parseSosSms(body: string): { answer: Exclude<SafetyAnswer, "ok">; trigger: "sos" | "hard_impact"; lat: number | null; lng: number | null } | null {
  const m = body.trim().match(/^MASAR SOS (HELP|HURT|NO-ANSWER)( IMPACT)?(?: (-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+))?/i);
  if (!m) return null;
  const answer = (Object.entries(SMS_ANSWER).find(([, v]) => v === m[1].toUpperCase())?.[0] ?? "help") as Exclude<SafetyAnswer, "ok">;
  return {
    answer,
    trigger: m[2] ? "hard_impact" : "sos",
    lat: m[3] ? Number(m[3]) : null,
    lng: m[4] ? Number(m[4]) : null,
  };
}

// ---------- reading the location out loud ----------

const toRad = (d: number) => (d * Math.PI) / 180;
function metres(aLat: number, aLng: number, bLat: number, bLng: number) {
  const R = 6_371_000;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// The nearest known place, so the office can say "about 2 km from Granada
// Mall" to 911 as well as the coordinates.
export function nearestPlace(lat: number, lng: number): { place: Place; km: number } | null {
  const all = [...Object.values(DEPOTS), ...Object.values(DESTINATIONS).flat()];
  let best: { place: Place; km: number } | null = null;
  for (const p of all) {
    const km = metres(lat, lng, p.lat, p.lng) / 1000;
    if (!best || km < best.km) best = { place: p, km };
  }
  return best;
}

export const mapLink = (lat: number, lng: number) => `https://www.google.com/maps?q=${lat.toFixed(5)},${lng.toFixed(5)}`;
