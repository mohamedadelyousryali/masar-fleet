import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/atoms/card";
import { buttonVariants } from "@/components/atoms/button";
import { Badge } from "@/components/atoms/badge";
import { workOrderTone } from "@/components/fleet/status-tone";
import type { VehicleUpkeep } from "@/db/queries/vehicle-upkeep";
import type { Dictionary } from "@/i18n/dictionary";
import { fill } from "@/i18n/dictionary";
import type { MonitoringDictionary } from "@/i18n/monitoring-dictionary";
import type { Locale } from "@/i18n/config";
import { formatDate, formatNumber, formatTime } from "@/lib/format";
import { StatCard } from "@/components/molecules/stat-card";
import { Droplet, Fuel, Gauge, Receipt, Wallet, Wrench, type LucideIcon } from "lucide-react";
import { PanelLink } from "@/components/organisms/side-panel";

// The vehicle profile's Fuel, Maintenance and Costs tabs
// (docs/ux/monitoring.md). Read only: each row links to where the work is done.
type Props = {
  data: VehicleUpkeep;
  vehicleId: string;
  t: Dictionary;
  tm: MonitoringDictionary;
  locale: Locale;
  can: { fuel: boolean; maintenance: boolean; maintenanceAct: boolean; reports: boolean };
};

const name = (x: { nameAr: string; nameEn: string }, locale: Locale) => (locale === "ar" ? x.nameAr : x.nameEn);
const sar = (n: number, locale: Locale) => formatNumber(Math.round(n), locale);

function Stat({ icon, label, value, hint, testid }: { icon: LucideIcon; label: string; value: string; hint?: string; testid?: string }) {
  return <StatCard icon={icon} label={label} value={value} sub={hint} valueTestId={testid} />;
}

export function FuelTab({ data, t, tm, locale, can }: Props) {
  const tf = tm.fuel;
  const n = (x: number) => formatNumber(x, locale);
  return (
    <div className="space-y-6" data-testid="tab-fuel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-body text-tertiary">{tm.window}</p>
        {can.fuel && (
          <Link prefetch={false} href={`/${locale}/fuel`} className="text-body underline underline-offset-2">
            {tf.all}
          </Link>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3 laptop:grid-cols-4">
        <Stat icon={Fuel} label={tf.fills} value={n(data.fuel.count)} testid="fuel-count" />
        <Stat icon={Droplet} label={tf.liters} value={n(Math.round(data.fuel.liters))} />
        <Stat icon={Wallet} label={tf.sar} value={sar(data.fuel.sar, locale)} />
        <Stat icon={Gauge} label={tf.per100} value={data.fuel.per100km === null ? "—" : n(Math.round(data.fuel.per100km * 10) / 10)} hint={tf.per100Hint} />
      </div>
      {data.fills.length === 0 ? (
        <p className="rounded-xl border border-dashed py-10 text-center text-body text-tertiary">{tf.empty}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-surface">
          <table className="w-full text-body">
            <thead className="bg-neutral-subtle text-tertiary">
              <tr className="[&>th]:px-4 [&>th]:py-3 [&>th]:text-start [&>th]:text-body-strong">
                <th>{tf.when}</th>
                <th>{tf.driver}</th>
                <th>{tf.station}</th>
                <th className="text-end!">{tf.liters}</th>
                <th className="text-end!">{tf.sar}</th>
                <th className="text-end!">{tf.odometer}</th>
                <th>{tf.check}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-subtle">
              {data.fills.map((f) => (
                <tr key={f.id} className="[&>td]:px-4 [&>td]:py-3">
                  <td className="whitespace-nowrap">
                    {formatDate(f.at, locale)} <span className="text-tertiary">{formatTime(f.at, locale)}</span>
                  </td>
                  <td className="whitespace-nowrap">{f.driver ? name(f.driver, locale) : "—"}</td>
                  <td>{locale === "ar" ? f.stationNameAr : f.stationNameEn}</td>
                  <td className="text-end tabular-nums">{n(Math.round(f.liters))}</td>
                  <td className="text-end tabular-nums">{sar(f.amountSar, locale)}</td>
                  <td className="text-end tabular-nums">{n(f.odometerKm)}</td>
                  <td>
                    {f.check &&
                      (() => {
                        const label = f.check.verdict ? fill(tf.checkDone, { verdict: t.verdict[f.check.verdict] }) : tf.checkWaiting;
                        const badge = <Badge dot tone={f.check.verdict === "fraud" ? "danger" : f.check.verdict ? "info" : "warning"}>{label}</Badge>;
                        return can.fuel ? (
                          <Link prefetch={false} href={`/${locale}/fuel/${f.check.incidentId}`} data-testid="fill-check">
                            {badge}
                          </Link>
                        ) : (
                          badge
                        );
                      })()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function MaintenanceTab({ data, vehicleId, t, tm, locale, can, woHref, activeWo }: Props & { woHref?: (id: string) => string; activeWo?: string }) {
  const tw = tm.maintenance;
  const open = (href: string, children: React.ReactNode, className?: string) =>
    can.maintenance ? (
      <Link prefetch={false} href={href} className={className ?? "hover:underline"}>
        {children}
      </Link>
    ) : (
      children
    );
  return (
    <div className="space-y-6" data-testid="tab-maintenance">
      {data.openIssues.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>{tw.reports}</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <ul className="divide-y border-t">
              {data.openIssues.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-body">
                  <span>
                    <span className="font-medium">{t.issueCategory[i.category]}</span>
                    {(i.descriptionAr || i.descriptionEn) && <> · {locale === "ar" ? i.descriptionAr ?? i.descriptionEn : i.descriptionEn ?? i.descriptionAr}</>}
                    <span className="block text-caption text-tertiary">
                      {i.reporter && <>{fill(tw.reportBy, { name: name(i.reporter, locale) })} · </>}
                      {formatDate(i.createdAt, locale)}
                    </span>
                  </span>
                  {can.maintenanceAct && (
                    <Link prefetch={false} href={`/${locale}/maintenance/new?vehicle=${vehicleId}&issue=${i.id}`} className={buttonVariants({ size: "sm" })}>
                      {tw.openWo}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-medium">{tw.workOrders}</h2>
        {can.maintenance && (
          <Link prefetch={false} href={`/${locale}/maintenance`} className="text-body underline underline-offset-2">
            {tw.all}
          </Link>
        )}
      </div>
      {data.workOrders.length === 0 ? (
        <p className="rounded-xl border border-dashed py-10 text-center text-body text-tertiary">{tw.empty}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-surface">
          <table className="w-full text-body">
            <thead className="bg-neutral-subtle text-tertiary">
              <tr className="[&>th]:px-4 [&>th]:py-3 [&>th]:text-start [&>th]:text-body-strong">
                <th>{tw.number}</th>
                <th>{tw.title}</th>
                <th>{tw.workshop}</th>
                <th>{tw.status}</th>
                <th className="text-end!">{tw.cost}</th>
                <th>{tw.dates}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-subtle">
              {data.workOrders.map((w) => (
                <tr key={w.id} className="[&>td]:px-4 [&>td]:py-3" data-testid="vehicle-wo">
                  <td dir="ltr" className="text-start font-medium whitespace-nowrap">
                    {woHref ? (
                      <PanelLink href={woHref(w.id)} aria-current={w.id === activeWo || undefined} className="hover:underline aria-[current]:text-brand">
                        WO-{w.number}
                      </PanelLink>
                    ) : (
                      open(`/${locale}/maintenance/${w.id}`, `WO-${w.number}`)
                    )}
                  </td>
                  <td>{locale === "ar" ? w.titleAr : w.titleEn}</td>
                  <td className="whitespace-nowrap">{w.workshop ? name(w.workshop, locale) : "—"}</td>
                  <td>
                    <Badge dot tone={workOrderTone[w.status]}>{t.woStatus[w.status]}</Badge>
                  </td>
                  <td className="text-end tabular-nums">{w.costSar === null ? "—" : sar(w.costSar, locale)}</td>
                  <td className="whitespace-nowrap text-tertiary">
                    {formatDate(w.createdAt, locale)}
                    {w.closedAt && <> – {formatDate(w.closedAt, locale)}</>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function CostsTab({ data, tm, locale, can }: Props) {
  const tc = tm.costs;
  const c = data.costs;
  const n = (x: number) => formatNumber(x, locale);
  return (
    <div className="space-y-6" data-testid="tab-costs">
      <p className="text-body text-tertiary">{tm.window}</p>
      <div className="grid grid-cols-2 gap-3 laptop:grid-cols-4">
        <Stat icon={Fuel} label={`${tc.fuel} · ${tm.fuel.sar}`} value={sar(c.fuelSar, locale)} />
        <Stat icon={Wrench} label={`${tc.maintenance} · ${tm.fuel.sar}`} value={sar(c.maintenanceSar, locale)} hint={tc.maintenanceHint} />
        <Stat icon={Receipt} label={`${tc.total} · ${tm.fuel.sar}`} value={sar(c.total, locale)} testid="cost-total" />
        <Stat
          icon={Gauge}
          label={tc.perKm}
          value={c.perKm === null ? "—" : n(Math.round(c.perKm * 100) / 100)}
          hint={c.perKm === null ? tc.unknownKm : fill(tc.km, { km: n(c.km) })}
        />
      </div>
      {c.total > 0 && (
        <Card>
          <CardContent>
            {/* One stacked bar: the share of fuel vs maintenance in the window. */}
            <div className="flex h-3 gap-0.5 overflow-hidden rounded-full">
              <span className="bg-chart-1" style={{ width: `${(c.fuelSar / c.total) * 100}%` }} />
              <span className="bg-chart-2" style={{ width: `${(c.maintenanceSar / c.total) * 100}%` }} />
            </div>
            <div className="mt-2 flex flex-wrap gap-4 text-caption text-tertiary">
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-xs bg-chart-1" />
                {tc.fuel} · {n(Math.round((c.fuelSar / c.total) * 100))}%
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-xs bg-chart-2" />
                {tc.maintenance} · {n(Math.round((c.maintenanceSar / c.total) * 100))}%
              </span>
            </div>
          </CardContent>
        </Card>
      )}
      {can.reports && (
        <Card size="sm">
          <CardHeader>
            <CardDescription className="flex flex-wrap items-center justify-between gap-2">
              {tc.reports}
              <Link prefetch={false} href={`/${locale}/reports`} className={buttonVariants({ size: "sm", variant: "secondary" })}>
                {tc.openReports}
              </Link>
            </CardDescription>
          </CardHeader>
        </Card>
      )}
    </div>
  );
}
