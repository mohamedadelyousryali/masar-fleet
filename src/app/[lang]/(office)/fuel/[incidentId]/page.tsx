import Link from "next/link";
import { PageHeader } from "@/components/fleet/page-header";
import { notFound } from "next/navigation";
import { Gauge, MapPin, MessageSquare, TriangleAlert, User, Wrench } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PlateNumber } from "@/components/fleet/plate-number";
import { StatusBadge } from "@/components/fleet/status-badge";
import { VerdictForm } from "@/components/fuel/verdict-form";
import { AskDriverButton, ConfirmWorkOrderButton, DriverAnswerForm } from "@/components/fuel/check-actions";
import { FillMap } from "@/components/fuel/fill-map";
import { describeFlag } from "@/components/incidents/describe";
import { getFuelEvidence } from "@/db/queries/ops";
import type { FuelVerdict } from "@/db/schema";
import { FUEL_REVISE_DAYS } from "@/server/operations";
import { LOCATION_TOLERANCE_M, hasGps } from "@/domain/fuel/anomaly";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { formatDate, formatNumber, formatTime, requestNow } from "@/lib/format";
import { cn } from "@/lib/utils";
import { NoAccess } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";

const VERDICT_TONE: Record<FuelVerdict, "danger" | "warn" | "info" | "ok"> = {
  fraud: "danger",
  mechanical: "warn",
  behavior: "warn",
  data_error: "info",
  ok: "ok",
};

// Check page (docs/ux/fuel.md): what looked wrong, the evidence, the driver
// heard, and the verdict with what it will do, on one screen.
export default async function FuelCheckPage({ params }: PageProps<"/[lang]/fuel/[incidentId]">) {
  const gate = await pageAccess("fuel", await getLocale());
  if (!gate) return <NoAccess />;
  const { incidentId } = await params;
  const [t, locale, ev] = await Promise.all([getDictionary(), getLocale(), getFuelEvidence(incidentId)]);
  if (!ev || !ev.tx) notFound();
  const { incident, check, tx, flags, distanceM, faultCodes, suggested, recent, driver, onRoute, pastFraud, question, warning, report, workOrder } = ev;
  const v = incident.vehicle;
  const tf = t.fuel;
  const tc = tf.check;
  const n = (x: number) => formatNumber(x, locale);
  const name = (x: { nameAr: string; nameEn: string }) => (locale === "ar" ? x.nameAr : x.nameEn);
  const when = (d: Date) => `${formatDate(d, locale)} ${formatTime(d, locale)}`;
  const now = requestNow();
  const decided = check?.verdict ?? null;
  const gps = hasGps(tx);
  const locationOk = distanceM !== null && distanceM <= LOCATION_TOLERANCE_M;
  const consumption = flags.find((f) => f.kind === "high_consumption");
  const normal = consumption?.kind === "high_consumption" ? consumption.baselineL100 : null;
  const reviseUntil = check?.firstDecidedAt ? new Date(check.firstDecidedAt.getTime() + FUEL_REVISE_DAYS * 86_400_000) : null;
  const locked = !!reviseUntil && reviseUntil.getTime() < now;
  const decider = incident.users.find((u) => u.id === check?.decidedByUserId);
  const heard = !!check?.driverAnswer;
  const askLabels = { placeholder: tc.answerHint, save: tc.saveAnswer, edit: tc.editAnswer, cancel: tc.cancel };

  return (
    <>
      <PageHeader title={`FC-${incident.incident.number}`} parent={{ label: tf.title, href: `/${locale}/fuel` }} ownHeading />
      <header className="mb-6 flex flex-wrap items-center gap-4">
        <h1 className="text-2xl font-semibold tracking-tight" dir="ltr">
          FC-{incident.incident.number}
        </h1>
        <PlateNumber letters={v.plateLetters} number={v.plateNumber} />
        <span className="text-sm text-muted-foreground">
          {v.make} {v.model}
        </span>
        {decided ? (
          <StatusBadge tone={VERDICT_TONE[decided]}>{t.verdict[decided]}</StatusBadge>
        ) : (
          <StatusBadge tone="warn">{tf.waiting}</StatusBadge>
        )}
      </header>

      {/* 1. What looked wrong, big. */}
      <Card className="mb-6">
        <CardContent className="flex flex-wrap gap-x-10 gap-y-4">
          {flags.map((f) => (
            <div key={f.kind}>
              <p className="flex items-center gap-1.5 text-xs font-medium text-warning-text">
                <TriangleAlert className="size-3.5" />
                {tf.rules[f.kind]}
              </p>
              <p className="text-xl font-semibold tabular-nums">{describeFlag(f, t, locale)}</p>
            </div>
          ))}
          {flags.length === 0 && <p className="text-sm text-muted-foreground">{t.verdict.ok}</p>}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        {/* 2. Evidence */}
        <div className="flex min-w-0 flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Card className={cn("gap-0 overflow-hidden py-0", gps && !locationOk && "ring-danger/30")}>
              <div className="h-56">
                <FillMap
                  locale={locale}
                  station={{ lat: tx.stationLat, lng: tx.stationLng }}
                  truck={gps ? { lat: tx.vehicleLat!, lng: tx.vehicleLng! } : null}
                  labels={{ station: `${tc.mapStation}: ${name({ nameAr: tx.stationNameAr, nameEn: tx.stationNameEn })}`, truck: tc.mapTruck }}
                />
              </div>
              <p className={cn("flex items-center gap-2 px-4 py-3 text-sm", gps ? !locationOk && "text-danger" : "text-muted-foreground")}>
                <MapPin className="size-4 shrink-0" />
                {!gps
                  ? tf.state.noGpsHint
                  : locationOk
                  ? fill(tf.locationOk, { m: n(Math.round(distanceM ?? 0)) })
                  : fill(tf.locationBad, { km: n(+((distanceM ?? 0) / 1000).toFixed(1)) })}
              </p>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Gauge className="size-4 text-muted-foreground" />
                  {tc.fill}
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3 text-sm">
                <p>
                  <span className={cn("text-2xl font-semibold tabular-nums", flags.some((f) => f.kind === "over_tank") && "text-danger")}>
                    {n(Math.round(tx.liters))}
                  </span>{" "}
                  {tf.liters}
                  <span className="text-muted-foreground">
                    {" "}
                    / {tf.tank} {n(v.tankLiters)}
                  </span>
                </p>
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
                  <dt className="text-muted-foreground">{tc.amount}</dt>
                  <dd className="tabular-nums">
                    {n(Math.round(tx.amountSar))} {tf.sar}
                  </dd>
                  {tx.vatSar != null && (
                    <>
                      <dt className="text-muted-foreground">{tc.vat}</dt>
                      <dd className="tabular-nums">
                        {n(tx.vatSar)} {tf.sar}
                      </dd>
                    </>
                  )}
                  <dt className="text-muted-foreground">{tc.fuelType}</dt>
                  <dd className={cn(flags.some((f) => f.kind === "wrong_fuel") && "text-danger")}>
                    {tf.fuelTypes[tx.fuelType ?? v.fuelType]}
                    {tx.hasReceipt && <span className="text-muted-foreground"> · {tc.receipt}</span>}
                  </dd>
                  <dt className="text-muted-foreground">{tf.station}</dt>
                  <dd>{name({ nameAr: tx.stationNameAr, nameEn: tx.stationNameEn })}</dd>
                  <dt className="text-muted-foreground">{tf.when}</dt>
                  <dd className="tabular-nums">{when(tx.at)}</dd>
                  <dt className="text-muted-foreground">{tc.odometer}</dt>
                  <dd className="tabular-nums">
                    {n(tx.odometerKm)} {t.vehicles.km}
                  </dd>
                </dl>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex flex-wrap items-baseline justify-between gap-2">
                {tc.consumption}
                {normal !== null && <span className="text-sm font-normal text-muted-foreground">{fill(tc.normal, { n: n(normal) })}</span>}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <table className="w-full text-sm">
                <tbody className="divide-y divide-border-subtle">
                  {recent.map((r) => (
                    <tr key={r.id} className={cn("[&>td]:px-4 [&>td]:py-3", r.id === tx.id && "bg-warning/10 font-medium")}>
                      <td className="whitespace-nowrap tabular-nums">{formatDate(r.at, locale)}</td>
                      <td className="max-w-48 truncate">{name({ nameAr: r.stationNameAr, nameEn: r.stationNameEn })}</td>
                      <td className="text-end tabular-nums">
                        {n(Math.round(r.liters))} {tf.liters}
                      </td>
                      <td
                        className={cn(
                          "text-end whitespace-nowrap tabular-nums",
                          normal !== null && r.l100 !== null && r.l100 > normal * 1.25 && "text-danger"
                        )}
                      >
                        {r.l100 !== null ? `${n(r.l100)} ${tf.l100}` : "—"}
                      </td>
                      <td className="text-end whitespace-nowrap text-muted-foreground tabular-nums">
                        {n(r.odometerKm)} {t.vehicles.km}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="size-4 text-muted-foreground" />
                {tc.driver}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 text-sm">
              {driver ? (
                <div className="flex flex-wrap items-center gap-3">
                  <Link prefetch={false} href={`/${locale}/drivers/${driver.id}`} className="font-medium hover:underline">
                    {name(driver)}
                  </Link>
                  <span dir="ltr" className="text-muted-foreground">
                    {driver.phone}
                  </span>
                  {pastFraud.length > 0 ? (
                    <StatusBadge tone="danger">{fill(tc.pastFraud, { n: n(pastFraud.length) })}</StatusBadge>
                  ) : (
                    <span className="text-muted-foreground">{tc.noPastFraud}</span>
                  )}
                </div>
              ) : (
                <p className="text-muted-foreground">{tc.noDriver}</p>
              )}
              <div>
                <p className="mb-1 text-xs text-muted-foreground">{tc.onRoute}</p>
                {onRoute.length ? (
                  <ul className="flex flex-col gap-1">
                    {onRoute.map((r) => (
                      <li key={r.id} className="flex gap-2">
                        <Link prefetch={false} href={`/${locale}/shipments/${r.id}`} dir="ltr" className="font-medium hover:underline">
                          SH-{r.number}
                        </Link>
                        <span className="truncate">{locale === "ar" ? r.customerAr : r.customerEn}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-muted-foreground">{tc.noShipments}</p>
                )}
              </div>
            </CardContent>
          </Card>

          {faultCodes.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Wrench className="size-4 text-muted-foreground" />
                  {tf.faultCodes}
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-1">
                {faultCodes.map((a) => {
                  const d = a.data as { code: string; descriptionAr: string; descriptionEn: string };
                  return (
                    <p key={a.id} className="text-sm">
                      <span className="font-mono font-medium" dir="ltr">
                        {d.code}
                      </span>{" "}
                      · {locale === "ar" ? d.descriptionAr : d.descriptionEn}
                    </p>
                  );
                })}
              </CardContent>
            </Card>
          )}
        </div>

        <div className="flex flex-col gap-4 self-start">
          {/* The driver heard: needed before fraud. */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="size-4 text-muted-foreground" />
                {tc.answer}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 text-sm">
              {check?.askedAt ? (
                <p className="text-muted-foreground">
                  {fill(tc.asked, { when: when(check.askedAt) })} ·{" "}
                  {question?.acknowledgedAt ? fill(tc.seen, { when: formatTime(question.acknowledgedAt, locale) }) : tc.notSeen}
                </p>
              ) : (
                <p className="text-muted-foreground">{driver ? tc.askHint : tc.noDriver}</p>
              )}
              {gate.canAct && driver && (
                <>
                  {check?.askedAt || check?.driverAnswer ? (
                    <DriverAnswerForm incidentId={incidentId} answer={check?.driverAnswer ?? null} labels={askLabels} />
                  ) : null}
                  {!check?.driverAnswer && (
                    <div>
                      <AskDriverButton incidentId={incidentId} label={check?.askedAt ? tc.askAgain : tc.ask} variant={check?.askedAt ? "outline" : "default"} />
                    </div>
                  )}
                </>
              )}
              {!gate.canAct && <p className="whitespace-pre-wrap">{check?.driverAnswer ?? tc.notAsked}</p>}
            </CardContent>
          </Card>

          {/* 3. Verdict */}
          <Card>
            <CardHeader>
              <CardTitle>{tf.verdictTitle}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 text-sm">
              {decided && check && (
                <div className="flex flex-col gap-1">
                  <StatusBadge tone={VERDICT_TONE[decided]} className="self-start">
                    {t.verdict[decided]}
                  </StatusBadge>
                  {check.decidedAt && (
                    <p className="text-xs text-muted-foreground">
                      {fill(tc.decidedBy, { actor: decider ? name(decider) : "—", when: when(check.decidedAt) })}
                    </p>
                  )}
                  {check.note && <p className="rounded-lg bg-muted px-3 py-2 whitespace-pre-wrap">{check.note}</p>}
                </div>
              )}

              {decided === "mechanical" && !workOrder && !report && gate.canAct && (
                <div className="flex flex-col gap-2 rounded-lg border border-dashed p-3">
                  <p>{tc.woPrepared}</p>
                  <ConfirmWorkOrderButton incidentId={incidentId} label={tc.confirmWo} />
                </div>
              )}

              {!gate.canAct ? (
                !decided && <p className="text-muted-foreground">{t.access.viewOnly}</p>
              ) : locked ? (
                <p className="text-muted-foreground">{tc.locked}</p>
              ) : (
                <>
                  {decided && reviseUntil && <p className="text-xs text-muted-foreground">{fill(tc.reviseUntil, { date: formatDate(reviseUntil, locale) })}</p>}
                  <VerdictForm
                    key={decided ?? "new"}
                    incidentId={incidentId}
                    suggested={suggested}
                    current={decided}
                    heard={heard}
                    fixes={{
                      tankLiters: flags.some((f) => f.kind === "over_tank") ? v.tankLiters : null,
                      station: gps && flags.some((f) => f.kind === "location_mismatch"),
                    }}
                    labels={{
                      verdict: t.verdict,
                      hint: t.verdictHint,
                      effect: tc.effect,
                      errors: tc.errors,
                      noteRequired: tc.noteRequired,
                      noteOptional: tc.noteOptional,
                      fraudNeedsAnswer: tc.fraudNeedsAnswer,
                      decide: tf.decide,
                      revise: tc.revise,
                      cancel: tc.cancel,
                      suggestedTag: tc.suggestedTag,
                      fix: tc.fix,
                    }}
                  />
                </>
              )}
            </CardContent>
          </Card>

          {/* 4. Links */}
          <Card>
            <CardContent className="flex flex-col gap-2 text-sm">
              <Link prefetch={false} href={`/${locale}/incidents/${incidentId}`} className="flex justify-between gap-2 hover:underline">
                <span className="text-muted-foreground">{tc.fromIncident}</span>
                <span dir="ltr">INC-{incident.incident.number}</span>
              </Link>
              {workOrder && (
                <Link prefetch={false} href={`/${locale}/maintenance?wo=${workOrder.id}`} className="flex justify-between gap-2 hover:underline">
                  <span className="text-muted-foreground">{tc.workOrder}</span>
                  <span dir="ltr">WO-{workOrder.number}</span>
                </Link>
              )}
              {report && !workOrder && (
                <Link prefetch={false} href={`/${locale}/maintenance`} className="flex justify-between gap-2 hover:underline" data-testid="fuel-reported">
                  <span className="text-muted-foreground">{tc.workOrder}</span>
                  <span>{tc.reported}</span>
                </Link>
              )}
              {warning && driver && (
                <Link prefetch={false} href={`/${locale}/messages/${driver.id}`} className="flex justify-between gap-2 hover:underline">
                  <span className="text-muted-foreground">{tc.warningSent}</span>
                  <span>{formatDate(warning.createdAt, locale)}</span>
                </Link>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
