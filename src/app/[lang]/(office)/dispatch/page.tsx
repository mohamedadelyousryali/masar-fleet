import Link from "next/link";
import { CheckCircle2, ChevronDown, TriangleAlert, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/fleet/page-header";
import { PlateNumber } from "@/components/fleet/plate-number";
import { AssignButton } from "@/components/dispatch/assign-button";
import { ManualAssign } from "@/components/dispatch/manual-assign";
import { getDispatch, placeById } from "@/db/queries/ops";
import type { Reason } from "@/domain/dispatch/suggest";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { formatNumber, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { NoAccess } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";
import { param } from "@/domain/list/query";

// Every shipment today has a vehicle and driver. The morning plan is made by
// the system; this page only holds what fell out of it (a new order, or the
// stops of a vehicle that went down) and suggests whose route can take it.
export default async function DispatchPage({ searchParams }: PageProps<"/[lang]/dispatch">) {
  const gate = await pageAccess("dispatch", await getLocale());
  if (!gate) return <NoAccess />;
  const sp = await searchParams;
  const [t, locale, data] = await Promise.all([getDictionary(), getLocale(), getDispatch()]);
  const td = t.dispatch;
  const n = (x: number) => formatNumber(x, locale);
  const name = (x: { nameAr: string; nameEn: string }) => (locale === "ar" ? x.nameAr : x.nameEn);
  const time = (d: Date) => formatTime(d, locale);
  const show = param(sp, "show"); // "unassigned" | "down" | "free"
  const reason = (r: Reason) => {
    const place = r.kind === "after_stop" ? placeById(r.placeId) : null;
    return fill(td.reasons[r.kind], {
      place: place ? name(place) : "",
      time: "at" in r ? time(r.at) : "",
      kg: r.kind === "spare" ? n(r.kg) : "",
      km: r.kind === "extra_km" ? n(r.km) : "",
    });
  };

  const rows = data.list.filter((tr) => (show === "down" ? tr.needsReassignment : show === "unassigned" ? !tr.needsReassignment : true));
  const summary = [
    { key: "unassigned", value: data.counts.unassigned, label: td.summary.unassigned, href: `?show=unassigned#list`, danger: false },
    { key: "down", value: data.counts.vehicleDown, label: td.summary.vehicleDown, href: `?show=down#list`, danger: data.counts.vehicleDown > 0 },
    { key: "free", value: data.counts.free, label: td.summary.free, href: `?show=free`, danger: false },
    { key: "late", value: data.counts.late, label: td.summary.late, href: `/${locale}/trips?status=late`, danger: false },
  ];

  return (
    <>
      <PageHeader title={td.title} description={td.subtitle} />

      {/* Four numbers, nothing else. Each one opens what it counts. */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {summary.map((c) => (
          <Link
            key={c.key}
            href={c.href}
            className={cn(
              "rounded-xl border bg-card p-4 transition-colors hover:bg-muted/50",
              show === c.key && "ring-2 ring-primary",
              c.danger && "border-status-danger/40 bg-status-danger/5"
            )}
          >
            <span className={cn("block text-3xl font-semibold tabular-nums", c.danger && "text-status-danger")}>{n(c.value)}</span>
            <span className="mt-1 block text-sm text-muted-foreground">{c.label}</span>
          </Link>
        ))}
      </div>

      {show === "free" && (
        <Card className="mt-4">
          <CardHeader className="flex flex-row items-start justify-between gap-2">
            <div>
              <CardTitle>{td.freeTitle}</CardTitle>
              <p className="text-xs text-muted-foreground">{td.freeHint}</p>
            </div>
            <Link href="?" aria-label={td.close} className="rounded-md p-1 hover:bg-muted">
              <X className="size-4" />
            </Link>
          </CardHeader>
          <CardContent>
            {data.free.length === 0 ? (
              <p className="text-sm text-muted-foreground">{td.noFree}</p>
            ) : (
              <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {data.free.map((v) => (
                  <li key={v.id} className="flex items-center gap-3 rounded-lg bg-muted/50 p-2 text-sm">
                    <Link href={`/${locale}/vehicles/${v.id}`}>
                      <PlateNumber letters={v.plateLetters} number={v.plateNumber} />
                    </Link>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{v.driver && name(v.driver)}</span>
                      <span className="block text-xs text-muted-foreground">
                        {fill(td.freeFrom, { time: time(v.freeFrom) })} · {fill(td.stopsLeft, { n: n(v.stopsLeft) })} ·{" "}
                        {fill(td.reasons.spare, { kg: n(v.spareKg) })}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      <Card id="list" className="mt-4">
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle>{td.waiting}</CardTitle>
          {(show === "down" || show === "unassigned") && (
            <Link href="?" className="text-xs text-muted-foreground hover:underline">
              {td.showAll}
            </Link>
          )}
        </CardHeader>
        <CardContent>
          {rows.length === 0 ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <CheckCircle2 className="size-4 text-status-ok" />
              {td.none}
            </p>
          ) : (
            <ul className="divide-y">
              {rows.map((tr) => {
                const [best, ...others] = tr.suggestions;
                const prev = tr.previousVehicle;
                return (
                  <li key={tr.id} className={cn("py-2", tr.needsReassignment && "-mx-2 rounded-lg bg-status-danger/5 px-2")}>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                      {/* The shipment */}
                      <div className="min-w-0 flex-1 basis-64">
                        <p className="truncate text-sm font-medium">
                          <span dir="ltr">TR-{tr.number}</span> · {locale === "ar" ? tr.customerAr : tr.customerEn}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {tr.place && name(tr.place)} · {time(tr.windowStart)} – {time(tr.windowEnd)} · {fill(td.weight, { kg: n(tr.weightKg) })}
                        </p>
                        {tr.needsReassignment && prev && (
                          <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-status-danger">
                            <TriangleAlert className="size-3.5" />
                            {prev.status === "blocked" ? td.reasonBlocked : prev.status === "in_maintenance" ? td.reason : td.wasOn}
                            <span dir="ltr">
                              {prev.plateNumber} {prev.plateLetters}
                            </span>
                            {tr.fromIncident && (
                              <Link href={`/${locale}/incidents/${tr.fromIncident.id}`} className="text-muted-foreground hover:underline">
                                · INC-{tr.fromIncident.number}
                              </Link>
                            )}
                          </p>
                        )}
                      </div>
                      {/* The best route to add it to */}
                      {best ? (
                        <div className="flex min-w-0 flex-1 basis-80 items-center gap-3">
                          <Link href={`/${locale}/vehicles/${best.vehicleId}`} className="shrink-0">
                            <PlateNumber letters={best.vehicle.plateLetters} number={best.vehicle.plateNumber} />
                          </Link>
                          <span className="min-w-0 flex-1 text-sm">
                            <span className="block truncate">{best.vehicle.driver && name(best.vehicle.driver)}</span>
                            <span className="block truncate text-xs text-muted-foreground">{best.reasons.slice(0, 2).map(reason).join(" · ")}</span>
                          </span>
                          <AssignButton tripId={tr.id} vehicleId={best.vehicleId} label={td.assign} primary />
                        </div>
                      ) : (
                        <p className="flex-1 basis-80 text-xs text-muted-foreground">{td.noSuggestion}</p>
                      )}
                    </div>
                    {/* Other routes and the manual picker, only when needed */}
                    <details className="group mt-1">
                      <summary className="flex w-fit cursor-pointer list-none items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
                        <ChevronDown className="size-3.5 transition-transform group-open:rotate-180" />
                        {td.otherOptions}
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
                                <span className="text-xs text-muted-foreground">{sg.reasons.map(reason).join(" · ")}</span>
                              </span>
                              <AssignButton tripId={tr.id} vehicleId={sg.vehicleId} label={td.assign} />
                            </li>
                          ))}
                        </ul>
                      )}
                      <ManualAssign
                        tripId={tr.id}
                        locale={locale}
                        labels={td}
                        reasonLabels={{ reasons: t.compliance.reasons, documentType: t.documentType }}
                        options={tr.manual.map((v) => ({ id: v.id, label: `${v.plateNumber} ${v.plateLetters} · ${name(v.driver)}` }))}
                      />
                    </details>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </>
  );
}
