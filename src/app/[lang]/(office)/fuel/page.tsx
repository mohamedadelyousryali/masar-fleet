import Link from "next/link";
import { ChevronRight, Upload } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/fleet/page-header";
import { StatusBadge } from "@/components/fleet/status-badge";
import { DataTable } from "@/components/ui/data-table";
import { describeFlag } from "@/components/incidents/describe";
import { listFuel } from "@/db/queries/ops";
import type { FuelVerdict } from "@/db/schema";
import type { FuelFlag } from "@/domain/fuel/anomaly";
import { matches, pageSize, paginate, param, plateSearchText } from "@/domain/list/query";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { formatDate, formatNumber, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { NoAccess, ViewOnlyNote } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";

const RULES = ["over_tank", "location_mismatch", "high_consumption"] as const;
const VERDICTS: FuelVerdict[] = ["fraud", "mechanical", "behavior", "data_error", "ok"];
const PERIODS = ["7", "30", "90"] as const;

const VERDICT_TONE: Record<FuelVerdict, "danger" | "warn" | "info" | "ok"> = {
  fraud: "danger",
  mechanical: "warn",
  behavior: "warn",
  data_error: "info",
  ok: "ok",
};

// Fuel (docs/ux/fuel.md): two tabs on the standard list table. Checks are
// what the Ops Manager decides, waiting ones first; All fill-ups is every
// card transaction in the period, with the rules it broke.
export default async function FuelPage({ searchParams }: PageProps<"/[lang]/fuel">) {
  const gate = await pageAccess("fuel", await getLocale());
  if (!gate) return <NoAccess />;
  const sp = await searchParams;
  const tab = param(sp, "tab") === "fills" ? "fills" : "checks";
  const period = (PERIODS as readonly string[]).includes(param(sp, "days")) ? param(sp, "days") : "7";
  const [t, locale, data] = await Promise.all([getDictionary(), getLocale(), listFuel(Number(period))]);
  const tf = t.fuel;
  const n = (x: number) => formatNumber(x, locale);
  const name = (x: { nameAr: string; nameEn: string }) => (locale === "ar" ? x.nameAr : x.nameEn);
  const plate = (v: { plateNumber: string; plateLetters: string }) => `${v.plateNumber} ${v.plateLetters}`;
  const when = (d: Date) => (
    <>
      {formatDate(d, locale)} <span className="text-muted-foreground">{formatTime(d, locale)}</span>
    </>
  );
  const ruleBadges = (flags: FuelFlag[]) => (
    <span className="flex flex-wrap gap-1">
      {flags.map((f) => (
        <StatusBadge key={f.kind} tone="warn">
          {tf.rules[f.kind]}
        </StatusBadge>
      ))}
    </span>
  );

  const q = param(sp, "q");
  const size = pageSize(param(sp, "size"));
  const waiting = data.checks.filter((c) => !c.verdict).length;

  const checks = (() => {
    const rule = param(sp, "rule");
    const status = param(sp, "status");
    const rows = data.checks.filter((c) => {
      if (rule && !c.flags.some((f) => f.kind === rule)) return false;
      if (status === "waiting" && c.verdict) return false;
      if (status && status !== "waiting" && c.verdict !== status) return false;
      return matches(q, `FC-${c.number}`, c.driver?.nameAr, c.driver?.nameEn, ...plateSearchText(c.vehicle.plateLetters, c.vehicle.plateNumber));
    });
    return paginate(rows, param(sp, "page"), size);
  })();

  const fills = (() => {
    const vehicle = param(sp, "vehicle");
    const flagged = param(sp, "flagged") === "1";
    const rows = data.fills.filter((r) => {
      if (vehicle && r.vehicleId !== vehicle) return false;
      if (flagged && r.flags.length === 0) return false;
      return matches(q, r.stationNameAr, r.stationNameEn, r.driver?.nameAr, r.driver?.nameEn, ...plateSearchText(r.vehicle.plateLetters, r.vehicle.plateNumber));
    });
    return paginate(rows, param(sp, "page"), size);
  })();

  const p = tab === "checks" ? checks : fills;
  const th = "[&>th]:px-3 [&>th]:py-3 [&>th]:text-start [&>th]:text-[13px] [&>th]:font-medium [&>th]:whitespace-nowrap";
  const td = "[&>td]:px-3 [&>td]:py-3 [&>td]:whitespace-nowrap";

  return (
    // The page never scrolls: the table takes the height left and scrolls inside.
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader title={tf.title} description={tf.subtitle}>
        {tab === "fills" && gate.canAct && (
          <Link href={`/${locale}/fuel/import`} className={buttonVariants({ size: "sm", variant: "outline" })}>
            <Upload className="size-4" />
            {tf.import.button}
          </Link>
        )}
      </PageHeader>
      {!gate.canAct && <ViewOnlyNote />}

      <nav className="mb-3 flex gap-1 border-b text-sm">
        {(["checks", "fills"] as const).map((k) => (
          <Link
            key={k}
            href={k === "checks" ? "?" : "?tab=fills"}
            aria-current={tab === k ? "page" : undefined}
            className={cn(
              "-mb-px flex items-center gap-2 border-b-2 px-3 py-2",
              tab === k ? "border-foreground font-medium" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {tf.tabs[k]}
            {k === "checks" && waiting > 0 && (
              <span className="rounded-full bg-status-warn/15 px-1.5 text-xs text-status-warn-foreground tabular-nums">{n(waiting)}</span>
            )}
          </Link>
        ))}
      </nav>

      <div className="flex min-h-0 flex-1 flex-col">
        <DataTable
          key={tab}
          summary={fill(t.list.showing, { from: n(p.from), to: n(p.to), total: n(p.total) })}
          page={p.page}
          pages={p.pages}
          size={size}
          empty={p.total === 0}
          labels={{
            ...t.list,
            search: tab === "checks" ? tf.searchChecks : tf.searchFills,
            noResults: tab === "checks" && data.checks.length === 0 ? tf.noChecks : t.list.noResults,
          }}
          filters={
            tab === "checks"
              ? [
                  { key: "rule", label: tf.filters.rule, options: RULES.map((r) => ({ value: r, label: tf.rules[r] })) },
                  {
                    key: "status",
                    label: tf.filters.status,
                    options: [{ value: "waiting", label: tf.waiting }, ...VERDICTS.map((v) => ({ value: v, label: t.verdict[v] }))],
                  },
                ]
              : [
                  {
                    key: "days",
                    label: tf.filters.period,
                    options: PERIODS.filter((x) => x !== "7").map((x) => ({ value: x, label: tf.periods[x] })),
                    emptyLabel: tf.periods["7"],
                  },
                  { key: "vehicle", label: tf.filters.vehicle, options: data.vehicles.map((v) => ({ value: v.id, label: plate(v) })) },
                  { key: "flagged", label: tf.filters.flagged, options: [{ value: "1", label: tf.flaggedOnly }] },
                ]
          }
        >
          {tab === "checks" ? (
            <table className="w-full text-sm">
              <thead className="bg-muted text-muted-foreground">
                <tr className={th}>
                  <th>{tf.cols.check}</th>
                  <th>{tf.cols.vehicle}</th>
                  <th>{tf.cols.driver}</th>
                  <th>{tf.cols.rule}</th>
                  <th>{tf.cols.wrong}</th>
                  <th>{tf.cols.date}</th>
                  <th>{tf.cols.status}</th>
                  <th>
                    <span className="sr-only">{tf.investigate}</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {checks.rows.map((c) => {
                  const href = `/${locale}/fuel/${c.incidentId}`;
                  return (
                    <tr key={c.id} className={cn(td, !c.verdict && "font-medium")}>
                      <td>
                        <Link href={href} dir="ltr" className="hover:underline">
                          FC-{c.number}
                        </Link>
                      </td>
                      <td dir="ltr" className="text-start tabular-nums">
                        {plate(c.vehicle)}
                      </td>
                      <td className="max-w-40 truncate">{c.driver ? name(c.driver) : "—"}</td>
                      <td>{ruleBadges(c.flags)}</td>
                      <td className="max-w-64 truncate font-normal text-muted-foreground">
                        {c.flags.map((f) => describeFlag(f, t, locale)).join(" · ")}
                      </td>
                      <td className="font-normal tabular-nums">{when(c.at)}</td>
                      <td>
                        {c.verdict ? (
                          <StatusBadge tone={VERDICT_TONE[c.verdict]}>{t.verdict[c.verdict]}</StatusBadge>
                        ) : (
                          <StatusBadge tone="warn">{tf.waiting}</StatusBadge>
                        )}
                      </td>
                      <td className="text-end">
                        <Link
                          href={href}
                          aria-label={`FC-${c.number}`}
                          className="inline-flex rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                        >
                          <ChevronRight className="size-4 rtl:rotate-180" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-muted text-muted-foreground">
                <tr className={th}>
                  <th>{tf.cols.date}</th>
                  <th>{tf.cols.vehicle}</th>
                  <th>{tf.cols.driver}</th>
                  <th>{tf.cols.station}</th>
                  <th className="text-end!">{tf.cols.liters}</th>
                  <th className="text-end!">{tf.cols.sar}</th>
                  <th>{tf.cols.flagged}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {fills.rows.map((r) => (
                  <tr key={r.id} className={td}>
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
                    <td>{r.flags.length ? ruleBadges(r.flags) : <span className="text-muted-foreground">—</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </DataTable>
      </div>
    </div>
  );
}
