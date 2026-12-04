import type { BadgeTone } from "@/components/atoms/badge";
import type { ServiceRow } from "@/db/queries/preventive";
import type { DueState } from "@/domain/maintenance/preventive";
import type { InsightsDictionary } from "@/i18n/insights-dictionary";
import { fill } from "@/i18n/fill";
import type { Locale } from "@/i18n/config";
import { formatDate, formatNumber } from "@/lib/format";

export const dueTone: Record<DueState, BadgeTone> = { overdue: "danger", due_soon: "warning", ok: "success" };

// "1,200 km overdue" / "9 days left": the limit that runs out first.
export function dueText(row: ServiceRow, tp: InsightsDictionary["pm"], locale: Locale) {
  const n = (x: number) => formatNumber(Math.abs(x), locale);
  const { kmLeft, daysLeft, by } = row.status;
  if (by === "km" && kmLeft !== null) return fill(kmLeft < 0 ? tp.kmOver : tp.kmLeft, { n: n(kmLeft) });
  return fill(daysLeft < 0 ? tp.daysOver : tp.daysLeft, { n: n(daysLeft) });
}

export function intervalText(row: ServiceRow, tp: InsightsDictionary["pm"], locale: Locale) {
  const km = row.service.km?.[row.vehicle.type];
  return km
    ? fill(tp.every, { km: formatNumber(km, locale), days: formatNumber(row.service.days, locale) })
    : fill(tp.everyDays, { days: formatNumber(row.service.days, locale) });
}

export function lastDoneText(row: ServiceRow, tp: InsightsDictionary["pm"], locale: Locale) {
  return row.lastDoneAt
    ? fill(tp.lastDone, { date: formatDate(row.lastDoneAt, locale), km: formatNumber(row.lastDoneKm ?? 0, locale) })
    : tp.never;
}
