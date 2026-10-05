import Link from "next/link";
import { Sun } from "lucide-react";
import { PlateNumber } from "@/components/fleet/plate-number";
import { StatusBadge, workOrderTone, type Tone } from "@/components/fleet/status-badge";
import { ServiceDueButton } from "@/components/maintenance/service-due-button";
import type { ServiceRow } from "@/db/queries/preventive";
import type { DueState } from "@/domain/maintenance/preventive";
import type { Dictionary } from "@/i18n/dictionary";
import type { InsightsDictionary } from "@/i18n/insights-dictionary";
import { fill } from "@/i18n/fill";
import type { Locale } from "@/i18n/config";
import { formatDate, formatNumber } from "@/lib/format";

export const dueTone: Record<DueState, Tone> = { overdue: "danger", due_soon: "warn", ok: "ok" };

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

// One due service: vehicle, what, how late, and the one-click action (or
// the work order that's already booked for it).
export function ServiceDueItem({
  row,
  locale,
  t,
  tp,
  canAct = true,
}: {
  row: ServiceRow;
  locale: Locale;
  t: Dictionary;
  tp: InsightsDictionary["pm"];
  canAct?: boolean; // view-only roles see the list without the action
}) {
  return (
    <li className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
      <Link href={`/${locale}/maintenance/schedule?vehicle=${row.vehicle.id}`}>
        <PlateNumber letters={row.vehicle.plateLetters} number={row.vehicle.plateNumber} />
      </Link>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 font-medium">
          {tp.services[row.service.key]}
          {row.service.heat && (
            <span title={tp.heat} className="inline-flex items-center gap-1 text-xs font-normal text-muted-foreground">
              <Sun className="size-3.5" aria-hidden />
              {tp.heat}
            </span>
          )}
        </span>
        <span className="block truncate text-xs text-muted-foreground">
          {row.vehicle.make} {row.vehicle.model} · {lastDoneText(row, tp, locale)}
        </span>
      </span>
      <StatusBadge tone={dueTone[row.status.state]}>{dueText(row, tp, locale)}</StatusBadge>
      {row.openWorkOrder ? (
        <Link href={`/${locale}/maintenance/${row.openWorkOrder.id}`} className="inline-flex items-center gap-1.5 text-xs hover:underline">
          <span dir="ltr">{fill(tp.booked, { n: row.openWorkOrder.number })}</span>
          <StatusBadge tone={workOrderTone[row.openWorkOrder.status]}>{t.woStatus[row.openWorkOrder.status]}</StatusBadge>
        </Link>
      ) : (
        canAct && <ServiceDueButton
          vehicleId={row.vehicle.id}
          serviceKey={row.service.key}
          locale={locale}
          labels={{ create: tp.createWo, creating: tp.creating }}
        />
      )}
    </li>
  );
}
