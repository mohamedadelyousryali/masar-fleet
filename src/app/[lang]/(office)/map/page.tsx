import { LiveFleetView } from "@/components/map/live-fleet-view";
import { PageHeader } from "@/components/fleet/page-header";
import { db } from "@/db/client";
import { branches } from "@/db/schema";
import { getLiveSnapshot } from "@/db/queries/fleet";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { formatNumber } from "@/lib/format";
import { NoAccess } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";
import { canView } from "@/lib/auth/permissions";
import { activeIncidentByVehicle } from "@/db/queries/vehicle-upkeep";
import { getMonitoringDictionary } from "@/i18n/monitoring-dictionary";
import { param } from "@/domain/list/query";
import { MOVEMENTS } from "@/components/fleet/movement";

export default async function MapPage({ searchParams }: PageProps<"/[lang]/map">) {
  const gate = await pageAccess("map", await getLocale());
  if (!gate) return <NoAccess />;
  const [t, locale, { now, vehicles }, branchRows, incidents, sp] = await Promise.all([
    getDictionary(),
    getLocale(),
    getLiveSnapshot(),
    db.select().from(branches),
    activeIncidentByVehicle(),
    searchParams,
  ]);
  const tm = getMonitoringDictionary(locale);
  // The filters live in the URL (docs/ux/monitoring.md); unknown values fall back.
  const branch = param(sp, "branch");
  const movement = param(sp, "movement");
  const filters = {
    branch: branchRows.some((b) => b.id === branch) ? branch : "all",
    movement: (MOVEMENTS as readonly string[]).includes(movement) ? (movement as (typeof MOVEMENTS)[number]) : ("all" as const),
    view: param(sp, "view") === "list" ? ("list" as const) : ("map" as const),
  };

  return (
    <>
      <PageHeader
        title={t.map.title}
        description={fill(t.map.subtitle, { count: formatNumber(vehicles.length, locale) })}
      />
      {/* The server renders the first frame; the client then keeps it live. */}
      <LiveFleetView
        initial={vehicles}
        initialNow={now}
        branches={branchRows}
        locale={locale}
        filters={filters}
        incidents={incidents}
        canMessage={canView(gate.user.role, "messages")}
        t={{ map: t.map, movement: t.movement, movementHint: t.movementHint, phase: t.phase, vehicleStatus: t.vehicleStatus, alertType: t.alertType }}
        tm={tm.map}
      />
    </>
  );
}
