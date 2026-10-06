import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, CheckCircle2, MessageSquare } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/fleet/page-header";
import { PlateNumber } from "@/components/fleet/plate-number";
import { StatusBadge, driverStatusTone, expiryTone } from "@/components/fleet/status-badge";
import { ScoreBreakdown, ScoreNumber, ScoreTrend, bandTone } from "@/components/drivers/score";
import { listDrivers } from "@/db/queries/fleet";
import { driverScorecards } from "@/db/queries/scoring";
import { fraudVerdicts } from "@/db/queries/ops";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { getInsightsDictionary } from "@/i18n/insights-dictionary";
import { formatDate, formatHijri, formatNumber, formatTime, requestNow } from "@/lib/format";
import { NoAccess } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";
import { canSeeDocument, canView } from "@/lib/auth/permissions";
import { getMonitoringDictionary } from "@/i18n/monitoring-dictionary";

// Driver scorecard (Features.md §4): the score, every point lost, and the
// trips and incidents behind it, so a supervisor can coach with facts.
export default async function DriverPage({ params }: PageProps<"/[lang]/drivers/[id]">) {
  const gate = await pageAccess("drivers", await getLocale());
  if (!gate) return <NoAccess />;
  const { id } = await params;
  const [t, locale, drivers, cards, fraud] = await Promise.all([
    getDictionary(),
    getLocale(),
    listDrivers(),
    driverScorecards(new Date(requestNow())),
    fraudVerdicts(id),
  ]);
  const driver = drivers.find((d) => d.id === id);
  const card = cards.get(id);
  if (!driver || !card) notFound();
  const ts = getInsightsDictionary(locale).score;
  const tdoc = getMonitoringDictionary(locale).driverDocs;
  const role = gate.user.role;
  const canRenew = (type: (typeof driver.documents)[number]["type"]) => canView(role, "compliance") && canSeeDocument(role, type);
  const name = locale === "ar" ? driver.nameAr : driver.nameEn;
  const { evidence } = card;
  const incidents = [
    ...evidence.fuel.map((i) => ({ ...i, type: "fuel_anomaly" as const })),
    ...evidence.safety.map((i) => ({ ...i, type: "driver_issue" as const })),
  ].sort((a, b) => b.openedAt.getTime() - a.openedAt.getTime());

  return (
    <>
      <Link href={`/${locale}/drivers`} className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft className="size-4 rtl:rotate-180" />
        {ts.back}
      </Link>
      <PageHeader title={name} description={`${locale === "ar" ? driver.branch.nameAr : driver.branch.nameEn} · ${t.languages[driver.language]}`}>
        <Link
          href={`/${locale}/messages/${driver.id}`}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-sm font-medium hover:bg-muted"
        >
          <MessageSquare className="size-4" />
          {ts.message}
        </Link>
      </PageHeader>

      <div className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        <StatusBadge tone={driverStatusTone[driver.status]}>{t.driverStatus[driver.status]}</StatusBadge>
        {/* Fraud is recorded on the driver (docs/ux/fuel.md); the checks are on Fuel. */}
        {fraud.length > 0 && <StatusBadge tone="danger">{fill(t.fuel.driverFraud, { n: formatNumber(fraud.length, locale) })}</StatusBadge>}
        <span>
          <span className="text-muted-foreground">{ts.phone}: </span>
          <span dir="ltr">{driver.phone}</span>
        </span>
        <span className="flex items-center gap-2">
          <span className="text-muted-foreground">{ts.vehicle}:</span>
          {driver.vehicle ? (
            <Link href={`/${locale}/vehicles/${driver.vehicle.id}`}>
              <PlateNumber letters={driver.vehicle.plateLetters} number={driver.vehicle.plateNumber} />
            </Link>
          ) : (
            "—"
          )}
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>{ts.column}</CardTitle>
            <CardDescription>{ts.window}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="mb-6 flex flex-wrap items-end gap-3">
              <ScoreNumber score={card.current} locale={locale} className="text-5xl leading-none" />
              <span className="pb-1 text-sm text-muted-foreground">/ {formatNumber(100, locale)}</span>
              <StatusBadge tone={bandTone[card.current.band]} className="mb-1">
                {ts.band[card.current.band]}
              </StatusBadge>
              <span className="mb-1 flex items-center gap-1 text-xs text-muted-foreground">
                <ScoreTrend current={card.current.score} previous={card.previous.score} ts={ts} locale={locale} />
                {card.current.score > card.previous.score
                  ? fill(ts.up, { n: formatNumber(card.current.score - card.previous.score, locale) })
                  : card.current.score < card.previous.score
                    ? fill(ts.down, { n: formatNumber(card.previous.score - card.current.score, locale) })
                    : ts.same}
              </span>
            </div>
            <ScoreBreakdown score={card.current} ts={ts} locale={locale} />
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>{ts.howTitle}</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">{ts.howBody}</CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{ts.vehicleIncidents}</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {incidents.length === 0 ? (
                <p className="flex items-center gap-2 px-4 pb-4 text-sm text-muted-foreground">
                  <CheckCircle2 className="size-4 text-status-ok" />
                  {ts.noIncidents}
                </p>
              ) : (
                <ul className="divide-y border-t">
                  {incidents.map((i) => (
                    <li key={i.id}>
                      <Link href={`/${locale}/incidents/${i.id}`} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm hover:bg-muted/40">
                        <span>
                          <span dir="ltr" className="font-medium">
                            INC-{i.number}
                          </span>{" "}
                          · {t.alertType[i.type]}
                        </span>
                        <span className="text-xs text-muted-foreground">{formatDate(i.openedAt, locale)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{ts.lateTrips}</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {evidence.lateTrips.length === 0 ? (
                <p className="flex items-center gap-2 px-4 pb-4 text-sm text-muted-foreground">
                  <CheckCircle2 className="size-4 text-status-ok" />
                  {ts.noLate}
                </p>
              ) : (
                <ul className="divide-y border-t">
                  {evidence.lateTrips.slice(0, 10).map((trip) => (
                    <li key={trip.id} className="px-4 py-2.5 text-sm">
                      <div className="flex justify-between gap-3">
                        <span>
                          <span dir="ltr" className="font-medium">
                            SH-{trip.number}
                          </span>{" "}
                          · {locale === "ar" ? trip.customerAr : trip.customerEn}
                        </span>
                        <span className="text-xs text-muted-foreground">{formatDate(trip.windowEnd, locale)}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {trip.status === "failed" || !trip.deliveredAt
                          ? ts.failed
                          : fill(ts.deliveredLate, { time: formatTime(trip.deliveredAt, locale), end: formatTime(trip.windowEnd, locale) })}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card className="mt-6" data-testid="driver-docs">
        <CardHeader>
          <CardTitle>{tdoc.title}</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {driver.documents.length === 0 ? (
            <p className="px-4 pb-4 text-sm text-muted-foreground">{tdoc.empty}</p>
          ) : (
            <ul className="divide-y border-t">
              {driver.documents.map((d) => (
                <li key={d.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm">
                  <span className="min-w-40 font-medium">{t.documentType[d.type]}</span>
                  <span dir="ltr" className="font-mono text-xs text-muted-foreground">
                    {d.number}
                  </span>
                  <span className="text-muted-foreground">
                    {tdoc.expires}: {formatDate(d.expiresAt, locale)} · {formatHijri(d.expiresAt, locale)}
                  </span>
                  <span className="ms-auto flex items-center gap-3">
                    <StatusBadge tone={expiryTone[d.status]}>{t.expiry[d.status]}</StatusBadge>
                    {d.status !== "valid" && canRenew(d.type) && (
                      <Link href={`/${locale}/compliance/documents/${d.id}`} className="text-sm underline underline-offset-2" data-testid="driver-doc-renew">
                        {tdoc.renew}
                      </Link>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </>
  );
}
