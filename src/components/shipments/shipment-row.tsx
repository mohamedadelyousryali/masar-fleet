import Link from "next/link";
import { ChevronDown, TriangleAlert } from "lucide-react";
import { PlateNumber } from "@/components/fleet/plate-number";
import { StatusBadge, tripTone } from "@/components/fleet/status-badge";
import { AssignButton } from "@/components/shipments/assign-button";
import { ManualAssign } from "@/components/shipments/manual-assign";
import { InlineFields } from "@/components/shipments/inline-fields";
import type { ShipmentRow as Row } from "@/db/queries/shipments";
import { placeById } from "@/db/queries/ops";
import type { Reason } from "@/domain/dispatch/suggest";
import { shipmentNo } from "@/domain/dispatch/shipment";
import { fill, type Dictionary } from "@/i18n/dictionary";
import type { Locale } from "@/i18n/config";
import { formatNumber, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";

// Reason lines under a suggestion: "On the way to Granada Mall at 13:00 · 2,500 kg spare".
export function reasonText(r: Reason, t: Dictionary, locale: Locale) {
  const name = (x: { nameAr: string; nameEn: string }) => (locale === "ar" ? x.nameAr : x.nameEn);
  const tr = t.shipments.reasons;
  const placeName = (id: string | null) => {
    const p = id ? placeById(id) : null;
    return p ? name(p) : "";
  };
  switch (r.kind) {
    case "pickup":
      return fill(r.when === "first" ? tr.pickup_first : r.when === "back" ? tr.pickup_back : tr.pickup_after, {
        pickup: placeName(r.placeId),
        after: placeName(r.afterPlaceId),
        time: formatTime(r.at, locale),
      });
    case "drop":
      return fill(tr.drop, { place: placeName(r.placeId), time: formatTime(r.at, locale) });
    case "extra_km":
      return fill(tr.extra_km, { km: formatNumber(r.km, locale) });
    case "spare":
      return fill(tr.spare, { kg: formatNumber(r.kg, locale) });
  }
}

// "HH:MM" on the Riyadh clock, for time inputs.
const riyadhTime = (d: Date) => new Date(d.getTime() + 3 * 3_600_000).toISOString().slice(11, 16);

const WHY_TONE = { new: "info", vehicle_down: "danger", delivery_failed: "warn" } as const;

// One shipment, one compact row. Without a vehicle: the best route for it
// and Assign, the rest under "Other options". With one: plate, driver,
// "stop X of Y" and the ETA.
export function ShipmentRow({ row, t, locale, showVehicle = true, editable = false }: { row: Row; t: Dictionary; locale: Locale; showVehicle?: boolean; editable?: boolean }) {
  const ts = t.shipments;
  const n = (x: number) => formatNumber(x, locale);
  const name = (x: { nameAr: string; nameEn: string }) => (locale === "ar" ? x.nameAr : x.nameEn);
  const time = (d: Date) => formatTime(d, locale);
  const [best, ...others] = row.suggestions;
  const st = row.state;
  const href = `/${locale}/shipments/${row.id}`;
  return (
    <li className={cn("py-2", st.why === "vehicle_down" && "-mx-2 rounded-lg bg-status-danger/5 px-2")}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {/* The shipment */}
        <div className="min-w-0 flex-1 basis-72">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            <Link href={href} className="font-medium hover:underline">
              <span dir="ltr">{shipmentNo(row.number)}</span> · {locale === "ar" ? row.customerAr : row.customerEn}
            </Link>
            <StatusBadge tone={tripTone[row.status]}>{t.tripStatus[row.status]}</StatusBadge>
            {st.why && <StatusBadge tone={WHY_TONE[st.why]}>{ts.why[st.why]}</StatusBadge>}
            {st.late && <StatusBadge tone="danger">{ts.chips.late}</StatusBadge>}
          </p>
          {editable && st.needsVehicle ? (
            // No vehicle yet: window, weight and customer ref are edited right here.
            <InlineFields
              id={row.id}
              route={`${row.pickup ? name(row.pickup) : ""} ${locale === "ar" ? "←" : "→"} ${row.place ? name(row.place) : ""}`}
              window={{ from: riyadhTime(row.windowStart), to: riyadhTime(row.windowEnd), label: `${time(row.windowStart)} – ${time(row.windowEnd)}` }}
              weightKg={row.weightKg}
              weightLabel={fill(ts.weight, { kg: n(row.weightKg) })}
              customerRef={row.customerRef ?? ""}
              t={ts.inline}
            />
          ) : (
            <p className="truncate text-xs text-muted-foreground">
              {row.pickup && name(row.pickup)} {locale === "ar" ? "←" : "→"} {row.place && name(row.place)} · {time(row.windowStart)} – {time(row.windowEnd)} ·{" "}
              {fill(ts.weight, { kg: n(row.weightKg) })}
              {row.customerRef && <> · <span dir="ltr">{row.customerRef}</span></>}
            </p>
          )}
          {st.why === "vehicle_down" && row.previousVehicle && (
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-status-danger">
              <TriangleAlert className="size-3.5" />
              {ts.wasOn}{" "}
              <span dir="ltr">
                {row.previousVehicle.plateNumber} {row.previousVehicle.plateLetters}
              </span>
            </p>
          )}
          {st.why === "delivery_failed" && row.failReason && (
            <p className="mt-0.5 text-xs text-status-warn-foreground">{ts.failReasons[row.failReason as keyof typeof ts.failReasons] ?? row.failReason}</p>
          )}
        </div>

        {/* Its vehicle, or the best route to add it to */}
        {st.needsVehicle ? (
          best ? (
            <div className="flex min-w-0 flex-1 basis-80 items-center gap-3">
              <Link href={`/${locale}/vehicles/${best.vehicleId}`} className="shrink-0">
                <PlateNumber letters={best.vehicle.plateLetters} number={best.vehicle.plateNumber} />
              </Link>
              <span className="min-w-0 flex-1 text-sm">
                <span className="block truncate">{best.vehicle.driver && name(best.vehicle.driver)}</span>
                <span className="block line-clamp-2 text-xs text-muted-foreground">
                  {best.reasons
                    .slice(0, 3)
                    .map((r) => reasonText(r, t, locale))
                    .join(" · ")}
                </span>
              </span>
              <AssignButton tripId={row.id} vehicleId={best.vehicleId} label={ts.assign} primary />
            </div>
          ) : (
            <p className="flex-1 basis-80 text-xs text-muted-foreground">{row.manual.length ? ts.noSuggestion : ""}</p>
          )
        ) : (
          showVehicle && (
            <div className="flex min-w-0 flex-1 basis-80 items-center gap-3">
              {row.vehicle ? (
                <>
                  <Link href={`/${locale}/vehicles/${row.vehicle.id}`} className="shrink-0">
                    <PlateNumber letters={row.vehicle.plateLetters} number={row.vehicle.plateNumber} />
                  </Link>
                  <span className="min-w-0 flex-1 text-sm">
                    <span className="block truncate">{row.driver && name(row.driver)}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {row.stop && fill(ts.stopOf, { x: n(row.stop.index), y: n(row.stop.count) })}
                      {row.status === "delivered" && row.deliveredAt
                        ? ` · ${fill(ts.deliveredAt, { time: time(row.deliveredAt) })}`
                        : row.eta
                          ? ` · ${fill(ts.eta, { time: time(row.eta) })}`
                          : ""}
                    </span>
                  </span>
                </>
              ) : (
                <span className="text-xs text-muted-foreground">{row.cancelReason ? fill(ts.detail.cancelled, { reason: row.cancelReason }) : ""}</span>
              )}
            </div>
          )
        )}
      </div>

      {/* Other routes and the manual picker, only when needed */}
      {st.needsVehicle && (others.length > 0 || row.manual.length > 0) && (
        <details className="group mt-1">
          <summary className="flex w-fit cursor-pointer list-none items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
            <ChevronDown className="size-3.5 transition-transform group-open:rotate-180" />
            {ts.otherOptions}
          </summary>
          {others.length > 0 && (
            <ul className="mt-2 flex flex-col gap-1.5">
              {others.map((sg) => (
                <li key={sg.vehicleId} className="flex flex-wrap items-center gap-3 rounded-lg bg-muted/50 p-2">
                  <Link href={`/${locale}/vehicles/${sg.vehicleId}`}>
                    <PlateNumber letters={sg.vehicle.plateLetters} number={sg.vehicle.plateNumber} />
                  </Link>
                  <span className="min-w-0 flex-1 text-sm">
                    <span className="block">{sg.vehicle.driver && name(sg.vehicle.driver)}</span>
                    <span className="text-xs text-muted-foreground">{sg.reasons.map((r) => reasonText(r, t, locale)).join(" · ")}</span>
                  </span>
                  <AssignButton tripId={row.id} vehicleId={sg.vehicleId} label={ts.assign} />
                </li>
              ))}
            </ul>
          )}
          <ManualAssign
            tripId={row.id}
            locale={locale}
            labels={ts}
            reasonLabels={{ reasons: t.compliance.reasons, documentType: t.documentType }}
            options={row.manual.map((v) => ({ id: v.id, label: `${v.plateNumber} ${v.plateLetters} · ${name(v.driver)}` }))}
          />
        </details>
      )}
    </li>
  );
}
