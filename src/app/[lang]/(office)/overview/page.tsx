import Link from "next/link";
import { ArrowUpRight, CircleDollarSign, Fuel, Gauge, ShieldCheck, Siren, Truck, Wrench, type LucideIcon, PackageCheck, Timer } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Figure } from "@/components/ui/figure";
import { PageHeader } from "@/components/fleet/page-header";
import { NoAccess } from "@/components/fleet/no-access";
import { PeriodBar } from "@/components/reports/period-bar";
import { PeriodTile } from "@/components/overview/period-tile";
import { MiniMapLazy } from "@/components/overview/mini-map-lazy";
import type { MiniMapPoint } from "@/components/overview/mini-map";
import { BranchOnTimeChart, CumulativeCostChart, FuelMaintChart } from "@/components/overview/overview-charts";
import { ATTENTION_GROUPS, getAttention, type AttentionGroup } from "@/db/queries/attention";
import { branchName, branchOptions } from "@/db/queries/branches";
import { listLiveVehicles } from "@/db/queries/fleet";
import { earliestDataDate, getFleetReport } from "@/db/queries/reports";
import { SCORE_TARGET } from "@/domain/compliance/dashboard";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { getInsightsDictionary } from "@/i18n/insights-dictionary";
import { pageAccess } from "@/lib/auth/guard";
import { formatDate, formatNumber, requestNow } from "@/lib/format";
import { formatPct, formatSar } from "@/lib/money";
import { periodParams, resolvePeriod } from "@/lib/report-period";
import { cn } from "@/lib/utils";

const DAY = 86_400_000;

// Overview (docs/ux/overview.md), top to bottom:
// 1. What is open right now: counts that link to their pages.
// 2. The fleet now: live, ignores the period.
// 3. This period: four numbers against the previous period, then the charts
//    that explain them, each opening its Reports tab.
// The branch filter applies to everything; the period only to section 3.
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

  const [t, earliest, attention, current, previous, live] = await Promise.all([
    getDictionary(),
    earliestDataDate(),
    getAttention({ branchId: branch }, now),
    getFleetReport({ from: period.from, to: period.to, branchId: branch, perBranch: !branch }, now),
    getFleetReport({ from: new Date(period.from.getTime() - len), to: period.from, branchId: branch }, now),
    listLiveVehicles(now.getTime()),
  ]);
  const tr = getInsightsDictionary(locale).reports;
  const o = t.overviewV2;
  const c = o.charts;
  const n = (x: number) => formatNumber(x, locale);
  const pp = periodParams(period, branch);
  const reportHref = (tab?: string) => {
    const q = new URLSearchParams(pp);
    if (tab) q.set("tab", tab);
    return `/${locale}/reports?${q}`;
  };

  const sum = current.report.summary;
  const prev = previous.report.summary;
  // No comparison when the previous period starts before the data does: a
  // half-empty period would make any change look huge.
  const comparable = !!earliest && period.from.getTime() - len >= earliest.getTime();
  const change = (a: number | null, b: number | null) =>
    !comparable || a == null || b == null || b === 0 ? null : ((a - b) / b) * 100;
  const weeks = current.report.weeks;
  const { fleet } = attention;

  // ---- chart rows (labels in the UI language) ----
  const shortDate = new Intl.DateTimeFormat(locale === "ar" ? "ar-SA" : "en-SA", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Riyadh",
    calendar: "gregory",
  });
  const weekRow = (start: Date) => ({ label: shortDate.format(start), title: fill(tr.weekOf, { date: shortDate.format(start) }) });
  // Running totals, the previous period aligned day by day with this one.
  const running = (days: { fuelSar: number; maintSar: number }[]) => {
    let acc = 0;
    return days.map((d) => (acc += d.fuelSar + d.maintSar));
  };
  const cur = running(current.report.days);
  const before = comparable ? running(previous.report.days) : [];
  const cumulative = Array.from({ length: Math.ceil(len / DAY) }, (_, i) => {
    const day = new Date(period.from.getTime() + i * DAY);
    return { label: shortDate.format(day), title: shortDate.format(day), current: cur[i] ?? null, previous: before[i] ?? null };
  });
  const split = weeks.map((w) => ({ ...weekRow(w.start), fuel: w.fuelSar, maintenance: w.maintSar }));
  // Categorical tokens in fixed order. A branch keeps the color of its place
  // in the full list, filtered or not. (Kept here: a constant exported from a
  // client module reaches server code as a reference, not a value.)
  const SERIES = ["var(--chart-1)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];
  const branchSeries = current.branches.slice(0, SERIES.length).map((b, i) => ({ key: b.id, label: branchName(b, locale), color: SERIES[i] }));
  const shownSeries = branch ? branchSeries.filter((s) => s.key === branch) : branchSeries;
  const onTime = weeks.map((w, i) => ({
    ...weekRow(w.start),
    ...Object.fromEntries(
      shownSeries.map((s) => [s.key, branch ? w.onTimePct : (current.byBranch.find((x) => x.branch.id === s.key)?.report.weeks[i]?.onTimePct ?? null)])
    ),
  }));

  // ---- the map: where each vehicle is, colored by its state ----
  const points: MiniMapPoint[] = live
    .filter((v) => v.status !== "retired" && (!branch || v.branchId === branch))
    .map((v) => ({
      lng: v.live.lng,
      lat: v.live.lat,
      tone: v.status === "active" ? "ok" : v.status === "in_maintenance" ? "warn" : v.status === "blocked" ? "danger" : "neutral",
    }));
  const other = fleet.total - fleet.active - fleet.maintenance - fleet.blocked;
  const mapHref = branch ? `/${locale}/map?branch=${branch}` : `/${locale}/map`;

  return (
    <>
      <PageHeader title={t.overview.title} />
      <PeriodBar only="branch" period={period} branch={branch} branches={branchOpts} earliest={earliest} now={now} tr={tr} className="mb-4" />

      {/* 1 · Open now: counts only, each opens its page */}
      <nav aria-label={o.openNow} data-testid="open-now" className="flex flex-wrap items-center gap-x-1 gap-y-1 rounded-lg border bg-card px-2 py-1.5 text-sm">
        <span className="px-2 text-xs font-medium text-muted-foreground">{o.openNow}</span>
        {ATTENTION_GROUPS.map((g) => {
          const Icon = GROUP_ICON[g];
          const count = attention.counts[g];
          return (
            <Link
              prefetch={false}
              key={g}
              href={`/${locale}/${g}`}
              data-testid={`open-${g}`}
              className={cn("inline-flex items-center gap-1.5 rounded-md px-2 py-1 transition-colors hover:bg-muted", count === 0 && "text-muted-foreground")}
            >
              <Icon className={cn("size-3.5", count > 0 && GROUP_TONE[g])} aria-hidden />
              {o.groups[g]}
              <span className="font-semibold tabular-nums">
                <Figure value={n(count)} />
              </span>
            </Link>
          );
        })}
      </nav>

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
          <span className="hidden text-xs text-muted-foreground sm:inline">{o.nowHint}</span>
        </div>
        <Card size="sm" className="overflow-hidden py-0">
          <div className="grid md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
            <Link
              prefetch={false}
              href={mapHref}
              className="group relative block h-44 border-b md:h-auto md:min-h-60 md:border-e md:border-b-0"
              data-testid="mini-map"
            >
              <MiniMapLazy points={points} locale={locale} />
              <span className="absolute bottom-2 start-2 inline-flex items-center gap-1 rounded-md bg-card/90 px-2 py-1 text-xs font-medium shadow-sm group-hover:underline">
                {o.mapOpen}
                <ArrowUpRight className="size-3.5 rtl:-scale-x-100" aria-hidden />
              </span>
            </Link>
            <div className="space-y-4 p-4">
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-xs text-muted-foreground">{o.status}</p>
                  <p className="text-xs text-muted-foreground">
                    <Figure value={n(fleet.total)} />
                  </p>
                </div>
                <StatusBar
                  total={fleet.total}
                  parts={[
                    { value: fleet.active, className: "bg-success" },
                    { value: fleet.maintenance, className: "bg-warning" },
                    { value: fleet.blocked, className: "bg-danger" },
                    { value: other, className: "bg-muted-foreground/40" },
                  ]}
                />
                <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
                  <StatusKey href={`/${locale}/vehicles`} dot="bg-success" label={o.fleet.active} value={n(fleet.active)} />
                  <StatusKey href={`/${locale}/maintenance`} dot="bg-warning" label={o.fleet.maintenance} value={n(fleet.maintenance)} />
                  <StatusKey href={`/${locale}/compliance`} dot="bg-danger" label={o.fleet.blocked} value={n(fleet.blocked)} />
                  {other > 0 && <StatusKey href={`/${locale}/vehicles`} dot="bg-muted-foreground/40" label={o.fleet.other} value={n(other)} />}
                </ul>
              </div>
              <div className="grid grid-cols-2 border-t pt-2">
                <NowCell href={`/${locale}/drivers`} label={o.fleet.drivers} value={n(fleet.drivers)} />
                <NowCell
                  href={`/${locale}/compliance`}
                  label={o.fleet.compliance}
                  value={formatPct(fleet.compliance, locale)}
                  tone={fleet.compliance > SCORE_TARGET ? "ok" : "warn"}
                />
              </div>
            </div>
          </div>
        </Card>
      </section>

      {/* 3 · This period */}
      <section aria-labelledby="period-title" className="mt-8" data-testid="period">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <h2 id="period-title" className="text-sm font-semibold">
              {o.period}
            </h2>
            <span className="text-xs text-muted-foreground">{o.periodHint}</span>
          </div>
          <PeriodBar only="period" period={period} branch={branch} branches={branchOpts} earliest={earliest} now={now} tr={tr} className="mb-0" />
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

        <ChartCard title={c.cumulative} href={reportHref()} more={c.details} testId="chart-cumulative" className="mt-3">
          <CumulativeCostChart data={cumulative} locale={locale} labels={{ current: c.current, previous: c.previous }} />
          {!comparable && earliest && (
            <p className="mt-2 text-xs text-muted-foreground">{fill(c.noPrevious, { date: formatDate(earliest, locale) })}</p>
          )}
        </ChartCard>
        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          <ChartCard title={c.fuelMaint} href={reportHref()} more={c.details} testId="chart-fuel-maint">
            <FuelMaintChart data={split} locale={locale} labels={{ fuel: c.fuel, maintenance: c.maintenance }} />
          </ChartCard>
          <ChartCard title={c.onTimeBranch} href={reportHref("shipments")} more={c.details} testId="chart-ontime-branch">
            <BranchOnTimeChart data={onTime} series={shownSeries} locale={locale} />
          </ChartCard>
        </div>
      </section>
    </>
  );
}

const GROUP_ICON: Record<AttentionGroup, LucideIcon> = {
  incidents: Siren,
  compliance: ShieldCheck,
  shipments: Truck,
  maintenance: Wrench,
  fuel: Fuel,
};
const GROUP_TONE: Record<AttentionGroup, string> = {
  incidents: "text-danger",
  compliance: "text-danger",
  shipments: "text-warning-text",
  maintenance: "text-warning-text",
  fuel: "text-warning-text",
};

function ChartCard({
  title,
  href,
  more,
  testId,
  className,
  children,
}: {
  title: string;
  href: string;
  more: string;
  testId: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Card size="sm" className={className} data-testid={testId}>
      <CardContent>
        <div className="mb-2 flex items-baseline justify-between gap-3">
          <h3 className="text-sm font-medium">{title}</h3>
          <Link prefetch={false} href={href} className="inline-flex shrink-0 items-center gap-0.5 text-xs font-medium text-primary hover:underline">
            {more}
            <ArrowUpRight className="size-3.5 rtl:-scale-x-100" aria-hidden />
          </Link>
        </div>
        {children}
      </CardContent>
    </Card>
  );
}

// One bar split by vehicle state, a 2px gap between the parts.
function StatusBar({ total, parts }: { total: number; parts: { value: number; className: string }[] }) {
  return (
    <div className="mt-2 flex h-2.5 gap-0.5 overflow-hidden rounded-full" aria-hidden>
      {total > 0 &&
        parts
          .filter((p) => p.value > 0)
          .map((p, i) => <span key={i} className={cn("h-full", p.className)} style={{ width: `${(p.value / total) * 100}%` }} />)}
    </div>
  );
}

function StatusKey({ href, dot, label, value }: { href: string; dot: string; label: string; value: string }) {
  return (
    <li>
      <Link prefetch={false} href={href} className="flex items-center gap-2 rounded-md py-0.5 hover:underline">
        <span className={cn("size-2 shrink-0 rounded-full", dot)} aria-hidden />
        <span className="min-w-0 flex-1 truncate text-muted-foreground">{label}</span>
        <span className="font-semibold tabular-nums">
          <Figure value={value} />
        </span>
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
