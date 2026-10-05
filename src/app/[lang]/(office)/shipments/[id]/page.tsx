import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronDown, TriangleAlert } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PlateNumber } from "@/components/fleet/plate-number";
import { StatusBadge, tripTone } from "@/components/fleet/status-badge";
import { AssignButton } from "@/components/shipments/assign-button";
import { ManualAssign } from "@/components/shipments/manual-assign";
import { ShipmentForm } from "@/components/shipments/shipment-form";
import { CancelShipment } from "@/components/shipments/cancel-shipment";
import { reasonText } from "@/components/shipments/shipment-row";
import { getShipment } from "@/db/queries/shipments";
import { branchOptions } from "@/db/queries/branches";
import { shipmentNo } from "@/domain/dispatch/shipment";
import { renderTemplate, type TemplateKey } from "@/domain/messages/templates";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { formatDate, formatNumber, formatTime } from "@/lib/format";
import { getCurrentUser } from "@/lib/session";
import { canAct } from "@/lib/auth/permissions";
import { NoAccess } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";
import { formPlaces, riyadhParts } from "../form-data";

const WHY_TONE = { new: "info", vehicle_down: "danger", delivery_failed: "warn" } as const;

// One shipment: its details, its vehicle and place in the route, what the
// driver reported, its history, and every action (assign / change vehicle,
// edit, cancel).
export default async function ShipmentPage({ params }: PageProps<"/[lang]/shipments/[id]">) {
  const gate = await pageAccess("shipments", await getLocale());
  if (!gate) return <NoAccess />;
  const { id } = await params;
  const [t, locale, user, sh] = await Promise.all([getDictionary(), getLocale(), getCurrentUser(), getShipment(id)]);
  if (!sh) notFound();
  const branchOpts = await branchOptions(locale);
  const ts = t.shipments;
  const td = ts.detail;
  const n = (x: number) => formatNumber(x, locale);
  const name = (x: { nameAr: string; nameEn: string }) => (locale === "ar" ? x.nameAr : x.nameEn);
  const time = (d: Date) => formatTime(d, locale);
  const mayAct = !!user && canAct(user.role, "shipments");
  const open = sh.status === "planned" || sh.status === "assigned";
  const [best, ...others] = sh.suggestions;
  const st = sh.state;

  const actor = (e: (typeof sh.events)[number]) => (e.user ? name(e.user) : e.byDriver ? name(e.byDriver) : td.system);
  const eventText = (e: (typeof sh.events)[number]) => {
    const d = e.data;
    const plate = typeof d.vehicleId === "string" ? (sh.plates[d.vehicleId] ?? "") : "";
    const tpl = ts.events[e.kind as keyof typeof ts.events];
    if (!tpl) return e.kind;
    const fields = String(d.fields ?? "")
      .split(",")
      .filter(Boolean)
      .map((k) => ts.fieldNames[k as keyof typeof ts.fieldNames] ?? k)
      .join(locale === "ar" ? "، " : ", ");
    const reason =
      e.kind === "vehicle_down"
        ? (ts.downReason[d.reason as keyof typeof ts.downReason] ?? String(d.reason ?? ""))
        : e.kind === "delivery_failed"
          ? (ts.failReasons[d.reason as keyof typeof ts.failReasons] ?? String(d.reason ?? ""))
          : String(d.reason ?? "");
    return fill(tpl, { actor: actor(e), plate, fields, reason });
  };

  const parts = riyadhParts(sh.windowStart);
  const initial = {
    branchId: sh.branchId,
    customer: locale === "ar" ? sh.customerAr : sh.customerEn,
    customerRef: sh.customerRef ?? "",
    pickupId: sh.pickupId ?? "",
    destinationId: sh.destinationId,
    addressNote: sh.addressNote ?? "",
    day: parts.day,
    from: parts.time,
    to: riyadhParts(sh.windowEnd).time,
    weightKg: String(sh.weightKg),
    cargo: sh.cargo ?? "",
    recipientName: sh.recipientName ?? "",
    recipientPhone: sh.recipientPhone ?? "",
  };

  const rows: [string, React.ReactNode][] = [
    [td.from, sh.pickup ? name(sh.pickup) : td.none],
    [td.to, <>{sh.place ? name(sh.place) : td.none}{sh.addressNote && <span className="block text-xs text-muted-foreground">{sh.addressNote}</span>}</>],
    [td.window, `${formatDate(sh.windowStart, locale)} · ${time(sh.windowStart)} – ${time(sh.windowEnd)}`],
    [td.weight, fill(ts.weight, { kg: n(sh.weightKg) })],
    [td.cargo, sh.cargo ?? td.none],
    [td.recipient, sh.recipientName || sh.recipientPhone ? <>{sh.recipientName}{sh.recipientPhone && <span dir="ltr" className="block text-xs text-muted-foreground">{sh.recipientPhone}</span>}</> : td.none],
    [td.customerRef, sh.customerRef ? <span dir="ltr">{sh.customerRef}</span> : td.none],
    [td.branch, branchOpts.find((b) => b.value === sh.branchId)?.label ?? sh.branchId],
  ];

  const suggestionList = (list: typeof sh.suggestions, primaryFirst: boolean) => (
    <ul className="flex flex-col gap-1.5">
      {list.map((sg, i) => (
        <li key={sg.vehicleId} className="flex flex-wrap items-center gap-3 rounded-lg bg-muted/50 p-2">
          <Link href={`/${locale}/vehicles/${sg.vehicleId}`}>
            <PlateNumber letters={sg.vehicle.plateLetters} number={sg.vehicle.plateNumber} />
          </Link>
          <span className="min-w-0 flex-1 text-sm">
            <span className="block">{sg.vehicle.driver && name(sg.vehicle.driver)}</span>
            <span className="text-xs text-muted-foreground">{sg.reasons.map((r) => reasonText(r, t, locale)).join(" · ")}</span>
          </span>
          {mayAct && <AssignButton tripId={sh.id} vehicleId={sg.vehicleId} label={ts.assign} primary={primaryFirst && i === 0} />}
        </li>
      ))}
    </ul>
  );
  const manual = mayAct && (
    <ManualAssign
      tripId={sh.id}
      locale={locale}
      labels={ts}
      reasonLabels={{ reasons: t.compliance.reasons, documentType: t.documentType }}
      options={sh.manual.map((v) => ({ id: v.id, label: `${v.plateNumber} ${v.plateLetters} · ${name(v.driver)}` }))}
    />
  );

  return (
    <>
      <Link href={`/${locale}/shipments`} className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft className="size-4 rtl:rotate-180" />
        {td.back}
      </Link>

      <header className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">
          <span dir="ltr">{shipmentNo(sh.number)}</span> · {locale === "ar" ? sh.customerAr : sh.customerEn}
        </h1>
        <StatusBadge tone={tripTone[sh.status]}>{t.tripStatus[sh.status]}</StatusBadge>
        {st.why && <StatusBadge tone={WHY_TONE[st.why]}>{ts.why[st.why]}</StatusBadge>}
        {st.late && <StatusBadge tone="danger">{ts.chips.late}</StatusBadge>}
        {sh.incident && (
          <Link href={`/${locale}/incidents/${sh.incident.id}`} className="text-sm text-muted-foreground hover:underline">
            {fill(td.incident, { n: `INC-${sh.incident.number}` })}
          </Link>
        )}
      </header>

      {sh.status === "cancelled" && sh.cancelReason && (
        <p className="mb-4 rounded-lg border bg-muted/50 p-3 text-sm">{fill(td.cancelled, { reason: sh.cancelReason })}</p>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{td.details}</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="divide-y text-sm">
              {rows.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 py-2">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="text-end">{value}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{td.vehicleDriver}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {sh.vehicle ? (
              <div className="flex flex-wrap items-center gap-3">
                <Link href={`/${locale}/vehicles/${sh.vehicle.id}`}>
                  <PlateNumber letters={sh.vehicle.plateLetters} number={sh.vehicle.plateNumber} />
                </Link>
                <span className="min-w-0 flex-1 text-sm">
                  <span className="block font-medium">{sh.driver && name(sh.driver)}</span>
                  <span className="block text-xs text-muted-foreground">
                    {sh.stop && fill(ts.stopOf, { x: n(sh.stop.index), y: n(sh.stop.count) })}
                    {sh.status === "delivered" && sh.deliveredAt
                      ? ` · ${fill(ts.deliveredAt, { time: time(sh.deliveredAt) })}`
                      : sh.eta
                        ? ` · ${fill(ts.eta, { time: time(sh.eta) })}`
                        : ""}
                  </span>
                </span>
                <Link href={`/${locale}/vehicles/${sh.vehicle.id}`} className="text-sm underline-offset-4 hover:underline">
                  {td.openRoute}
                </Link>
              </div>
            ) : (
              <>
                <p className="text-sm text-muted-foreground">{td.noVehicle}</p>
                {st.why === "vehicle_down" && sh.previousVehicle && (
                  <p className="flex items-center gap-1.5 text-xs text-status-danger">
                    <TriangleAlert className="size-3.5" />
                    {ts.wasOn}{" "}
                    <span dir="ltr">
                      {sh.previousVehicle.plateNumber} {sh.previousVehicle.plateLetters}
                    </span>
                  </p>
                )}
              </>
            )}

            {st.needsVehicle &&
              (sh.isToday ? (
                <>
                  {best ? (
                    <>
                      <p className="text-xs font-medium text-muted-foreground">{td.suggested}</p>
                      {suggestionList([best], true)}
                    </>
                  ) : (
                    <p className="text-xs text-muted-foreground">{ts.noSuggestion}</p>
                  )}
                  <details className="group">
                    <summary className="flex w-fit cursor-pointer list-none items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
                      <ChevronDown className="size-3.5 transition-transform group-open:rotate-180" />
                      {ts.otherOptions}
                    </summary>
                    <div className="mt-2">{others.length > 0 && suggestionList(others, false)}</div>
                    {manual}
                  </details>
                </>
              ) : (
                <p className="text-xs text-muted-foreground">{td.notToday}</p>
              ))}

            {sh.status === "assigned" && sh.isToday && mayAct && (
              <details className="group border-t pt-3">
                <summary className="flex w-fit cursor-pointer list-none items-center gap-1 text-sm font-medium hover:underline">
                  <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
                  {td.changeVehicle}
                </summary>
                <div className="mt-2">{sh.suggestions.length > 0 && suggestionList(sh.suggestions, false)}</div>
                {manual}
              </details>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{td.driverReports}</CardTitle>
          </CardHeader>
          <CardContent>
            {sh.failReason || sh.driverReports.length ? (
              <ul className="flex flex-col gap-2 text-sm">
                {sh.events
                  .filter((e) => e.kind === "delivery_failed")
                  .map((e) => (
                    <li key={e.id} className="rounded-lg bg-status-warn/10 p-2">
                      {eventText(e)} <span className="text-xs text-muted-foreground">· {time(e.at)}</span>
                    </li>
                  ))}
                {sh.driverReports.map((m) => (
                  <li key={m.id} className="rounded-lg bg-muted/50 p-2">
                    {m.templateKey ? renderTemplate(m.templateKey as TemplateKey, locale, m.params) : m.body}
                    <span className="text-xs text-muted-foreground"> · {time(m.createdAt)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">{td.noReports}</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{td.history}</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="relative border-s ps-5 text-sm">
              {!sh.events.some((e) => e.kind === "created" || e.kind === "imported") && (
                <li className="mb-3">
                  <span className="absolute -start-1.5 mt-1.5 size-3 rounded-full border-2 border-background bg-muted-foreground" />
                  {td.inPlan}
                </li>
              )}
              {sh.events.map((e) => (
                <li key={e.id} className="mb-3 last:mb-0">
                  <span className="absolute -start-1.5 mt-1.5 size-3 rounded-full border-2 border-background bg-primary" />
                  <p>{eventText(e)}</p>
                  <time className="text-xs text-muted-foreground">
                    {formatDate(e.at, locale)} · {time(e.at)}
                  </time>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </div>

      {mayAct && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>{td.edit}</CardTitle>
            </CardHeader>
            <CardContent>
              {open ? (
                <ShipmentForm mode="edit" shipmentId={sh.id} initial={initial} places={formPlaces(locale)} branches={branchOpts} locale={locale} t={ts} />
              ) : (
                <p className="text-sm text-muted-foreground">{td.finished}</p>
              )}
            </CardContent>
          </Card>
          {sh.status !== "delivered" && sh.status !== "cancelled" && (
            <Card className="self-start">
              <CardHeader>
                <CardTitle>{td.cancel}</CardTitle>
              </CardHeader>
              <CardContent>
                <CancelShipment shipmentId={sh.id} t={td} />
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </>
  );
}
