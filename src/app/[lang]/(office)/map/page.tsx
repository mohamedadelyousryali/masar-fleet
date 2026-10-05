import { LiveFleetView } from "@/components/map/live-fleet-view";
import { PageHeader } from "@/components/fleet/page-header";
import { db } from "@/db/client";
import { branches } from "@/db/schema";
import { getLiveSnapshot } from "@/db/queries/fleet";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { formatNumber } from "@/lib/format";
import { NoAccess } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";

export default async function MapPage() {
  const gate = await pageAccess("map", await getLocale());
  if (!gate) return <NoAccess />;
  const [t, locale, { now, vehicles }, branchRows] = await Promise.all([
    getDictionary(),
    getLocale(),
    getLiveSnapshot(),
    db.select().from(branches),
  ]);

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
        t={{ map: t.map, movement: t.movement, movementHint: t.movementHint, phase: t.phase, vehicleStatus: t.vehicleStatus }}
      />
    </>
  );
}
