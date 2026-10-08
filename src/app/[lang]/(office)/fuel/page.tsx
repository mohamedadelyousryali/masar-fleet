import Link from "next/link";
import { ChevronRight, CircleCheck, Clock, Gauge, MapPinOff, TriangleAlert, Upload } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/fleet/page-header";
import { StatusBadge } from "@/components/fleet/status-badge";
import { DataTable } from "@/components/ui/data-table";
import { describeFlag } from "@/components/incidents/describe";
import { listFuel } from "@/db/queries/ops";
import type { FuelVerdict } from "@/db/schema";
import { FUEL_RULES } from "@/domain/fuel/anomaly";
import { matches, pageSize, paginate, param, plateSearchText } from "@/domain/list/query";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { formatAgo, formatDate, formatNumber, formatTime, requestNow } from "@/lib/format";
import { cn } from "@/lib/utils";
import { NoAccess, ViewOnlyNote } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";

const VERDICTS: FuelVerdict[] = ["fraud", "mechanical", "behavior", "data_error", "ok"];
const PERIODS = ["7", "30", "90"] as const;
// Card exports are uploaded about daily; after this long the page says so.
const LATE_DAYS = 2;

const VERDICT_TONE: Record<FuelVerdict, "danger" | "warn" | "info" | "ok"> = {
  fraud: "danger",
  mechanical: "warn",
  behavior: "warn",
  data_error: "info",
  ok: "ok",
};

// Fuel (docs/ux/fuel.md): one table of every fill-up in the period. A check
// is a status on its row, not a separate list; waiting ones sit on top. A slim
// line above it says what needs you now; trends live in Reports.
export default async function FuelPage({ searchParams }: PageProps<"/[lang]/fuel">) {
  const gate = await pageAccess("fuel", await getLocale());
  if (!gate) return <NoAccess />;
  const sp = await searchParams;
  const period = (PERIODS as readonly string[]).includes(param(sp, "days")) ? param(sp, "days") : "7";
  const [t, locale, data] = await Promise.all([getDictionary(), getLocale(), listFuel(Number(period))]);
  const tf = t.fuel;
  const ti = tf.insights;
  const now = requestNow();
  const n = (x: number) => formatNumber(x, locale);
  const name = (x: { nameAr: string; nameEn: string }) => (locale === "ar" ? x.nameAr : x.nameEn);
  const plate = (v: { plateNumber: string; plateLetters: string }) => `${v.plateNumber} ${v.plateLetters}`;
  const when = (d: Date) => (
    <>
      {formatDate(d, locale)} <span className="text-muted-foreground">{formatTime(d, locale)}</span>
    </>
  );
  // Insight links keep the period; they replace the other filters.
  const link = (q: Record<string, string>) => `?${new URLSearchParams({ ...(period !== "7" && { days: period }), ...q })}`;

  const q = param(sp, "q");
  const rule = param(sp, "rule");
  const status = param(sp, "status");
  const flaggedOnly = param(sp, "flagged") === "1";
  const size = pageSize(param(sp, "size"));
  const p = paginate(
    data.rows.filter((r) => {
      if (flaggedOnly && r.flags.length === 0) return false;
      if (rule && !r.flags.some((f) => f.kind === rule)) return false;
      if (status === "waiting" && !(r.check && !r.check.verdict)) return false;
      if (status === "no_gps" && r.gps) return false;
      if (status === "clean" && r.flags.length > 0) return false;
      if ((VERDICTS as string[]).includes(status) && r.check?.verdict !== status) return false;
      return matches(
        q,
        r.check ? `FC-${r.check.number}` : null,
        r.stationNameAr,
        r.stationNameEn,
        r.driver?.nameAr,
        r.driver?.nameEn,
        ...plateSearchText(r.vehicle.plateLetters, r.vehicle.plateNumber)
      );
    }),
    param(sp, "page"),
    size
  );

  const ins = data.insights;
  const lateDays = ins.lastCardAt ? Math.floor((now - ins.lastCardAt.getTime()) / 86_400_000) : null;
  const th = "[&>th]:px-3 [&>th]:py-3 [&>th]:text-start [&>th]:text-[13px] [&>th]:font-medium [&>th]:whitespace-nowrap";
  const td = "[&>td]:px-3 [&>td]:py-3 [&>td]:whitespace-nowrap";
  const chip = "inline-flex items-center gap-1.5 rounded-md px-2 py-1 hover:bg-muted";

  return (
    // The page never scrolls: the table takes the height left and scrolls inside.
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader title={tf.title}>
        {gate.canAct && (
          <Link href={`/${locale}/fuel/import`} className={buttonVariants({ size: "sm", variant: "outline" })}>
            <Upload className="size-4" />
            {tf.import.button}
          </Link>
        )}
      </PageHeader>
      {!gate.canAct && <ViewOnlyNote />}

      {/* What needs you now, one line. Each item opens the rows behind it. */}
      <nav aria-label={ti.label} className="mb-3 flex flex-wrap items-center gap-x-1 gap-y-1 text-[13px] text-muted-foreground">
        {ins.waiting > 0 ? (
          <Link href={link({ status: "waiting" })} className={cn(chip, "bg-warning/10 font-medium text-warning-text hover:bg-warning/15")}>
            <Clock className="size-3.5" />
            {fill(ti.waiting, { n: n(ins.waiting) })}
          </Link>
        ) : (
          <span className={chip}>
            <CircleCheck className="size-3.5 text-success" />
            {ti.noneWaiting}
          </span>
        )}
        {ins.flaggedSar > 0 && (
          <Link href={link({ flagged: "1" })} className={chip}>
            <TriangleAlert className="size-3.5" />
            {fill(ti.flaggedSar, { sar: n(ins.flaggedSar) })}
          </Link>
        )}
        {ins.overNormal > 0 && (
          <Link href={link({ rule: "high_consumption" })} className={chip}>
            <Gauge className="size-3.5" />
            {fill(ti.overNormal, { n: n(ins.overNormal) })}
          </Link>
        )}
        {ins.noGps > 0 && (
          <Link href={link({ status: "no_gps" })} className={chip} title={tf.state.noGpsHint}>
            <MapPinOff className="size-3.5" />
            {fill(ti.noGps, { n: n(ins.noGps) })}
          </Link>
        )}
        {lateDays !== null && lateDays >= LATE_DAYS ? (
          <Link href={`/${locale}/fuel/import`} className={cn(chip, "text-danger")}>
            <Upload className="size-3.5" />
            {fill(ti.late, { days: n(lateDays) })}
          </Link>
        ) : (
          ins.lastCardAt && (
            <span className={chip}>
              <Upload className="size-3.5" />
              {fill(ti.lastCard, { when: formatAgo(ins.lastCardAt, locale, now) })}
            </span>
          )
        )}
        <Link href={`/${locale}/reports?tab=fuel`} className={cn(chip, "ms-auto text-brand-text")}>
          {ti.reports}
          <ChevronRight className="size-3.5 rtl:rotate-180" />
        </Link>
      </nav>

      <div className="flex min-h-0 flex-1 flex-col">
        <DataTable
          summary={fill(t.list.showing, { from: n(p.from), to: n(p.to), total: n(p.total) })}
          page={p.page}
          pages={p.pages}
          size={size}
          empty={p.total === 0}
          labels={{ ...t.list, search: tf.search }}
          filters={[
            {
              key: "days",
              label: tf.filters.period,
              options: PERIODS.filter((x) => x !== "7").map((x) => ({ value: x, label: tf.periods[x] })),
              emptyLabel: tf.periods["7"],
            },
            { key: "rule", label: tf.filters.rule, options: FUEL_RULES.map((r) => ({ value: r, label: tf.rules[r] })) },
            {
              key: "status",
              label: tf.filters.status,
              options: [
                { value: "waiting", label: tf.waiting },
                ...VERDICTS.map((v) => ({ value: v, label: t.verdict[v] })),
                { value: "clean", label: tf.state.clean },
                { value: "no_gps", label: tf.state.noGps },
              ],
            },
            { key: "flagged", label: tf.filters.flagged, toggle: true },
          ]}
        >
          <table className="w-full text-sm">
            <thead className="bg-muted text-muted-foreground">
              <tr className={th}>
                <th>{tf.cols.date}</th>
                <th>{tf.cols.vehicle}</th>
                <th>{tf.cols.driver}</th>
                <th>{tf.cols.station}</th>
                <th className="text-end!">{tf.cols.liters}</th>
                <th className="text-end!">{tf.cols.sar}</th>
                <th>{tf.cols.rule}</th>
                <th>{tf.cols.status}</th>
                <th>
                  <span className="sr-only">{tf.investigate}</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {p.rows.map((r) => {
                const href = r.check ? `/${locale}/fuel/${r.check.incidentId}` : null;
                const waiting = !!r.check && !r.check.verdict;
                return (
                  <tr key={r.id} className={cn(td, waiting && "bg-warning/5")}>
                    <td className="tabular-nums">{when(r.at)}</td>
                    <td>
                      <Link href={`/${locale}/vehicles/${r.vehicle.id}`} dir="ltr" className="tabular-nums hover:underline">
                        {plate(r.vehicle)}
                      </Link>
                    </td>
                    <td className="max-w-40 truncate">{r.driver ? name(r.driver) : "—"}</td>
                    <td className="max-w-48 truncate">{locale === "ar" ? r.stationNameAr : r.stationNameEn}</td>
                    <td className="text-end tabular-nums">{n(Math.round(r.liters))}</td>
                    <td className="text-end tabular-nums">{n(Math.round(r.amountSar))}</td>
                    <td>
                      {r.flags.length ? (
                        <span className="flex flex-wrap gap-1" title={r.flags.map((f) => describeFlag(f, t, locale)).join(" · ")}>
                          {r.flags.map((f) => (
                            <StatusBadge key={f.kind} tone="warn">
                              {tf.rules[f.kind]}
                            </StatusBadge>
                          ))}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td>
                      {waiting ? (
                        <StatusBadge tone="warn">{tf.waiting}</StatusBadge>
                      ) : r.check?.verdict ? (
                        <StatusBadge tone={VERDICT_TONE[r.check.verdict]}>{t.verdict[r.check.verdict]}</StatusBadge>
                      ) : r.flags.length ? (
                        <StatusBadge tone="warn">{tf.state.flagged}</StatusBadge>
                      ) : !r.gps ? (
                        <span title={tf.state.noGpsHint}>
                          <StatusBadge tone="info">{tf.state.noGps}</StatusBadge>
                        </span>
                      ) : (
                        <span className="text-muted-foreground">{tf.state.ok}</span>
                      )}
                    </td>
                    <td className="text-end">
                      {href && (
                        <Link
                          href={href}
                          aria-label={`FC-${r.check!.number}`}
                          className="inline-flex items-center gap-1 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                        >
                          <span dir="ltr" className="text-xs tabular-nums">
                            FC-{r.check!.number}
                          </span>
                          <ChevronRight className="size-4 rtl:rotate-180" />
                        </Link>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </DataTable>
      </div>
    </div>
  );
}
