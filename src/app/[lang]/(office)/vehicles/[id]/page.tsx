import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/atoms/card";
import { PlateNumber, plateText } from "@/components/atoms/plate-number";
import { PageHeader } from "@/components/organisms/page-header";
import { Badge } from "@/components/atoms/badge";
import { expiryTone, vehicleStatusTone } from "@/components/fleet/status-tone";
import { movementTone } from "@/components/fleet/movement";
import { VehicleCompliance } from "@/components/compliance/vehicle-compliance";
import { getVehicle } from "@/db/queries/fleet";
import { vehicleRouteToday } from "@/db/queries/shipments";
import { shipmentNo } from "@/domain/dispatch/shipment";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { formatDate, formatNumber, formatTime, requestNow } from "@/lib/format";
import { cn } from "@/lib/utils";
import { NoAccess } from "@/components/molecules/no-access";
import { pageAccess } from "@/lib/auth/guard";
import { accessTo } from "@/lib/auth/permissions";
import { vehicleUpkeep } from "@/db/queries/vehicle-upkeep";
import { getMonitoringDictionary } from "@/i18n/monitoring-dictionary";
import { CostsTab, FuelTab, MaintenanceTab } from "@/components/fleet/vehicle-upkeep";
import { WorkOrderPanel } from "@/components/maintenance/board-panel";
import { PanelHost } from "@/components/organisms/side-panel";
import { getWorkOrder } from "@/db/queries/ops";
import { isPreventive } from "@/domain/maintenance/faults";
import { getMaintenanceDictionary } from "@/i18n/maintenance-dictionary";
import { getThresholds } from "@/server/settings";

// Tabs from the IA (D3). Fuel, Maintenance and Costs read the last 30 days
// (docs/ux/monitoring.md).
const TABS = ["overview", "documents", "activity", "trips", "fuel", "maintenance", "costs"] as const;
type Tab = (typeof TABS)[number];
const UPKEEP_TABS: Tab[] = ["fuel", "maintenance", "costs"];

export default async function VehicleProfile({ params, searchParams }: PageProps<"/[lang]/vehicles/[id]">) {
  const gate = await pageAccess("vehicles", await getLocale());
  if (!gate) return <NoAccess />;
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const tab: Tab = TABS.includes(sp.tab as Tab) ? (sp.tab as Tab) : "overview";
  const [t, locale, v, route] = await Promise.all([getDictionary(), getLocale(), getVehicle(id), vehicleRouteToday(id)]);
  if (!v) notFound();
  const upkeep = UPKEEP_TABS.includes(tab) ? await vehicleUpkeep(v.id, new Date(requestNow())) : null;
  const role = gate.user.role;
  const can = {
    fuel: !!accessTo(role, "fuel"),
    maintenance: !!accessTo(role, "maintenance"),
    maintenanceAct: accessTo(role, "maintenance") === "act",
    reports: !!accessTo(role, "reports"),
  };
  // A work order opens in the side panel right here (?tab=maintenance&wo=<id>).
  const woHref = (wo?: string) => `/${locale}/vehicles/${v.id}?tab=maintenance${wo ? `&wo=${encodeURIComponent(wo)}` : ""}`;
  const woId = tab === "maintenance" && can.maintenance && typeof sp.wo === "string" ? sp.wo : "";
  const [openWo, limits] = woId ? await Promise.all([getWorkOrder(woId), getThresholds()]) : [null, null];
  const panelWo = openWo && openWo.vehicleId === v.id ? openWo : null;
  const upkeepProps = upkeep && { data: upkeep, vehicleId: v.id, t, tm: getMonitoringDictionary(locale), locale, can, woHref: can.maintenance ? woHref : undefined, activeWo: panelWo?.id };

  const tp = t.profile;
  const n = (x: number) => formatNumber(x, locale);
  const name = (x: { nameAr: string; nameEn: string }) => (locale === "ar" ? x.nameAr : x.nameEn);
  const place = v.live.destination ? name(v.live.destination) : "";
  const time = (ms: number) =>
    new Intl.DateTimeFormat(locale === "ar" ? "ar-SA" : "en-SA", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Riyadh" }).format(ms);

  // Today's route: the vehicle's stops in order (Dispatch plate links land here).
  const tr = t.shipments.route;
  const stageTone = { delivered: "success", on_the_way: "info", next: "warning", later: "neutral", failed: "danger" } as const;
  const routeCard = (
    <Card className="laptop:col-span-2">
      <CardHeader>
        <CardTitle>{tr.title}</CardTitle>
      </CardHeader>
      <CardContent>
        {route.length === 0 ? (
          <p className="text-body text-tertiary">{tr.empty}</p>
        ) : (
          <ol className="divide-y">
            {route.map((stop, i) => (
              <li key={stop.id} className="flex flex-wrap items-center gap-3 py-2 text-body">
                <span className="w-5 text-caption font-semibold text-tertiary tabular-nums">{n(i + 1)}</span>
                <span className="min-w-0 flex-1">
                  <Link prefetch={false} href={`/${locale}/shipments/${stop.id}`} className="block truncate hover:underline">
                    {locale === "ar" ? stop.customerAr : stop.customerEn} · {stop.pickup && name(stop.pickup)} {locale === "ar" ? "←" : "→"} {stop.place && name(stop.place)}
                  </Link>
                  <span className="block text-caption text-tertiary">
                    <span dir="ltr">{shipmentNo(stop.number)}</span> · {formatTime(stop.windowStart, locale)} – {formatTime(stop.windowEnd, locale)}
                    {stop.plannedAt && <> · {fill(tr.planned, { time: formatTime(stop.plannedAt, locale) })}</>}
                  </span>
                </span>
                <Badge dot tone={stageTone[stop.stage]}>{tr.stage[stop.stage]}</Badge>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );

  return (
    <>
      <PageHeader
        title={plateText(v.plateLetters, v.plateNumber, locale)}
        parent={{ label: t.vehicles.title, href: `/${locale}/vehicles` }} ownHeading
      />

      <header className="mb-6 flex flex-wrap items-center gap-4">
        <PlateNumber letters={v.plateLetters} number={v.plateNumber} className="text-body" />
        <div>
          {/* Availability is the business decision about this vehicle, so it
              sits with its name. Movement is live telemetry and lives in the
              "Right now" card (D6: the two are never merged). */}
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-heading">
              {v.make} {v.model}
            </h1>
            <Badge dot tone={vehicleStatusTone[v.status]}>{t.vehicleStatus[v.status]}</Badge>
          </div>
          <p className="text-body text-tertiary">
            {t.vehicleType[v.type]} · {name(v.branch)}
          </p>
        </div>
      </header>

      <VehicleCompliance vehicleId={v.id} t={t} locale={locale} />

      <nav className="mb-6 flex gap-1 overflow-x-auto border-b">
        {TABS.map((key) => (
          <Link prefetch={false}
            key={key}
            href={`?tab=${key}`}
            scroll={false}
            className={cn(
              "-mb-px border-b-medium px-3 py-2 text-body whitespace-nowrap",
              key === tab ? "border-brand font-medium text-default" : "border-transparent text-tertiary hover:text-default"
            )}
          >
            {tp.tabs[key]}
          </Link>
        ))}
      </nav>

      {tab === "overview" && (
        <div className="grid gap-6 laptop:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>{tp.liveNow}</CardTitle>
              <CardAction>
                <Badge dot tone={movementTone[v.live.movement]}>{t.movement[v.live.movement]}</Badge>
              </CardAction>
            </CardHeader>
            <CardContent>
              <p className="mb-4 text-body">{t.phase[v.live.phase].replace("{place}", place)}</p>
              <Specs
                rows={[
                  [t.map.driver, v.driver ? name(v.driver) : t.map.noDriver],
                  [t.map.speed, `${n(v.live.speedKmh)} ${t.map.kmh}`],
                  [t.map.fuel, `${n(v.live.fuelPct)}%`],
                  [t.vehicles.odometer, `${n(v.live.odometerKm)} ${t.vehicles.km}`],
                ]}
              />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>{tp.specs}</CardTitle>
            </CardHeader>
            <CardContent>
              <Specs
                rows={[
                  [tp.make, `${v.make} ${v.model}`],
                  [tp.type, t.vehicleType[v.type]],
                  [tp.year, String(v.year)],
                  [tp.capacity, `${n(v.capacityKg)} ${tp.kg}`],
                  [tp.tank, `${n(v.tankLiters)} ${tp.liters}`],
                  [tp.vin, v.vin, true],
                  [tp.sequence, v.sequenceNumber, true],
                ]}
              />
            </CardContent>
          </Card>
          {routeCard}
        </div>
      )}

      {tab === "trips" && routeCard}

      {tab === "documents" && (
        <div className="overflow-x-auto rounded-xl border bg-surface">
          <table className="w-full text-body">
            <thead className="bg-neutral-subtle text-tertiary">
              <tr className="[&>th]:px-4 [&>th]:py-3 [&>th]:text-start [&>th]:text-body-strong">
                <th>{t.vehicles.documents}</th>
                <th>{tp.documentNumber}</th>
                <th>{tp.expires}</th>
                <th>{tp.docStatus}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-subtle">
              {v.documents.map((d) => (
                <tr key={d.id} className="[&>td]:px-4 [&>td]:py-3">
                  <td className="font-medium">{t.documentType[d.type]}</td>
                  <td dir="ltr" className="text-start font-mono text-caption">
                    {d.number}
                  </td>
                  <td className="whitespace-nowrap">{formatDate(d.expiresAt, locale)}</td>
                  <td>
                    <Badge dot tone={expiryTone[d.status]}>{t.expiry[d.status]}</Badge>
                    <div className="mt-1 text-caption text-tertiary">
                      {d.days >= 0 ? fill(tp.daysLeft, { days: n(d.days) }) : fill(tp.daysAgo, { days: n(-d.days) })}
                      {d.status !== "valid" && (
                        <Link prefetch={false} href={`/${locale}/compliance/documents/${d.id}`} className="ms-2 text-default underline underline-offset-2">
                          {t.compliance.renew}
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "activity" && (
        <Card>
          <CardContent>
            {v.activity.length === 0 ? (
              <p className="text-body text-tertiary">{tp.activityEmpty}</p>
            ) : (
              <>
                <p className="mb-4 text-caption text-tertiary">{tp.activityHint}</p>
                <ol className="relative border-s ps-5">
                  {v.activity.map((e) => (
                    <li key={e.at} className="mb-4 last:mb-0">
                      <span className="absolute -start-1.5 mt-1.5 size-3 rounded-full border-medium border-(--color-bg-surface) bg-brand-solid" />
                      <p className="text-body">
                        {t.phase[e.phase].replace("{place}", e.destination ? name(e.destination) : "")}
                      </p>
                      <time className="text-caption text-tertiary">{time(e.at)}</time>
                    </li>
                  ))}
                </ol>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "fuel" && upkeepProps && <FuelTab {...upkeepProps} />}
      {tab === "maintenance" && upkeepProps && (
        <PanelHost hasPanel={Boolean(panelWo)} width={500}>
          <MaintenanceTab {...upkeepProps} />
          {panelWo && limits && (
            <WorkOrderPanel
              wo={panelWo}
              type={panelWo.incidentId ? "incident" : isPreventive(panelWo) ? "preventive" : "repair"}
              closeHref={woHref()}
              canAct={can.maintenanceAct}
              role={role}
              limits={limits}
              t={t}
              mt={getMaintenanceDictionary(locale)}
              locale={locale}
              now={requestNow()}
            />
          )}
        </PanelHost>
      )}
      {tab === "costs" && upkeepProps && <CostsTab {...upkeepProps} />}
    </>
  );
}

function Specs({ rows }: { rows: [string, string, boolean?][] }) {
  return (
    <dl className="divide-y text-body">
      {rows.map(([label, value, ltr]) => (
        <div key={label} className="flex justify-between gap-4 py-2">
          <dt className="text-tertiary">{label}</dt>
          <dd dir={ltr ? "ltr" : undefined} className={cn("text-end", ltr && "font-mono text-caption")}>
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
