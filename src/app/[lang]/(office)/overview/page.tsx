import Link from "next/link";
import { CircleDollarSign, Fuel, Gauge, ShieldCheck, Siren, Truck, Wrench, type LucideIcon, PackageCheck, Timer } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Figure } from "@/components/ui/figure";
import { PageHeader } from "@/components/fleet/page-header";
import { PlateNumber } from "@/components/fleet/plate-number";
import { NoAccess } from "@/components/fleet/no-access";
import { PeriodBar } from "@/components/reports/period-bar";
import { PeriodTile } from "@/components/overview/period-tile";
import { ATTENTION_GROUPS, getAttention, type AttentionGroup, type AttentionItem, type AttentionSeverity } from "@/db/queries/attention";
import { branchOptions } from "@/db/queries/branches";
import { earliestDataDate, getFleetReport } from "@/db/queries/reports";
import { SCORE_TARGET } from "@/domain/compliance/dashboard";
import { fill, getDictionary, getLocale, type Dictionary } from "@/i18n/dictionary";
import { getInsightsDictionary } from "@/i18n/insights-dictionary";
import type { Locale } from "@/i18n/config";
import { pageAccess } from "@/lib/auth/guard";
import { formatAgo, formatNumber, formatTime, requestNow } from "@/lib/format";
import { formatPct, formatSar } from "@/lib/money";
import { periodParams, resolvePeriod } from "@/lib/report-period";
import { cn } from "@/lib/utils";

const TOP = 5;

// Overview (docs/ux/overview.md): three layers, top to bottom.
// 1. Needs attention: open work nobody has yet, most severe first.
// 2. The fleet now: live, ignores the period.
// 3. This period: four numbers against the previous period, each opening
//    its Reports tab. The branch filter applies to all three.
export default async function OverviewPage({ searchParams }: PageProps<"/[lang]/overview">) {
  const locale = await getLocale();
  const gate = await pageAccess("overview", locale);
  if (!gate) return <NoAccess />;
  const sp = await searchParams;
  const now = new Date(requestNow());
  const period = resolvePeriod(sp, now);
  const branchOpts = await branchOptions(locale);
  const branch = typeof sp.branch === "string" && branchOpts.some((b) => b.value === sp.branch) ? sp.branch : null;
  const len = period.to.getTime() - period.from.getTime();

  const [t, earliest, attention, current, previous] = await Promise.all([
    getDictionary(),
    earliestDataDate(),
    getAttention({ branchId: branch }, now),
    getFleetReport({ from: period.from, to: period.to, branchId: branch }, now),
    getFleetReport({ from: new Date(period.from.getTime() - len), to: period.from, branchId: branch }, now),
  ]);
  const tr = getInsightsDictionary(locale).reports;
  const o = t.overviewV2;
  const n = (x: number) => formatNumber(x, locale);
  const pp = periodParams(period, branch);
  const reportHref = (tab?: string) => {
    const q = new URLSearchParams(pp);
    if (tab) q.set("tab", tab);
    return `/${locale}/reports?${q}`;
  };

  const showAll = sp.attention === "all";
  const items = showAll ? attention.items : attention.items.slice(0, TOP);
  const allHref = (() => {
    const q = new URLSearchParams(Object.entries(sp).filter((e): e is [string, string] => typeof e[1] === "string"));
    if (showAll) q.delete("attention");
    else q.set("attention", "all");
    return `/${locale}/overview?${q}`;
  })();

  const sum = current.report.summary;
  const prev = previous.report.summary;
  // No comparison when the previous period starts before the data does: a
  // half-empty period would make any change look huge.
  const comparable = !!earliest && period.from.getTime() - len >= earliest.getTime();
  const change = (a: number | null, b: number | null) =>
    !comparable || a == null || b == null || b === 0 ? null : ((a - b) / b) * 100;
  const weeks = current.report.weeks;
  const { fleet } = attention;

  return (
    <>
      <PageHeader title={t.overview.title} />
      <PeriodBar period={period} branch={branch} branches={branchOpts} earliest={earliest} now={now} tr={tr} />

      {/* 1 · Needs attention */}
      <section aria-labelledby="attention-title" data-testid="attention">
        <Card>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2 id="attention-title" className="font-semibold">
                {t.overview.attention}
              </h2>
              <p className="text-xs text-muted-foreground">{o.attentionHint}</p>
            </div>

            <nav className="flex flex-wrap gap-2" aria-label={t.overview.attention}>
              {ATTENTION_GROUPS.map((g) => (
                <Link
                  prefetch={false}
                  key={g}
                  href={`/${locale}/${GROUP_PAGE[g]}`}
                  data-testid={`attention-${g}`}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm transition-colors hover:bg-muted",
                    attention.counts[g] === 0 && "text-muted-foreground"
                  )}
                >
                  {(() => {
                    const Icon = GROUP_ICON[g];
                    return <Icon className="size-4" aria-hidden />;
                  })()}
                  {o.groups[g]}
                  <span className={cn("font-semibold tabular-nums", attention.counts[g] > 0 ? "text-foreground" : "text-muted-foreground")}>
                    <Figure value={n(attention.counts[g])} />
                  </span>
                </Link>
              ))}
            </nav>

            {items.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">{t.overview.attentionEmpty}</p>
            ) : (
              <ul className="-mx-4 divide-y border-y" data-testid="attention-list">
                {items.map((item, k) => (
                  <AttentionRow key={k} item={item} t={t} locale={locale} now={now} />
                ))}
              </ul>
            )}
            {attention.items.length > TOP && (
              <Link prefetch={false} href={allHref} scroll={false} className="text-sm font-medium text-primary hover:underline" data-testid="attention-all">
                {showAll ? o.showLess : fill(o.showAll, { n: n(attention.items.length) })}
              </Link>
            )}
          </CardContent>
        </Card>
      </section>

      {/* 2 · The fleet now */}
      <section aria-labelledby="now-title" className="mt-6" data-testid="fleet-now">
        <div className="mb-2 flex items-center gap-2">
          <h2 id="now-title" className="text-sm font-semibold">
            {o.now}
          </h2>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-success/12 px-2 py-0.5 text-xs font-medium text-success">
            <span className="size-1.5 animate-pulse rounded-full bg-success motion-reduce:animate-none" aria-hidden />
            {o.nowBadge}
          </span>
          <span className="text-xs text-muted-foreground">{o.nowHint}</span>
        </div>
        <Card size="sm">
          <CardContent className="grid grid-cols-2 gap-y-2 sm:grid-cols-5">
            <NowCell href={`/${locale}/vehicles`} label={o.fleet.active} value={n(fleet.active)} sub={fill(o.ofTotal, { n: n(fleet.total) })} />
            <NowCell href={`/${locale}/maintenance`} label={o.fleet.maintenance} value={n(fleet.maintenance)} />
            <NowCell href={`/${locale}/compliance`} label={o.fleet.blocked} value={n(fleet.blocked)} tone={fleet.blocked > 0 ? "danger" : undefined} />
            <NowCell href={`/${locale}/drivers`} label={o.fleet.drivers} value={n(fleet.drivers)} />
            <NowCell
              href={`/${locale}/compliance`}
              label={o.fleet.compliance}
              value={formatPct(fleet.compliance, locale)}
              tone={fleet.compliance > SCORE_TARGET ? "ok" : "warn"}
            />
          </CardContent>
        </Card>
      </section>

      {/* 3 · This period */}
      <section aria-labelledby="period-title" className="mt-6" data-testid="period">
        <div className="mb-2 flex flex-wrap items-baseline gap-x-2">
          <h2 id="period-title" className="text-sm font-semibold">
            {o.period}
          </h2>
          <span className="text-xs text-muted-foreground">{o.periodHint}</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <PeriodTile
            icon={CircleDollarSign}
            label={o.kpi.cost}
            value={formatSar(sum.totalSar, locale)}
            change={change(sum.totalSar, prev.totalSar)}
            goodWhenDown
            weeks={weeks.map((w) => w.totalSar)}
            href={reportHref()}
            locale={locale}
            testId="tile-cost"
          />
          <PeriodTile
            icon={Gauge}
            label={o.kpi.utilization}
            value={sum.utilizationPct == null ? "—" : formatPct(sum.utilizationPct, locale)}
            change={change(sum.utilizationPct, prev.utilizationPct)}
            weeks={weeks.map((w) => w.utilizationPct)}
            href={reportHref()}
            locale={locale}
            testId="tile-utilization"
          />
          <PeriodTile
            icon={PackageCheck}
            label={o.kpi.onTime}
            value={sum.onTimePct == null ? "—" : formatPct(sum.onTimePct, locale)}
            change={change(sum.onTimePct, prev.onTimePct)}
            weeks={weeks.map((w) => w.onTimePct)}
            href={reportHref("shipments")}
            locale={locale}
            testId="tile-ontime"
          />
          <PeriodTile
            icon={Timer}
            label={o.kpi.mttr}
            value={sum.mttrMinutes == null ? "—" : fill(o.minutes, { n: n(sum.mttrMinutes) })}
            change={change(sum.mttrMinutes, prev.mttrMinutes)}
            goodWhenDown
            weeks={weeks.map((w) => w.mttrMinutes)}
            href={reportHref("incidents")}
            locale={locale}
            testId="tile-mttr"
          />
        </div>
      </section>
    </>
  );
}

const GROUP_PAGE: Record<AttentionGroup, string> = {
  incidents: "incidents",
  compliance: "compliance",
  shipments: "shipments",
  maintenance: "maintenance",
  fuel: "fuel",
};
const GROUP_ICON: Record<AttentionGroup, LucideIcon> = {
  incidents: Siren,
  compliance: ShieldCheck,
  shipments: Truck,
  maintenance: Wrench,
  fuel: Fuel,
};
// The bar on the row's start edge: red, amber, or quiet.
const SEVERITY_BAR: Record<AttentionSeverity, string> = {
  critical: "bg-danger",
  high: "bg-warning",
  medium: "bg-border",
};
const SEVERITY_TEXT: Record<AttentionSeverity, string> = {
  critical: "text-danger",
  high: "text-warning-text",
  medium: "text-muted-foreground",
};

function AttentionRow({ item, t, locale, now }: { item: AttentionItem; t: Dictionary; locale: Locale; now: Date }) {
  const o = t.overviewV2;
  const r = o.rows;
  const n = (x: number) => formatNumber(x, locale);
  const base = `/${locale}`;
  let title: string;
  let sub: string | null = null;
  let href: string;
  let plate: { id: string; plateLetters: string; plateNumber: string } | null = null;

  switch (item.kind) {
    case "incident":
      title = t.alertType[item.type];
      sub = fill(item.escalated ? r.incidentEscalated : r.incidentNew, { ago: formatAgo(item.at, locale, now.getTime()) });
      href = `${base}/incidents/${item.id}`;
      plate = item.vehicle;
      break;
    case "vehicle_blocked":
      title = fill(r.vehicleBlocked, { doc: t.documentType[item.docType], days: n(item.days) });
      href = `${base}/compliance/vehicles/${item.vehicle.id}`;
      plate = item.vehicle;
      break;
    case "driver_blocked":
      title = fill(r.driverBlocked, {
        name: locale === "ar" ? item.driver.nameAr : item.driver.nameEn,
        doc: t.documentType[item.docType],
        days: n(item.days),
      });
      href = `${base}/compliance/drivers/${item.driver.id}`;
      break;
    case "doc_expiring":
      title = fill(item.days === 0 ? r.docExpiringToday : r.docExpiring, { doc: t.documentType[item.docType], days: n(item.days) });
      sub = item.driver ? (locale === "ar" ? item.driver.nameAr : item.driver.nameEn) : null;
      href = `${base}/compliance/documents/${item.id}`;
      plate = item.vehicle;
      break;
    case "quote_pending":
      title = fill(r.quotePending, { n: String(item.number) });
      sub = item.sar == null ? null : formatSar(item.sar, locale);
      href = `${base}/maintenance/${item.id}`;
      plate = item.vehicle;
      break;
    case "service_overdue":
      title = fill(r.serviceOverdue, { n: n(item.count) });
      href = `${base}/maintenance/schedule`;
      plate = item.vehicle;
      break;
    case "fuel_check":
      title = r.fuelCheck;
      sub = formatAgo(item.at, locale, now.getTime());
      href = `${base}/fuel/${item.incidentId}`;
      plate = item.vehicle;
      break;
    case "shipment":
      title = fill(item.reassign ? r.shipmentReassign : r.shipment, {
        n: String(item.number),
        customer: locale === "ar" ? item.customerAr : item.customerEn,
      });
      sub = fill(r.leaves, { time: formatTime(item.at, locale) });
      href = `${base}/shipments/${item.id}`;
      break;
  }
  const Icon = GROUP_ICON[item.group];

  return (
    <li className="relative flex items-center gap-3 px-4 py-3" data-severity={item.severity} data-kind={item.kind}>
      <span className={cn("absolute inset-y-2 start-0 w-1 rounded-e-full", SEVERITY_BAR[item.severity])} aria-hidden />
      <Icon className={cn("size-4 shrink-0", SEVERITY_TEXT[item.severity])} aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm">
          <span className="sr-only">{o.severity[item.severity]}: </span>
          {title}
        </p>
        {sub && <p className="truncate text-xs text-muted-foreground">{sub}</p>}
      </div>
      {plate && (
        <Link prefetch={false} href={`${base}/vehicles/${plate.id}`} className="shrink-0">
          <PlateNumber letters={plate.plateLetters} number={plate.plateNumber} />
        </Link>
      )}
      <Link
        prefetch={false}
        href={href}
        className="shrink-0 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors hover:bg-muted"
      >
        {o.act[item.kind]}
      </Link>
    </li>
  );
}

function NowCell({ href, label, value, sub, tone }: { href: string; label: string; value: string; sub?: string; tone?: "ok" | "warn" | "danger" }) {
  return (
    <Link prefetch={false} href={href} className="min-w-0 rounded-md px-3 py-2 transition-colors hover:bg-muted sm:border-s sm:first:border-s-0">
      <p className="truncate text-xs text-muted-foreground">{label}</p>
      <p
        className={cn(
          "mt-1 text-2xl font-semibold tabular-nums",
          tone === "danger" && "text-danger",
          tone === "warn" && "text-warning-text",
          tone === "ok" && "text-success"
        )}
      >
        <Figure value={value} />
        {sub && <span className="ms-1.5 text-xs font-normal text-muted-foreground">{sub}</span>}
      </p>
    </Link>
  );
}
