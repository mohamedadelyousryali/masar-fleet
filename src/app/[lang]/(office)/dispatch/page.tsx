import Link from "next/link";
import { Ban, CheckCircle2, TriangleAlert } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/fleet/page-header";
import { PlateNumber } from "@/components/fleet/plate-number";
import { StatusBadge, tripTone } from "@/components/fleet/status-badge";
import { AssignButton } from "@/components/dispatch/assign-button";
import { ManualAssign } from "@/components/dispatch/manual-assign";
import { describeBlockReason } from "@/components/compliance/describe";
import { getDispatch } from "@/db/queries/ops";
import { WINDOWS_H, riyadhDayStart } from "@/domain/dispatch/day-plan";
import type { Reason } from "@/domain/dispatch/suggest";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { getCurrentUser } from "@/lib/session";
import { formatNumber, formatTime, requestNow } from "@/lib/format";
import { cn } from "@/lib/utils";
import { NoAccess } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";
import { branchOptions } from "@/db/queries/branches";

export default async function DispatchPage({ searchParams }: PageProps<"/[lang]/dispatch">) {
  const gate = await pageAccess("dispatch", await getLocale());
  if (!gate) return <NoAccess />;
  const sp = await searchParams;
  const [t, locale, user, data] = await Promise.all([getDictionary(), getLocale(), getCurrentUser(), getDispatch()]);
  // Branches come from the database, so one added in Settings shows up here too.
  const branchOpts = await branchOptions(locale);
  const branchLabel = (id: string) => branchOpts.find((b) => b.value === id)?.label ?? id;
  const td = t.dispatch;
  const n = (x: number) => formatNumber(x, locale);
  const branch = typeof sp.branch === "string" ? sp.branch : user?.branchId ?? "ruh";
  const name = (x: { nameAr: string; nameEn: string }) => (locale === "ar" ? x.nameAr : x.nameEn);
  const reason = (r: Reason) => {
    const tpl = td.reasons[r.kind];
    return fill(tpl, {
      km: "km" in r ? n(r.km) : "",
      count: "count" in r ? n(r.count) : "",
      kg: "spareKg" in r ? n(r.spareKg) : "",
      n: "trips" in r ? n(r.trips) : "",
    });
  };
  const window = (a: Date, b: Date) => `${formatTime(a, locale)} – ${formatTime(b, locale)}`;
  const boardVehicles = data.vehicles.filter((v) => v.branchId === branch);
  const day = riyadhDayStart(new Date(requestNow()));
  const now = requestNow();
  const reasonLabels = { reasons: t.compliance.reasons, documentType: t.documentType };
  const blockedHere = boardVehicles.filter((v) => v.blockReasons.length > 0);

  type Pending = (typeof data.needsReassignment)[number] | (typeof data.queue)[number];
  const TripCard = ({ trip, urgent }: { trip: Pending; urgent: boolean }) => (
    <li className={cn("rounded-xl border p-4", urgent && "border-status-danger/40 bg-status-danger/5")}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-medium">
            <span dir="ltr">TR-{trip.number}</span> · {locale === "ar" ? trip.customerAr : trip.customerEn}
          </p>
          <p className="text-sm text-muted-foreground">
            {trip.place && name(trip.place)} · {window(trip.windowStart, trip.windowEnd)} · {fill(td.weight, { kg: n(trip.weightKg) })}
          </p>
          {"previousVehicle" in trip && trip.previousVehicle && (
            <p className="mt-1 flex items-center gap-1.5 text-xs text-status-danger">
              <TriangleAlert className="size-3.5" />
              {trip.previousVehicle.status === "blocked" ? td.reasonBlocked : td.reason} ·
              <PlateNumber letters={trip.previousVehicle.plateLetters} number={trip.previousVehicle.plateNumber} className="scale-90" />
            </p>
          )}
          {"fromIncident" in trip && trip.fromIncident && (
            <Link href={`/${locale}/incidents/${trip.fromIncident.id}`} className="mt-1 block text-xs text-muted-foreground hover:underline">
              {fill(t.incidents.openedFrom, { n: `INC-${trip.fromIncident.number}` })}
            </Link>
          )}
        </div>
      </div>
      <p className="mt-3 mb-2 text-xs font-medium text-muted-foreground">{td.suggestions}</p>
      {trip.suggestions.length === 0 ? (
        <p className="text-sm text-muted-foreground">{td.noSuggestion}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {trip.suggestions.map((sg, idx) => (
            <li key={sg.vehicleId} className="flex flex-wrap items-center gap-3 rounded-lg bg-muted/50 p-2">
              <span className="text-xs font-semibold text-muted-foreground tabular-nums">{n(idx + 1)}</span>
              <PlateNumber letters={sg.vehicle.plateLetters} number={sg.vehicle.plateNumber} />
              <span className="min-w-0 flex-1 text-sm">
                <span className="block">
                  {sg.vehicle.driver && name(sg.vehicle.driver)} · {sg.vehicle.make} {sg.vehicle.model}
                </span>
                {/* Why this vehicle: the reasons behind the rank, never a black box */}
                <span className="text-xs text-muted-foreground">{sg.reasons.map(reason).join(" · ")}</span>
              </span>
              <AssignButton tripId={trip.id} vehicleId={sg.vehicleId} label={td.assign} primary={idx === 0} />
            </li>
          ))}
        </ul>
      )}
      <ManualAssign
        tripId={trip.id}
        locale={locale}
        labels={td}
        reasonLabels={reasonLabels}
        options={data.vehicles
          .filter((v) => v.branchId === trip.branchId && v.driver && v.id !== ("previousVehicleId" in trip ? trip.previousVehicleId : null))
          .map((v) => ({ id: v.id, blocked: v.blockReasons.length > 0, label: `${v.plateNumber} ${v.plateLetters} · ${name(v.driver!)}` }))}
      />
    </li>
  );

  return (
    <>
      <PageHeader title={td.title} description={td.subtitle} />

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {td.needsReassignment}
              {data.needsReassignment.length > 0 && (
                <span className="rounded-full bg-status-danger px-2 text-xs text-white tabular-nums">{n(data.needsReassignment.length)}</span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.needsReassignment.length === 0 ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <CheckCircle2 className="size-4 text-status-ok" />
                {td.none}
              </p>
            ) : (
              <ul className="flex flex-col gap-3">
                {data.needsReassignment.map((tr) => (
                  <TripCard key={tr.id} trip={tr} urgent />
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{td.queue}</CardTitle>
          </CardHeader>
          <CardContent>
            {data.queue.length === 0 ? (
              <p className="text-sm text-muted-foreground">{td.none}</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {data.queue.map((tr) => (
                  <TripCard key={tr.id} trip={tr} urgent={false} />
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Block rules (P5): who can't take trips in this branch, and why */}
      {blockedHere.length > 0 && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Ban className="size-4 text-status-danger" />
              {td.blocked} · {branchLabel(branch)}
            </CardTitle>
            <p className="text-xs text-muted-foreground">{td.blockedHint}</p>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-2">
              {blockedHere.map((v) => (
                <li key={v.id} className="flex flex-wrap items-center gap-3 text-sm">
                  <Link href={`/${locale}/vehicles/${v.id}`}>
                    <PlateNumber letters={v.plateLetters} number={v.plateNumber} />
                  </Link>
                  <span className="text-status-danger">{v.blockReasons.map((r) => describeBlockReason(r, reasonLabels, locale)).join(" · ")}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* The day at a glance: vehicles × delivery windows */}
      <Card className="mt-6">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle>{td.board}</CardTitle>
          <div className="flex gap-1">
            {branchOpts.map(({ value: b, label }) => (
              <Link
                key={b}
                href={`?branch=${b}`}
                className={cn("rounded-full border px-3 py-1 text-xs", b === branch ? "border-foreground bg-foreground text-background" : "hover:bg-muted")}
              >
                {label}
              </Link>
            ))}
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="border-b text-muted-foreground">
              <tr className="[&>th]:px-3 [&>th]:py-2 [&>th]:text-start [&>th]:font-medium">
                <th>{t.vehicles.vehicle}</th>
                {WINDOWS_H.map(([a, b]) => {
                  const start = new Date(day.getTime() + a * 3_600_000);
                  const end = new Date(day.getTime() + b * 3_600_000);
                  const current = now >= start.getTime() && now < end.getTime();
                  return (
                    <th key={a} className={cn(current && "text-foreground")}>
                      {window(start, end)}
                      {current && <span className="ms-1 rounded bg-primary px-1 text-[10px] text-primary-foreground">{td.now}</span>}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y">
              {boardVehicles.map((v) => (
                <tr key={v.id} className="[&>td]:px-3 [&>td]:py-2">
                  <td className="whitespace-nowrap">
                    <PlateNumber letters={v.plateLetters} number={v.plateNumber} />
                    <span className="ms-2 text-xs text-muted-foreground">{v.driver ? name(v.driver) : "—"}</span>
                    {v.blockReasons.length > 0 && (
                      <StatusBadge tone="danger" className="ms-2">
                        {t.vehicleStatus.blocked}
                      </StatusBadge>
                    )}
                  </td>
                  {WINDOWS_H.map(([a]) => {
                    const slotStart = day.getTime() + a * 3_600_000;
                    const trip = data.trips.find((tr) => tr.vehicleId === v.id && tr.windowStart.getTime() <= slotStart + 60_000 && tr.windowEnd.getTime() > slotStart);
                    return (
                      <td key={a}>
                        {trip ? (
                          <span className="flex flex-col gap-1">
                            <span className="truncate text-xs">{locale === "ar" ? trip.customerAr : trip.customerEn}</span>
                            <StatusBadge tone={tripTone[trip.status]}>{t.tripStatus[trip.status]}</StatusBadge>
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </>
  );
}

