// Turns stored facts (alert data, timeline events) into sentences in the
// UI language. Kept in one place so the incident page, the overview and
// the fuel pages all say the same thing the same way.
import type { Alert, CloseKind, CloseReason, IncidentStatus } from "@/db/schema";
import type { FuelFlag } from "@/domain/fuel/anomaly";
import type { TimeLeft } from "@/domain/incident/time-left";
import type { NextStepWhy } from "@/domain/incident/next-step";
import type { Dictionary } from "@/i18n/dictionary";
import { fill } from "@/i18n/fill";
import type { Locale } from "@/i18n/config";

const num = (n: number, l: Locale) => new Intl.NumberFormat(l === "ar" ? "ar-SA" : "en-SA").format(n);

export function describeFlag(f: FuelFlag, t: Dictionary, l: Locale) {
  const tf = t.fuel.flags;
  switch (f.kind) {
    case "over_tank":
      return fill(tf.over_tank, { l: num(Math.round(f.liters), l), t: num(f.tankLiters, l) });
    case "location_mismatch":
      return fill(tf.location_mismatch, { km: num(+(f.distanceM / 1000).toFixed(1), l) });
    case "wrong_fuel":
      return fill(tf.wrong_fuel, { fuel: t.fuel.fuelTypes[f.fuel], expected: t.fuel.fuelTypes[f.expected] });
    case "price_high":
      return fill(tf.price_high, { price: num(f.perLiter, l), official: num(f.official, l), pct: num(f.overPct, l) });
    case "repeat_fill":
      return fill(tf.repeat_fill, { min: num(f.minutes, l), l: num(f.liters, l) });
    case "odometer_back":
      return fill(tf.odometer_back, { km: num(f.km, l), prev: num(f.previousKm, l) });
    case "high_consumption":
      return fill(tf.high_consumption, {
        now: num(Math.round(f.recentL100), l),
        normal: num(Math.round(f.baselineL100), l),
        pct: num(f.overPct, l),
      });
  }
}

export function describeAlert(a: Alert, t: Dictionary, l: Locale): string[] {
  const d = a.data as Record<string, unknown>;
  switch (a.type) {
    case "fuel_anomaly":
      if (d.receiptOnly) return [t.fuel.receiptOnly];
      return ((d.flags as FuelFlag[]) ?? []).map((f) => describeFlag(f, t, l));
    case "fault_code":
      return [`${d.code} · ${l === "ar" ? d.descriptionAr : d.descriptionEn}`];
    case "tracker_offline":
      return [t.movementHint.offline];
    case "driver_issue":
      return [
        `${t.issueCategory[(d.category as keyof Dictionary["issueCategory"]) ?? "other"]} · ${
          d.canContinue ? t.maintenance.canContinue : t.maintenance.cannotContinue
        }`,
      ];
    case "wasl_not_transmitting":
      return [fill(t.compliance.reasons.wasl_not_transmitting, { min: num(Number(d.silentMinutes ?? 0), l) })];
    case "sos":
    case "hard_impact": {
      const te = t.incidents.emergency;
      const answer = d.answer as keyof typeof te.answer | undefined;
      return [
        answer && answer in te.answer ? te.answer[answer] : t.alertType[a.type],
        ...(d.channel === "sms" ? [te.viaSms] : []),
        ...(typeof d.lat === "number" && typeof d.lng === "number" ? [`${d.lat.toFixed(5)}, ${d.lng.toFixed(5)}`] : []),
      ];
    }
  }
}

// "12 min left", "Over the time limit by 4 min", or paused until office hours.
export function describeTimeLeft(tl: TimeLeft, t: Dictionary, l: Locale): string {
  const ti = t.incidents;
  if (tl.breached) return fill(ti.timeOver, { min: num(-tl.minutes, l) });
  return fill(tl.paused ? ti.timePaused : ti.timeLeft, { min: num(tl.minutes, l) });
}

// Why the system suggests a next step (domain/incident/next-step.ts).
export function describeWhy(why: NextStepWhy, t: Dictionary, l: Locale): string {
  const w = t.incidents.nextStep.why;
  switch (why.key) {
    case "fault_code":
      return fill(w.fault_code, { code: why.code });
    case "vehicle_fault":
      return fill(w.vehicle_fault, { category: t.issueCategory[why.category] });
    case "trips_need_cover":
      return fill(w.trips_need_cover, { n: num(why.trips, l) });
    default:
      return w[why.key];
  }
}

// The outcome line of a closed incident: kind, then reason or note.
export function describeClose(
  c: { closeKind: CloseKind | null; closeReason: CloseReason | null; closeNote: string | null },
  t: Dictionary
): string {
  if (!c.closeKind) return t.incidentStatus.closed;
  const ti = t.incidents;
  const note =
    c.closeKind === "auto_cleared" && c.closeNote && c.closeNote in ti.systemNotes
      ? ti.systemNotes[c.closeNote as keyof Dictionary["incidents"]["systemNotes"]]
      : c.closeNote;
  const detail = [c.closeReason ? ti.closeReasons[c.closeReason] : null, note].filter(Boolean).join(" · ");
  return detail ? `${ti.closeKinds[c.closeKind]}: ${detail}` : ti.closeKinds[c.closeKind];
}

export function describeEvent(
  e: { kind: string; data: Record<string, unknown>; actorUserId?: string | null },
  actor: string,
  t: Dictionary,
  l: Locale,
  // An office user's name by id, for events that mention people.
  person: (userId: string) => string | undefined = () => undefined
): string {
  const d = e.data;
  const te = t.events;
  switch (e.kind) {
    case "opened":
      return te.opened;
    case "alert_attached":
      return fill(te.alert_attached, { type: t.alertType[d.type as Alert["type"]] });
    case "assigned": {
      // From → to, by whom (Flow 4). Older rows may lack the names.
      const from = typeof d.from === "string" ? person(d.from) || undefined : undefined;
      const to = typeof d.to === "string" ? person(d.to) || undefined : undefined;
      // The team has one person: the system put them on it.
      if (d.auto) return fill(te.autoAssigned, { name: to ?? "" });
      if (d.self) return from ? fill(te.tookOver, { actor, from }) : fill(te.tookIt, { actor });
      if (!to) return fill(te.assigned, { actor, name: "" }).trim();
      // Passing on your own incident reads as a plain "assigned it to".
      return from && d.from !== e.actorUserId ? fill(te.reassigned, { actor, from, to }) : fill(te.assignedTo, { actor, to });
    }
    case "closed":
      return describeClose(
        { closeKind: (d.kind as CloseKind) ?? null, closeReason: (d.reason as CloseReason) ?? null, closeNote: (d.note as string) ?? null },
        t
      );
    case "escalated": {
      if (!d.to) return te.escalated;
      const role = t.roles[d.to as keyof Dictionary["roles"]] ?? String(d.to);
      return fill(d.reason === "after_hours" ? te.escalatedAfterHours : te.escalatedTo, { role });
    }
    case "escalation_reminder":
      return fill(te.escalationReminder, { role: t.roles[d.to as keyof Dictionary["roles"]] ?? String(d.to) });
    // Rows written before the open → assigned → closed lifecycle.
    case "acknowledged":
      return fill(te.acknowledged, { actor });
    case "status": {
      const to = String(d.to);
      if (to === "escalated") return te.escalated;
      if (to === "resolved" && typeof d.resolution === "string" && d.resolution in t.incidents.resolutions) {
        return t.incidents.resolutions[d.resolution as keyof Dictionary["incidents"]["resolutions"]];
      }
      const label = to in t.incidentStatus ? t.incidentStatus[to as IncidentStatus] : to;
      const base = fill(te.status, { to: label });
      return d.reason ? `${base}: ${d.reason}` : d.resolution ? `${base}: ${d.resolution}` : base;
    }
    case "note":
      return fill(te.note, { actor, note: String(d.note ?? "") });
    case "driver_ack":
      return te.driver_ack;
    case "action": {
      const a = d.action as keyof Dictionary["events"]["action"];
      const tpl = te.action[a];
      if (!tpl) return String(d.action);
      return fill(tpl, {
        actor,
        n: num(Number(d.tripsReleased ?? 0), l),
        trip: String(d.tripNumber ?? ""),
        verdict: d.verdict ? t.verdict[d.verdict as keyof Dictionary["verdict"]] : "",
        role: d.role ? t.roles[d.role as keyof Dictionary["roles"]] : "",
        category: d.category ? t.issueCategory[d.category as keyof Dictionary["issueCategory"]] : "",
        doc: d.docType ? t.documentType[d.docType as keyof Dictionary["documentType"]] : "",
        tankLiters: num(Number(d.tankLiters ?? 0), l),
        station: String(d.station ?? ""),
      });
    }
    default:
      return e.kind;
  }
}
