import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, CircleCheck, Gauge, MapPin, TriangleAlert, Wrench } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PlateNumber } from "@/components/fleet/plate-number";
import { StatusBadge } from "@/components/fleet/status-badge";
import { VerdictForm } from "@/components/fuel/verdict-form";
import { describeFlag } from "@/components/incidents/describe";
import { getFuelEvidence } from "@/db/queries/ops";
import { LOCATION_TOLERANCE_M } from "@/domain/fuel/anomaly";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { formatDate, formatNumber, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { NoAccess } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";

// Everything needed to decide "theft or fault?" on one screen (D11).
export default async function FuelInvestigation({ params }: PageProps<"/[lang]/fuel/[incidentId]">) {
  const gate = await pageAccess("fuel", await getLocale());
  if (!gate) return <NoAccess />;
  const { incidentId } = await params;
  const [t, locale, ev] = await Promise.all([getDictionary(), getLocale(), getFuelEvidence(incidentId)]);
  if (!ev || !ev.tx) notFound();
  const { incident, tx, flags, distanceM, faultCodes, suggested, recent } = ev;
  const v = incident.vehicle;
  const tf = t.fuel;
  const n = (x: number) => formatNumber(x, locale);
  const consumption = flags.find((f) => f.kind === "high_consumption");
  const decided = incident.investigation?.verdict ?? null;
  const locationOk = distanceM !== null && distanceM <= LOCATION_TOLERANCE_M;

  return (
    <>
      <Link
        href={`/${locale}/incidents/${incident.incident.id}`}
        className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="size-4 rtl:rotate-180" />
        {incident.investigation ? (
          fill(t.incidents.openedFrom, { n: `INC-${incident.incident.number}` })
        ) : (
          <span dir="ltr">INC-{incident.incident.number}</span>
        )}
      </Link>
      <header className="mb-6 flex flex-wrap items-center gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">{tf.investigation}</h1>
        <PlateNumber letters={v.plateLetters} number={v.plateNumber} />
        <span className="text-sm text-muted-foreground">
          {v.make} {v.model}
        </span>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="grid gap-4 sm:grid-cols-2">
          {/* 1. The fill-up itself */}
          <Evidence icon={Gauge} title={tf.theFill} tone={flags.some((f) => f.kind === "over_tank") ? "bad" : "neutral"}>
            <p className="text-2xl font-semibold tabular-nums">
              {n(Math.round(tx.liters))} <span className="text-sm font-normal">{tf.liters}</span>
            </p>
            <p className="text-sm text-muted-foreground">
              {tf.tank}: {n(v.tankLiters)} {tf.liters}
            </p>
            <p className="mt-2 text-sm">
              {locale === "ar" ? tx.stationNameAr : tx.stationNameEn} · {formatDate(tx.at, locale)} {formatTime(tx.at, locale)}
            </p>
          </Evidence>

          {/* 2. Was the vehicle actually there? */}
          <Evidence icon={MapPin} title={tf.location} tone={locationOk ? "good" : "bad"}>
            <p className="text-sm">
              {locationOk
                ? fill(tf.locationOk, { m: n(distanceM ?? 0) })
                : fill(tf.locationBad, { km: n(+((distanceM ?? 0) / 1000).toFixed(1)) })}
            </p>
          </Evidence>

          {/* 3. Consumption vs this vehicle's own normal */}
          <Evidence icon={TriangleAlert} title={tf.consumption} tone={consumption ? "bad" : "good"}>
            {consumption && consumption.kind === "high_consumption" ? (
              <>
                <p className="text-2xl font-semibold text-status-danger tabular-nums">{fill(tf.over, { pct: n(consumption.overPct) })}</p>
                <p className="text-sm text-muted-foreground">{tf.recentVsBaseline}</p>
                <div className="mt-3 flex items-end gap-3 text-xs">
                  <Bar label={n(consumption.baselineL100)} value={consumption.baselineL100} max={consumption.recentL100} muted />
                  <Bar label={n(consumption.recentL100)} value={consumption.recentL100} max={consumption.recentL100} />
                  <span className="text-muted-foreground">{tf.l100}</span>
                </div>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">{t.verdict.ok}</p>
            )}
          </Evidence>

          {/* 4. Engine fault codes around the same time */}
          <Evidence icon={Wrench} title={tf.faultCodes} tone={faultCodes.length ? "bad" : "neutral"}>
            {faultCodes.length ? (
              faultCodes.map((a) => {
                const d = a.data as { code: string; descriptionAr: string; descriptionEn: string };
                return (
                  <p key={a.id} className="text-sm">
                    <span className="font-mono font-medium" dir="ltr">
                      {d.code}
                    </span>{" "}
                    · {locale === "ar" ? d.descriptionAr : d.descriptionEn}
                  </p>
                );
              })
            ) : (
              <p className="text-sm text-muted-foreground">{tf.noFault}</p>
            )}
          </Evidence>

          <Card className="sm:col-span-2">
            <CardHeader>
              <CardTitle>{tf.history}</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <table className="w-full text-sm">
                <tbody className="divide-y">
                  {recent.map((r) => (
                    <tr key={r.id} className={cn("[&>td]:px-4 [&>td]:py-2", r.id === tx.id && "bg-status-warn/10")}>
                      <td className="whitespace-nowrap">{formatDate(r.at, locale)}</td>
                      <td>{locale === "ar" ? r.stationNameAr : r.stationNameEn}</td>
                      <td className="text-end tabular-nums">
                        {n(Math.round(r.liters))} {tf.liters}
                      </td>
                      <td className="text-end text-muted-foreground tabular-nums">
                        {n(r.odometerKm)} {t.vehicles.km}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>

        <Card className="self-start">
          <CardHeader>
            <CardTitle>{tf.verdictTitle}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {flags.length > 0 && (
              <ul className="list-inside list-disc text-sm text-muted-foreground">
                {flags.map((f) => (
                  <li key={f.kind}>{describeFlag(f, t, locale)}</li>
                ))}
              </ul>
            )}
            {decided ? (
              <div className="flex flex-col gap-2 text-sm">
                <StatusBadge tone={decided === "fraud" ? "danger" : "info"}>{fill(tf.decided, { verdict: t.verdict[decided] })}</StatusBadge>
                {decided === "mechanical" && gate.canAct && (
                  <Link
                    href={`/${locale}/maintenance/new?vehicle=${v.id}&incident=${incident.incident.id}`}
                    className="rounded-lg bg-primary px-3 py-2 text-center font-medium text-primary-foreground"
                  >
                    {t.incidents.createWorkOrder}
                  </Link>
                )}
                {decided === "fraud" && <p className="text-muted-foreground">{tf.nextFraud}</p>}
              </div>
            ) : !gate.canAct ? (
              // Finance sees the evidence; the verdict is Ops' call.
              <p className="text-sm text-muted-foreground">{t.access.viewOnly}</p>
            ) : (
              <VerdictForm
                incidentId={incident.incident.id}
                suggested={suggested}
                current={decided}
                labels={{
                  verdict: t.verdict,
                  hint: t.verdictHint,
                  note: tf.notePlaceholder,
                  decide: tf.decide,
                  suggestedTag: locale === "ar" ? "مقترح" : "Suggested",
                }}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function Evidence({
  icon: Icon,
  title,
  tone,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  tone: "good" | "bad" | "neutral";
  children: React.ReactNode;
}) {
  const Mark = tone === "good" ? CircleCheck : tone === "bad" ? TriangleAlert : null;
  return (
    <Card className={cn(tone === "bad" && "ring-status-danger/30", tone === "good" && "ring-status-ok/30")}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Icon className="size-4 text-muted-foreground" />
          {title}
          {Mark && <Mark className={cn("ms-auto size-4", tone === "good" ? "text-status-ok" : "text-status-danger")} />}
        </CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function Bar({ label, value, max, muted }: { label: string; value: number; max: number; muted?: boolean }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="tabular-nums">{label}</span>
      <span className={cn("w-8 rounded-t", muted ? "bg-muted-foreground/30" : "bg-status-danger")} style={{ height: `${(value / max) * 64}px` }} />
    </div>
  );
}
