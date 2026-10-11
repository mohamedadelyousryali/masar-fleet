import Link from "next/link";
import { TrendingUp, Upload } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { InfoTip } from "@/components/ui/info-tip";
import { PageHeader } from "@/components/fleet/page-header";
import { PlateNumber, plateText } from "@/components/fleet/plate-number";
import { StatusBadge } from "@/components/fleet/status-badge";
import { DataTable } from "@/components/ui/data-table";
import { describeFlag } from "@/components/incidents/describe";
import { fuelFillExtras, listFuel, type FuelRow } from "@/db/queries/ops";
import { FillPanel } from "@/components/fuel/fill-panel";
import { FillRow, PanelHost } from "@/components/fuel/fill-panel-client";
import {
  matches,
  pageSize,
  paginate,
  param,
  plateSearchText,
} from "@/domain/list/query";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { formatDate, formatNumber, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { NoAccess, ViewOnlyNote } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";
import { Figure } from "@/components/ui/figure";

const PERIODS = ["7", "30", "90"] as const;

// Fuel (docs/ux/fuel.md): one table of every fill-up in the period. A check
// is a status on its row, not a separate list; waiting ones sit on top. The
// only filters are the period and Flagged. Status says where a flagged fill
// stands; the Reason column says why. Four cards above sum up the period.
// A flagged row opens the side panel beside the table (?fill=<id>).
export default async function FuelPage({
  searchParams,
}: PageProps<"/[lang]/fuel">) {
  const gate = await pageAccess("fuel", await getLocale());
  if (!gate) return <NoAccess />;
  const sp = await searchParams;
  const period = (PERIODS as readonly string[]).includes(param(sp, "days"))
    ? param(sp, "days")
    : "7";
  const [t, locale, data] = await Promise.all([
    getDictionary(),
    getLocale(),
    listFuel(Number(period)),
  ]);
  const tf = t.fuel;
  const n = (x: number) => formatNumber(x, locale);
  const name = (x: { nameAr: string; nameEn: string }) =>
    locale === "ar" ? x.nameAr : x.nameEn;
  const plate = (v: { plateNumber: string; plateLetters: string }) =>
    plateText(v.plateLetters, v.plateNumber, locale);
  const when = (d: Date) => (
    <>
      {formatDate(d, locale)}{" "}
      <span className="text-muted-foreground">{formatTime(d, locale)}</span>
    </>
  );
  const q = param(sp, "q");
  const flaggedOnly = param(sp, "flagged") === "1";
  const size = pageSize(param(sp, "size"));
  const p = paginate(
    data.rows.filter((r) => {
      if (flaggedOnly && !r.attention) return false;
      return matches(
        q,
        r.check ? `FC-${r.check.number}` : null,
        r.stationNameAr,
        r.stationNameEn,
        r.driver?.nameAr,
        r.driver?.nameEn,
        ...plateSearchText(r.vehicle.plateLetters, r.vehicle.plateNumber),
      );
    }),
    param(sp, "page"),
    size,
  );

  // The cards count fills in the period only.
  const inPeriod = data.rows.filter((r) => r.inPeriod);
  const flagged = data.rows.filter((r) => r.attention);
  const sum = (rows: typeof inPeriod) =>
    rows.reduce((a, r) => a + r.amountSar, 0);
  const sar = (x: number) => fill(tf.cards.sar, { n: n(Math.round(x)) });
  const highUse = new Set(
    inPeriod
      .filter((r) => r.flags.some((f) => f.kind === "high_consumption"))
      .map((r) => r.vehicleId),
  ).size;
  const byVehicle = Map.groupBy(inPeriod, (r) => r.vehicleId);
  // Fuel cost per km: per vehicle, the distance between its first and last
  // odometer reading, and what was paid after the first fill (that one
  // bought kilometres driven before the period).
  let km = 0;
  let kmSar = 0;
  for (const fills of byVehicle.values()) {
    if (fills.length < 2) continue;
    const sorted = fills.toSorted((a, b) => a.odometerKm - b.odometerKm);
    km += sorted.at(-1)!.odometerKm - sorted[0].odometerKm;
    kmSar += sum(sorted.slice(1));
  }
  const info = (text: string) => ({ text, label: tf.cards.how });

  // The side panel: the open fill and its view live in the URL.
  const href = (changes: Record<string, string | null>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries(sp))
      if (typeof v === "string" && k !== "fill" && k !== "view") u.set(k, v);
    for (const [k, v] of Object.entries(changes)) if (v) u.set(k, v);
    const qs = u.toString();
    return `/${locale}/fuel${qs ? `?${qs}` : ""}`;
  };
  const openId = param(sp, "fill");
  const open = openId
    ? (data.rows.find((r) => r.id === openId && r.flags.length > 0) ?? null)
    : null;
  const extras = open ? await fuelFillExtras(open, data.since) : null;
  const state = (r: FuelRow) =>
    r.waiting ? (
      <StatusBadge tone="info">{tf.state.waitingReply}</StatusBadge>
    ) : r.attention ? (
      <StatusBadge tone="warn">{tf.state.attention}</StatusBadge>
    ) : (
      <StatusBadge tone="neutral">{tf.state.reviewed}</StatusBadge>
    );

  const th =
    "[&>th]:px-3 [&>th]:py-3 [&>th]:text-start [&>th]:text-[13px] [&>th]:font-medium [&>th]:whitespace-nowrap";
  const td = "[&>td]:px-3 [&>td]:py-3 [&>td]:whitespace-nowrap";

  return (
    // The page never scrolls: the table takes the height left and scrolls inside.
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader title={tf.title}>
        <Link prefetch={false}
          href={`/${locale}/reports?tab=fuel`}
          className={buttonVariants({ size: "sm", variant: "outline" })}
        >
          <TrendingUp className="size-4 rtl:-scale-x-100" />
          {tf.trends}
        </Link>
        {gate.canAct && (
          <Link prefetch={false}
            href={`/${locale}/fuel/import`}
            className={buttonVariants({ size: "sm" })}
          >
            <Upload className="size-4" />
            {tf.import.button}
          </Link>
        )}
      </PageHeader>
      {!gate.canAct && <ViewOnlyNote />}

      <PanelHost hasPanel={Boolean(open && extras)}>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCard
              label={tf.cards.spend}
              info={info(tf.cards.info.spend)}
              value={sar(sum(inPeriod))}
              sub={fill(tf.cards.liters, {
                n: n(Math.round(inPeriod.reduce((a, r) => a + r.liters, 0))),
              })}
            />
            <StatCard
              label={tf.cards.perKm}
              info={info(tf.cards.info.perKm)}
              value={
                km > 0
                  ? fill(tf.cards.perKmValue, {
                      n: formatNumber(
                        Math.round((kmSar / km) * 100) / 100,
                        locale,
                      ),
                    })
                  : "—"
              }
              sub={km > 0 ? undefined : tf.cards.perKmNone}
            />
            <StatCard
              label={tf.cards.perVehicle}
              info={info(tf.cards.info.perVehicle)}
              value={byVehicle.size ? sar(sum(inPeriod) / byVehicle.size) : "—"}
              sub={fill(tf.cards.vehicles, { n: n(byVehicle.size) })}
            />
            <StatCard
              label={tf.cards.highUse}
              info={info(tf.cards.info.highUse)}
              value={n(highUse)}
              warn={highUse > 0}
            />
          </div>

          <div className="flex min-h-0 flex-1 flex-col">
            <DataTable
              summary={fill(t.list.showing, {
                from: n(p.from),
                to: n(p.to),
                total: n(p.total),
              })}
              page={p.page}
              pages={p.pages}
              size={size}
              empty={p.total === 0}
              labels={{ ...t.list, search: tf.search }}
              filters={[
                {
                  key: "days",
                  label: tf.filters.period,
                  options: PERIODS.filter((x) => x !== "7").map((x) => ({
                    value: x,
                    label: tf.periods[x],
                  })),
                  emptyLabel: tf.periods["7"],
                },
                {
                  key: "flagged",
                  label: `${tf.filters.flagged} (${n(flagged.length)})`,
                  toggle: true,
                },
              ]}
            >
              <table className="w-full min-w-[calc(100cqw-2px)] text-sm">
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
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {p.rows.map((r) => {
                    const flaggedRow = r.flags.length > 0;
                    const cells = (
                      <>
                        <td className="tabular-nums">{when(r.at)}</td>
                        <td>
                          <Link
                            href={`/${locale}/vehicles/${r.vehicle.id}`}
                            prefetch={false}
                            className="inline-flex"
                          >
                            <PlateNumber
                              letters={r.vehicle.plateLetters}
                              number={r.vehicle.plateNumber}
                              row={locale}
                            />
                          </Link>
                        </td>
                        <td className="max-w-40 truncate">
                          {r.driver ? name(r.driver) : "—"}
                        </td>
                        <td className="max-w-48 truncate">
                          {locale === "ar" ? r.stationNameAr : r.stationNameEn}
                        </td>
                        <td className="text-end tabular-nums">
                          {n(Math.round(r.liters))}
                        </td>
                        <td className="text-end tabular-nums">
                          {n(Math.round(r.amountSar))}
                        </td>
                        <td>
                          {r.flags.length ? (
                            <span
                              className="flex flex-wrap gap-1"
                              title={r.flags
                                .map((f) => describeFlag(f, t, locale))
                                .join(" · ")}
                            >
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
                            state(r)
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                      </>
                    );
                    return flaggedRow ? (
                      <FillRow
                        key={r.id}
                        href={href({ fill: r.id })}
                        active={r.id === open?.id}
                        label={`${plate(r.vehicle)} · ${formatDate(r.at, locale)}`}
                        className={cn(td, r.attention && "bg-warning/5")}
                      >
                        {cells}
                      </FillRow>
                    ) : (
                      <tr key={r.id} className={td}>
                        {cells}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </DataTable>
          </div>
        </div>
        {open && extras && (
          <FillPanel
            row={open}
            extras={extras}
            rows={data.rows}
            view={param(sp, "view") === "chat" ? "chat" : "details"}
            hrefs={{
              close: href({}),
              details: href({ fill: open.id }),
              chat: href({ fill: open.id, view: "chat" }),
            }}
            canAct={gate.canAct}
            t={t}
            locale={locale}
          />
        )}
      </PanelHost>
    </div>
  );
}

function StatCard({
  label,
  info,
  value,
  sub,
  warn,
}: {
  label: string;
  info: { text: string; label: string };
  value: string;
  sub?: string;
  warn?: boolean;
}) {
  return (
    <Card size="sm">
      <CardContent>
        {/* One line each, so the cards keep their height as the panel
            narrows them. */}
        <p className="flex items-center gap-1.5 text-xs whitespace-nowrap text-muted-foreground">
          <span className="truncate" title={label}>
            {label}
          </span>
          <InfoTip text={info.text} label={info.label} />
        </p>
        <p
          className={cn(
            "mt-1 truncate text-2xl font-semibold tabular-nums",
            warn && "text-warning-text",
          )}
        >
          {typeof value === "string" ? <Figure value={value} /> : value}
        </p>
        {sub && (
          <p
            className="mt-0.5 truncate text-xs text-muted-foreground"
            title={sub}
          >
            {sub}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
