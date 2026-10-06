import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { StatusBadge } from "@/components/fleet/status-badge";
import { AssignCells } from "@/components/shipments/assign-cells";
import { InlineCell } from "@/components/shipments/inline-fields";
import type { ShipmentRow as Row } from "@/db/queries/shipments";
import { placeById } from "@/db/queries/ops";
import type { Reason } from "@/domain/dispatch/suggest";
import { STATUS_TONE, shipmentNo } from "@/domain/dispatch/shipment";
import { fill, type Dictionary } from "@/i18n/dictionary";
import type { Locale } from "@/i18n/config";
import { formatNumber, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";

// Reason lines under a suggestion: "On the way to Granada Mall at 13:00 · 2,500 kg spare".
// The action column sticks to the end edge, so Assign stays in reach when the
// table is wider than the screen and scrolls sideways. (Same classes in AssignCells.)
const ACTION_CELL =
  "sticky end-0 bg-card text-end shadow-[inset_1px_0_0_var(--border)] rtl:shadow-[inset_-1px_0_0_var(--border)]";

export function reasonText(r: Reason, t: Dictionary, locale: Locale) {
  const name = (x: { nameAr: string; nameEn: string }) =>
    locale === "ar" ? x.nameAr : x.nameEn;
  const tr = t.shipments.reasons;
  const placeName = (id: string | null) => {
    const p = id ? placeById(id) : null;
    return p ? name(p) : "";
  };
  switch (r.kind) {
    case "pickup":
      return fill(
        r.when === "first"
          ? tr.pickup_first
          : r.when === "back"
            ? tr.pickup_back
            : tr.pickup_after,
        {
          pickup: placeName(r.placeId),
          after: placeName(r.afterPlaceId),
          time: formatTime(r.at, locale),
        },
      );
    case "drop":
      return fill(tr.drop, {
        place: placeName(r.placeId),
        time: formatTime(r.at, locale),
      });
    case "extra_km":
      return fill(tr.extra_km, { km: formatNumber(r.km, locale) });
    case "spare":
      return fill(tr.spare, { kg: formatNumber(r.kg, locale) });
  }
}
// "HH:MM" on the Riyadh clock, for time inputs.
const riyadhTime = (d: Date) =>
  new Date(d.getTime() + 3 * 3_600_000).toISOString().slice(11, 16);

// The table's header: one fact per column.
export function ShipmentHead({ t }: { t: Dictionary }) {
  const c = t.shipments.cols;
  return (
    <thead className="border-b bg-muted/40 text-xs text-muted-foreground">
      <tr className="[&>th]:px-2 [&>th]:py-2 [&>th]:text-start [&>th]:font-medium [&>th]:whitespace-nowrap">
        <th>{c.sh}</th>
        <th>{c.customer}</th>
        <th>{c.ref}</th>
        <th>{c.route}</th>
        <th>{c.window}</th>
        <th className="text-end!">{c.weight}</th>
        <th>{c.vehicle}</th>
        <th>{c.status}</th>
        <th className="sticky end-0 bg-muted">
          <span className="sr-only">{c.action}</span>
        </th>
      </tr>
    </thead>
  );
}

// One shipment, one table row. Details live on the shipment page. A row that
// needs a vehicle has a vehicle picker (suggested one first) and Assign; its
// window, weight and customer ref can be fixed right here.
export function ShipmentRow({
  row,
  t,
  locale,
  editable = false,
}: {
  row: Row;
  t: Dictionary;
  locale: Locale;
  editable?: boolean;
}) {
  const ts = t.shipments;
  const n = (x: number) => formatNumber(x, locale);
  const name = (x: { nameAr: string; nameEn: string }) =>
    locale === "ar" ? x.nameAr : x.nameEn;
  const time = (d: Date) => formatTime(d, locale);
  const best = row.suggestions[0];
  const st = row.state;
  const href = `/${locale}/shipments/${row.id}`;
  const inline = editable && st.needsVehicle;
  const plate = (v: { plateNumber: string; plateLetters: string }) =>
    `${v.plateNumber} ${v.plateLetters}`;
  const windowLabel = `${time(row.windowStart)} – ${time(row.windowEnd)}`;
  const weightLabel = fill(ts.weight, { kg: n(row.weightKg) });
  const status = (
    <StatusBadge tone={STATUS_TONE[st.status]}>
      {ts.statuses[st.status]}
    </StatusBadge>
  );

  return (
    <tr
      data-shipment={row.number}
      className={cn(
        "[&>td]:px-2 [&>td]:py-2 [&>td]:whitespace-nowrap",
        st.status === "vehicle_down" && "bg-status-danger/5",
      )}
    >
      <td>
        <Link href={href} dir="ltr" className="font-medium hover:underline">
          {shipmentNo(row.number)}
        </Link>
      </td>
      <td className="max-w-32">
        <span
          className="block truncate"
          title={locale === "ar" ? row.customerAr : row.customerEn}
        >
          {locale === "ar" ? row.customerAr : row.customerEn}
        </span>
      </td>
      <td className="max-w-28 truncate tabular-nums">
        {inline ? (
          <InlineCell
            id={row.id}
            field="ref"
            value={{ customerRef: row.customerRef ?? "" }}
            label={
              row.customerRef ? <span dir="ltr">{row.customerRef}</span> : "—"
            }
            t={ts.inline}
          />
        ) : row.customerRef ? (
          <span dir="ltr">{row.customerRef}</span>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </td>
      <td
        className="max-w-32 truncate text-muted-foreground"
        title={`${row.pickup ? name(row.pickup) : ""} → ${row.place ? name(row.place) : ""}`}
      >
        {row.pickup && name(row.pickup)} {locale === "ar" ? "←" : "→"}{" "}
        {row.place && name(row.place)}
      </td>
      <td className="tabular-nums">
        {inline ? (
          <InlineCell
            id={row.id}
            field="window"
            value={{
              from: riyadhTime(row.windowStart),
              to: riyadhTime(row.windowEnd),
            }}
            label={windowLabel}
            t={ts.inline}
          />
        ) : (
          windowLabel
        )}
      </td>
      <td className="text-end tabular-nums">
        {inline ? (
          <InlineCell
            id={row.id}
            field="weight"
            value={{ weightKg: row.weightKg }}
            label={weightLabel}
            t={ts.inline}
          />
        ) : (
          weightLabel
        )}
      </td>
      {st.needsVehicle && editable && best ? (
        <AssignCells
          key={row.suggestions.map((sg) => sg.vehicleId).join()}
          tripId={row.id}
          status={status}
          otherHref={href}
          options={row.suggestions.map((sg) => ({
            vehicleId: sg.vehicleId,
            plate: plate(sg.vehicle),
            driver: sg.vehicle.driver ? name(sg.vehicle.driver) : "",
            extra: fill(ts.reasons.extra_km, { km: n(sg.insertion.extraKm) }),
            why: sg.reasons
              .filter((r) => r.kind !== "extra_km")
              .map((r) => reasonText(r, t, locale)),
          }))}
          labels={{
            assign: ts.assign,
            suggested: ts.suggested,
            why: ts.whySuggested,
            other: ts.otherVehicle,
          }}
        />
      ) : (
        <>
          <td className="max-w-52">
            {row.vehicle ? (
              <span className="flex items-center gap-1.5">
                <span dir="ltr" className="shrink-0 tabular-nums">
                  {plate(row.vehicle)}
                </span>
                <span className="truncate text-muted-foreground">
                  {row.driver && name(row.driver)}
                </span>
              </span>
            ) : st.needsVehicle ? (
              <span className="text-xs text-muted-foreground">
                {ts.noRoute}
              </span>
            ) : (
              <span className="text-muted-foreground">—</span>
            )}
          </td>
          <td>{status}</td>
          <td className={ACTION_CELL}>
            {st.needsVehicle && editable ? (
              <Link
                href={href}
                className={buttonVariants({ size: "sm", variant: "outline" })}
              >
                {ts.choose}
              </Link>
            ) : (
              <Link
                href={href}
                aria-label={shipmentNo(row.number)}
                className="inline-flex rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <ChevronRight className="size-4 rtl:rotate-180" />
              </Link>
            )}
          </td>
        </>
      )}
    </tr>
  );
}
