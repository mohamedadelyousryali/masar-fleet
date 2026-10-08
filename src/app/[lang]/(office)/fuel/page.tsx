import Link from "next/link";
import { ChevronRight, TrendingUp, Upload } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { LinkRow } from "@/components/fleet/link-row";
import { PageHeader } from "@/components/fleet/page-header";
import { StatusBadge } from "@/components/fleet/status-badge";
import { DataTable } from "@/components/ui/data-table";
import { describeFlag } from "@/components/incidents/describe";
import { listFuel } from "@/db/queries/ops";
import { matches, pageSize, paginate, param, plateSearchText } from "@/domain/list/query";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { formatDate, formatNumber, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { NoAccess, ViewOnlyNote } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";

const PERIODS = ["7", "30", "90"] as const;

// Fuel (docs/ux/fuel.md): one table of every fill-up in the period. A check
// is a status on its row, not a separate list; waiting ones sit on top. The
// only filters are the period and Flagged. Status says only "needs
// attention"; the Reason column says why. Four cards above sum up the period.
export default async function FuelPage({ searchParams }: PageProps<"/[lang]/fuel">) {
  const gate = await pageAccess("fuel", await getLocale());
  if (!gate) return <NoAccess />;
  const sp = await searchParams;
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
  const q = param(sp, "q");
  const flaggedOnly = param(sp, "flagged") === "1";
  const size = pageSize(param(sp, "size"));
  const p = paginate(
    data.rows.filter((r) => {
      if (flaggedOnly && r.flags.length === 0) return false;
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

  // The cards count fills in the period only.
  const inPeriod = data.rows.filter((r) => r.inPeriod);
  const flagged = inPeriod.filter((r) => r.flags.length > 0);
  const sum = (rows: typeof inPeriod) => rows.reduce((a, r) => a + r.amountSar, 0);
  const sar = (x: number) => fill(tf.cards.sar, { n: n(Math.round(x)) });
  const highUse = new Set(inPeriod.filter((r) => r.flags.some((f) => f.kind === "high_consumption")).map((r) => r.vehicleId)).size;

  const th = "[&>th]:px-3 [&>th]:py-3 [&>th]:text-start [&>th]:text-[13px] [&>th]:font-medium [&>th]:whitespace-nowrap";
  const td = "[&>td]:px-3 [&>td]:py-3 [&>td]:whitespace-nowrap";

  return (
    // The page never scrolls: the table takes the height left and scrolls inside.
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader title={tf.title}>
        <Link href={`/${locale}/reports?tab=fuel`} className={buttonVariants({ size: "sm", variant: "outline" })}>
          <TrendingUp className="size-4 rtl:-scale-x-100" />
          {tf.trends}
        </Link>
        {gate.canAct && (
          <Link href={`/${locale}/fuel/import`} className={buttonVariants({ size: "sm", variant: "outline" })}>
            <Upload className="size-4" />
            {tf.import.button}
          </Link>
        )}
      </PageHeader>
      {!gate.canAct && <ViewOnlyNote />}

      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-3">
        <StatCard label={tf.cards.spend} value={sar(sum(inPeriod))} sub={fill(tf.cards.liters, { n: n(Math.round(inPeriod.reduce((a, r) => a + r.liters, 0))) })} />
        <StatCard label={tf.cards.flaggedSar} value={sar(sum(flagged))} warn={flagged.length > 0} />
        <StatCard label={tf.cards.highUse} value={n(highUse)} sub={tf.cards.highUseHint} warn={highUse > 0} />
      </div>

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
            { key: "flagged", label: `${tf.filters.flagged} (${n(flagged.length)})`, toggle: true },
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
                const flaggedRow = r.flags.length > 0;
                const cells = (
                  <>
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
                      {flaggedRow ? (
                        <StatusBadge tone="warn">{tf.state.attention}</StatusBadge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="text-end">
                      <span className="inline-flex items-center gap-1 text-muted-foreground group-hover:text-foreground">
                        {href && (
                          <span dir="ltr" className="text-xs tabular-nums">
                            FC-{r.check!.number}
                          </span>
                        )}
                        <ChevronRight className="size-4 rtl:rotate-180" />
                      </span>
                    </td>
                  </>
                );
                // A fill with a check opens it; any other opens its vehicle's fuel tab.
                return (
                  <LinkRow
                    key={r.id}
                    href={href ?? `/${locale}/vehicles/${r.vehicle.id}?tab=fuel`}
                    label={href ? `FC-${r.check!.number}` : plate(r.vehicle)}
                    className={cn(td, flaggedRow && "bg-warning/5")}
                  >
                    {cells}
                  </LinkRow>
                );
              })}
            </tbody>
          </table>
        </DataTable>
      </div>
    </div>
  );
}

function StatCard({ label, value, sub, warn }: { label: string; value: string; sub?: string; warn?: boolean }) {
  return (
    <Card size="sm">
      <CardContent>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className={cn("mt-1 text-2xl font-semibold tabular-nums", warn && "text-warning-text")}>{value}</p>
        {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
      </CardContent>
    </Card>
  );
}
