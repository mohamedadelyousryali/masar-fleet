import Link from "next/link";
import { ArrowUpRight, CircleDollarSign, Gauge, PackageCheck, Route, ShieldCheck, Timer, Users } from "lucide-react";
import { Card, CardContent } from "@/components/atoms/card";
import { Figure } from "@/components/atoms/figure";
import { StatCard } from "@/components/molecules/stat-card";
import { PageHeader } from "@/components/organisms/page-header";
import { NoAccess } from "@/components/molecules/no-access";
import { PeriodBar } from "@/components/reports/period-bar";
import { PeriodTile } from "@/components/overview/period-tile";
import { MiniMapLazy } from "@/components/overview/mini-map-lazy";
import type { MiniMapPoint } from "@/components/overview/mini-map";
import { BranchLinesChart, SpendChart, type SpendDay } from "@/components/overview/overview-charts";
import { getAttention } from "@/db/queries/attention";
import { branchName, branchOptions } from "@/db/queries/branches";
import { listLiveVehicles } from "@/db/queries/fleet";
import { earliestDataDate, getFleetReport } from "@/db/queries/reports";
import { SCORE_TARGET } from "@/domain/compliance/dashboard";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { getInsightsDictionary } from "@/i18n/insights-dictionary";
import { pageAccess } from "@/lib/auth/guard";
import { formatDate, formatNumber, requestNow } from "@/lib/format";
import { formatPct } from "@/lib/money";
import { periodParams, resolvePeriod } from "@/lib/report-period";
import { cn } from "@/lib/utils";

const DAY = 86_400_000;

// Overview (docs/ux/overview.md), top to bottom:
// 1. The fleet now: live, ignores the period. What needs doing lives in the
//    sidebar badges, not here.
// 2. This period: four numbers against the previous period, then the charts
//    that explain them, each opening its Reports tab.
// The branch filter applies to everything; the period only to section 2.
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
  // Day by day, the previous period aligned with this one; the chart sums them.
  const spendOf = (d?: { fuelSar: number; maintSar: number; renewalSar: number }) =>
    d ? { fuel: d.fuelSar, maintenance: d.maintSar, renewals: d.renewalSar } : null;
  const spendDays: SpendDay[] = Array.from({ length: Math.ceil(len / DAY) }, (_, i) => {
    const day = shortDate.format(new Date(period.from.getTime() + i * DAY));
    return {
      label: day,
      title: day,
      current: spendOf(current.report.days[i]),
      previous: comparable ? spendOf(previous.report.days[i]) : null,
    };
  });
  // Categorical tokens in fixed order. A branch keeps the color of its place
  // in the full list, filtered or not. (Kept here: a constant exported from a
  // client module reaches server code as a reference, not a value.)
  const SERIES = ["var(--color-chart-1)", "var(--color-chart-3)", "var(--color-chart-4)", "var(--color-chart-5)"];
  const branchSeries = current.branches.slice(0, SERIES.length).map((b, i) => ({ key: b.id, label: branchName(b, locale), color: SERIES[i] }));
  const shownSeries = branch ? branchSeries.filter((s) => s.key === branch) : branchSeries;
  const byBranch = (key: string) => current.byBranch.find((x) => x.branch.id === key)?.report.weeks;
  const branchRows = (pick: (w: (typeof weeks)[number]) => number | null, withCount?: boolean) =>
    weeks.map((w, i) => ({
      ...weekRow(w.start),
      ...Object.fromEntries(
        shownSeries.flatMap((s) => {
          const bw = branch ? w : byBranch(s.key)?.[i];
          const row: [string, number | null][] = [[s.key, bw ? pick(bw) : null]];
          if (withCount) row.push([`${s.key}__n`, bw?.tripsDone ?? 0]);
          return row;
        })
      ),
    }));
  const onTime = branchRows((w) => w.onTimePct, true);
  const costPerKm = branchRows((w) => w.costPerKm);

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

      {/* 1 · The fleet now */}
      <section aria-labelledby="now-title" data-testid="fleet-now">
        <div className="mb-2 flex items-center gap-2">
          <h2 id="now-title" className="text-body font-semibold">
            {o.now}
          </h2>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-success-solid/10 px-2 py-0.5 text-label text-success">
            <span className="size-1.5 animate-pulse rounded-full bg-success-solid motion-reduce:animate-none" aria-hidden />
            {o.nowBadge}
          </span>
        </div>
        <div className="grid gap-3 laptop:grid-cols-[minmax(0,1fr)_minmax(0,18rem)]">
          {/* The map, with the vehicle states floating on it: the same colors
              as the dots, so the card reads as the map's key. Below lg it
              sits under the map instead. */}
          <Card size="sm" className="relative gap-0 overflow-hidden py-0">
            <div className="relative h-56 laptop:h-[23rem]">
              <MiniMapLazy points={points} locale={locale} reserveStart={300} />
              <Link
                prefetch={false}
                href={mapHref}
                data-testid="mini-map"
                className="absolute inset-0 flex items-start justify-end p-2"
                aria-label={o.mapOpen}
              >
                <span className="inline-flex items-center gap-1 rounded-md bg-surface/90 px-2 py-1 text-caption shadow-control hover:underline">
                  {o.mapOpen}
                  <ArrowUpRight className="icon-size-sm rtl:-scale-x-100" aria-hidden />
                </span>
              </Link>
            </div>
            <div
              data-testid="vehicles-now"
              className="border-t p-4 laptop:absolute laptop:start-3 laptop:bottom-3 laptop:w-72 laptop:rounded-lg laptop:border laptop:bg-surface/90 laptop:shadow-raised laptop:backdrop-blur-sm"
            >
              <p className="text-caption text-tertiary">{o.available}</p>
              <p className="text-heading leading-tight font-medium tabular-nums">
                <Figure value={n(fleet.active)} />
                <span className="ms-1.5 text-body-strong text-tertiary">{fill(o.ofTotal, { n: n(fleet.total) })}</span>
              </p>
              <StatusBar
                total={fleet.total}
                parts={[
                  { value: fleet.active, className: "bg-success-solid" },
                  { value: fleet.maintenance, className: "bg-warning-solid" },
                  { value: fleet.blocked, className: "bg-danger-solid" },
                  { value: other, className: "bg-(--color-text-tertiary)/40" },
                ]}
              />
              <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-body">
                <StatusKey href={`/${locale}/vehicles`} dot="bg-success-solid" label={o.fleet.active} value={n(fleet.active)} />
                <StatusKey href={`/${locale}/maintenance`} dot="bg-warning-solid" label={o.fleet.maintenance} value={n(fleet.maintenance)} />
                <StatusKey href={`/${locale}/compliance`} dot="bg-danger-solid" label={o.fleet.blocked} value={n(fleet.blocked)} />
                {other > 0 && <StatusKey href={`/${locale}/vehicles`} dot="bg-(--color-text-tertiary)/40" label={o.fleet.other} value={n(other)} />}
              </ul>
            </div>
          </Card>
          <div className="grid gap-3 tablet:grid-cols-3 laptop:grid-cols-1 laptop:grid-rows-3">
            <StatCard icon={Users} label={o.fleet.drivers} value={n(fleet.drivers)} href={`/${locale}/drivers`} testId="now-drivers" className="laptop:h-full" />
            <StatCard
              icon={ShieldCheck}
              label={o.fleet.compliance}
              value={formatPct(fleet.compliance, locale)}
              tone={fleet.compliance > SCORE_TARGET ? "ok" : "warn"}
              href={`/${locale}/compliance`}
              testId="now-compliance"
              className="laptop:h-full"
            />
            <StatCard
              icon={Route}
              label={o.tripsToday}
              value={n(fleet.tripsToday)}
              sub={fleet.uncovered > 0 ? fill(o.uncovered, { n: n(fleet.uncovered) }) : fleet.tripsToday > 0 ? o.allCovered : undefined}
              subTone={fleet.uncovered > 0 ? "warn" : undefined}
              href={`/${locale}/shipments`}
              testId="now-trips"
              className="laptop:h-full"
            />
          </div>
        </div>
      </section>

      {/* 2 · This period */}
      <section aria-labelledby="period-title" className="mt-8" data-testid="period">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h2 id="period-title" className="text-body font-semibold">
            {o.period}
          </h2>
          <PeriodBar only="period" period={period} branch={branch} branches={branchOpts} earliest={earliest} now={now} tr={tr} className="mb-0" />
        </div>
        <div className="layout-cards">
          <PeriodTile
            icon={CircleDollarSign}
            label={o.kpi.cost}
            value={fill(o.sar, { n: n(sum.spendSar) })}
            change={change(sum.spendSar, prev.spendSar)}
            goodWhenDown
            weeks={weeks.map((w) => w.spendSar)}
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
          <SpendChart
            days={spendDays}
            locale={locale}
            labels={{ sar: o.sar, all: c.all, current: c.current, previous: c.previous, fuel: c.fuel, maintenance: c.maintenance, renewals: c.renewals }}
          />
          {!comparable && earliest && (
            <p className="mt-2 text-caption text-tertiary">{fill(c.noPrevious, { date: formatDate(earliest, locale) })}</p>
          )}
        </ChartCard>
        <div className="mt-3 grid gap-3 laptop:grid-cols-2">
          <ChartCard title={c.costPerKm} href={reportHref()} more={c.details} testId="chart-cost-km">
            <BranchLinesChart data={costPerKm} series={shownSeries} locale={locale} measure="costPerKm" unit={c.perKm} />
          </ChartCard>
          <ChartCard title={c.onTimeBranch} href={reportHref("shipments")} more={c.details} testId="chart-ontime-branch">
            <BranchLinesChart data={onTime} series={shownSeries} locale={locale} measure="onTime" unit={c.tripsN} />
          </ChartCard>
        </div>
      </section>
    </>
  );
}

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
          <h3 className="text-body-strong">{title}</h3>
          <Link prefetch={false} href={href} className="inline-flex shrink-0 items-center gap-0.5 text-label text-brand hover:underline">
            {more}
            <ArrowUpRight className="icon-size-sm rtl:-scale-x-100" aria-hidden />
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
        <span className="min-w-0 flex-1 truncate text-tertiary">{label}</span>
        <span className="font-medium tabular-nums">
          <Figure value={value} />
        </span>
      </Link>
    </li>
  );
}
