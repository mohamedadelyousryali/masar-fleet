// Turns stored facts (alert data, timeline events) into sentences in the
// UI language. Kept in one place so the incident page, the overview and
// the fuel pages all say the same thing the same way.
import type { Alert, IncidentStatus } from "@/db/schema";
import type { FuelFlag } from "@/domain/fuel/anomaly";
import type { Dictionary } from "@/i18n/dictionary";
import { fill } from "@/i18n/fill";
import type { Locale } from "@/i18n/config";

const num = (n: number, l: Locale) => new Intl.NumberFormat(l === "ar" ? "ar-SA" : "en-SA").format(n);

export function describeFlag(f: FuelFlag, t: Dictionary, l: Locale) {
  if (f.kind === "over_tank") return fill(t.fuel.flags.over_tank, { l: num(f.liters, l), t: num(f.tankLiters, l) });
  if (f.kind === "location_mismatch") return fill(t.fuel.flags.location_mismatch, { km: num(+(f.distanceM / 1000).toFixed(1), l) });
  return fill(t.fuel.flags.high_consumption, { pct: num(f.overPct, l) });
}

export function describeAlert(a: Alert, t: Dictionary, l: Locale): string[] {
  const d = a.data as Record<string, unknown>;
  switch (a.type) {
    case "fuel_anomaly":
      return ((d.flags as FuelFlag[]) ?? []).map((f) => describeFlag(f, t, l));
    case "fault_code":
      return [`${d.code} · ${l === "ar" ? d.descriptionAr : d.descriptionEn}`];
    case "idle_too_long":
      return [`${t.alertType.idle_too_long}: ${num(Number(d.idleMinutes ?? 0), l)} ${l === "ar" ? "دقيقة" : "min"}`];
    case "tracker_offline":
      return [t.movementHint.offline];
    case "driver_issue":
      return [
        `${t.issueCategory[(d.category as keyof Dictionary["issueCategory"]) ?? "other"]} · ${
          d.canContinue ? t.maintenance.canContinue : t.maintenance.cannotContinue
        }`,
      ];
    case "document_expired":
      return ((d.docs as { docType: keyof Dictionary["documentType"]; daysAgo: number }[]) ?? []).map((x) =>
        fill(t.compliance.reasons.document_expired, { doc: t.documentType[x.docType], days: num(x.daysAgo, l) })
      );
    case "wasl_not_transmitting":
      return [fill(t.compliance.reasons.wasl_not_transmitting, { min: num(Number(d.silentMinutes ?? 0), l) })];
  }
}

export function describeEvent(
  e: { kind: string; data: Record<string, unknown> },
  actor: string,
  t: Dictionary,
  l: Locale
): string {
  const d = e.data;
  const te = t.events;
  switch (e.kind) {
    case "opened":
      return te.opened;
    case "alert_attached":
      return fill(te.alert_attached, { type: t.alertType[d.type as Alert["type"]] });
    case "acknowledged":
      return fill(te.acknowledged, { actor });
    case "status": {
      const to = d.to as IncidentStatus;
      if (to === "escalated") return te.escalated;
      if (to === "resolved" && typeof d.resolution === "string" && d.resolution in t.incidents.resolutions) {
        return t.incidents.resolutions[d.resolution as keyof Dictionary["incidents"]["resolutions"]];
      }
      const base = fill(te.status, { to: t.incidentStatus[to] });
      return d.reason && to === "dismissed" ? `${base}: ${d.reason}` : d.resolution && to === "resolved" ? `${base}: ${d.resolution}` : base;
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
      });
    }
    default:
      return e.kind;
  }
}
