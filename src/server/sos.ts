import "server-only";
import { and, desc, eq, gt, isNull, lt } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { listLiveVehicles } from "@/db/queries/fleet";
import { EMERGENCY_ROLES, SAFETY_CHECK_SECONDS, SERVER_GRACE_SECONDS, parseSosSms, raisesIncident } from "@/domain/incident/sos";
import { logInboundSms } from "@/integrations/sms";
import { addEvent, newId, raiseAlert } from "./incidents";

// SOS or accident (docs/ux/incidents.md, Flow 5). The phone shows "Are you
// OK?" for 60 seconds; this file keeps each check and turns any answer but
// "I'm OK" (or no answer at all) into a critical incident for the Ops Manager
// and the Dispatcher, with the live location attached. Masar never calls 911.

type Trigger = "sos" | "hard_impact";
type Channel = "app" | "sms";

async function vehicleOf(driverId: string) {
  const [a] = await db
    .select()
    .from(s.driverAssignments)
    .where(and(eq(s.driverAssignments.driverId, driverId), isNull(s.driverAssignments.endedAt)));
  return a?.vehicleId ?? null;
}

// Where the tracker says the vehicle is right now.
async function trackerPosition(vehicleId: string, now: Date) {
  const v = (await listLiveVehicles(now.getTime())).find((x) => x.id === vehicleId);
  return v ? { lat: v.live.lat, lng: v.live.lng } : { lat: null, lng: null };
}

// Opens the check (or returns the one already asking: a hard impact while
// the driver is already on the SOS screen is the same moment).
export async function startSafetyCheck(input: { driverId: string; trigger: Trigger; channel?: Channel; at?: Date }) {
  const at = input.at ?? new Date();
  const [pending] = await db
    .select()
    .from(s.safetyChecks)
    .where(
      and(
        eq(s.safetyChecks.driverId, input.driverId),
        isNull(s.safetyChecks.answer),
        gt(s.safetyChecks.startedAt, new Date(at.getTime() - (SAFETY_CHECK_SECONDS + SERVER_GRACE_SECONDS) * 1000))
      )
    );
  if (pending) return pending;
  const vehicleId = await vehicleOf(input.driverId);
  if (!vehicleId) throw new Error("No vehicle assigned");
  const where = await trackerPosition(vehicleId, at);
  const row = {
    id: newId("sc"),
    driverId: input.driverId,
    vehicleId,
    trigger: input.trigger,
    channel: input.channel ?? "app",
    startedAt: at,
    ...where,
  } satisfies typeof s.safetyChecks.$inferInsert;
  await db.insert(s.safetyChecks).values(row);
  return { ...row, answer: null, answeredAt: null, incidentId: null, closedAt: null } as s.SafetyCheck;
}

// The driver answered (or didn't, in time). Only the first answer counts, so
// the phone's countdown and the server's own timeout can't both raise it.
export async function answerSafetyCheck(
  checkId: string,
  answer: s.SafetyAnswer,
  opts: { driverId?: string; at?: Date; phoneLat?: number | null; phoneLng?: number | null } = {}
) {
  const at = opts.at ?? new Date();
  const [check] = await db
    .update(s.safetyChecks)
    .set({ answer, answeredAt: at })
    .where(
      and(
        eq(s.safetyChecks.id, checkId),
        isNull(s.safetyChecks.answer),
        opts.driverId ? eq(s.safetyChecks.driverId, opts.driverId) : undefined
      )
    )
    .returning();
  if (!check) {
    const [existing] = await db.select().from(s.safetyChecks).where(eq(s.safetyChecks.id, checkId));
    if (!existing || (opts.driverId && existing.driverId !== opts.driverId)) throw new Error("Safety check not found");
    return existing;
  }
  // "I'm OK": a false alarm. Logged here, no alert.
  if (!raisesIncident(answer)) return check;

  // Live location: the tracker now, falling back to where the check started.
  const now = await trackerPosition(check.vehicleId, at);
  const { incidentId } = await raiseAlert({
    type: check.trigger,
    vehicleId: check.vehicleId,
    at,
    data: {
      answer,
      channel: check.channel,
      checkId: check.id,
      driverId: check.driverId,
      lat: now.lat ?? check.lat,
      lng: now.lng ?? check.lng,
      ...(opts.phoneLat != null && opts.phoneLng != null ? { phoneLat: opts.phoneLat, phoneLng: opts.phoneLng } : {}),
    },
  });
  if (incidentId) {
    await db.update(s.safetyChecks).set({ incidentId }).where(eq(s.safetyChecks.id, check.id));
    // Both roles were notified at once (raiseAlert → notifyIncident "sos";
    // no assignee yet: Flow 5 step 3). The timeline says so.
    await addEvent(incidentId, "action", { action: "emergency_notified", roles: EMERGENCY_ROLES }, {}, at);
  }
  return { ...check, incidentId };
}

// Offline fallback: the phone had no internet, so it sent the SOS as an SMS
// to the office number. The SMS gateway hands it to app/api/sms/inbound,
// which lands here. The sender must be a driver's registered phone.
export async function receiveSosSms(input: { from: string; body: string; at?: Date }) {
  const parsed = parseSosSms(input.body);
  if (!parsed) return { ok: false as const, code: "not_sos" };
  const digits = (p: string) => p.replace(/\D/g, "").replace(/^0+/, "");
  const drivers = await db.select({ id: s.drivers.id, phone: s.drivers.phone }).from(s.drivers);
  const driver = drivers.find((d) => digits(d.phone).endsWith(digits(input.from).slice(-9)) && digits(input.from).length >= 9);
  if (!driver) return { ok: false as const, code: "unknown_sender" };
  const at = input.at ?? new Date();
  const check = await startSafetyCheck({ driverId: driver.id, trigger: parsed.trigger, channel: "sms", at });
  if (check.channel !== "sms") await db.update(s.safetyChecks).set({ channel: "sms" }).where(eq(s.safetyChecks.id, check.id));
  const done = await answerSafetyCheck(check.id, parsed.answer, { at, phoneLat: parsed.lat, phoneLng: parsed.lng });
  logInboundSms(input.from, `SOS ${parsed.answer} → incident ${done.incidentId ?? "(none)"}`);
  return { ok: true as const, incidentId: done.incidentId };
}

// The driver closed the "Are you OK?" screen on the phone.
export async function closeSafetyCheck(checkId: string, driverId: string) {
  await db
    .update(s.safetyChecks)
    .set({ closedAt: new Date() })
    .where(and(eq(s.safetyChecks.id, checkId), eq(s.safetyChecks.driverId, driverId)));
}

// Run by the rules engine: a check nobody answered (the phone died, the
// app was closed, the driver can't move) counts as "I need help".
export async function expireSafetyChecks(now = new Date()) {
  const cutoff = new Date(now.getTime() - (SAFETY_CHECK_SECONDS + SERVER_GRACE_SECONDS) * 1000);
  const stale = await db
    .select({ id: s.safetyChecks.id })
    .from(s.safetyChecks)
    .where(and(isNull(s.safetyChecks.answer), lt(s.safetyChecks.startedAt, cutoff)));
  for (const c of stale) await answerSafetyCheck(c.id, "no_answer", { at: now });
}

// What the driver's phone shows: the latest check, and whether someone in
// the office has taken it (with their name). A check the driver closed still
// shows as a slim banner while its incident is open.
export async function driverSafetyState(driverId: string, now = new Date()) {
  const [check] = await db
    .select()
    .from(s.safetyChecks)
    .where(and(eq(s.safetyChecks.driverId, driverId), gt(s.safetyChecks.startedAt, new Date(now.getTime() - 12 * 3_600_000))))
    .orderBy(desc(s.safetyChecks.startedAt))
    .limit(1);
  if (!check) return null;
  const [incident] = check.incidentId
    ? await db
        .select({ status: s.incidents.status, number: s.incidents.number, nameAr: s.users.nameAr, nameEn: s.users.nameEn })
        .from(s.incidents)
        .leftJoin(s.users, eq(s.users.id, s.incidents.assigneeUserId))
        .where(eq(s.incidents.id, check.incidentId))
    : [];
  return {
    check,
    incident: incident ?? null,
    secondsLeft: Math.max(0, SAFETY_CHECK_SECONDS - Math.floor((now.getTime() - check.startedAt.getTime()) / 1000)),
  };
}
export type DriverSafetyState = NonNullable<Awaited<ReturnType<typeof driverSafetyState>>>;
