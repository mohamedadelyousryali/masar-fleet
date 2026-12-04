import Link from "next/link";
import { CircleCheck, Clock, List, Plus, Truck, TruckElectric, Upload } from "lucide-react";
import { buttonVariants } from "@/components/atoms/button";
import { PageHeader } from "@/components/organisms/page-header";
import { PlateNumber } from "@/components/atoms/plate-number";
import { DataTable } from "@/components/organisms/data-table";
import { ShipmentHead, ShipmentRow } from "@/components/shipments/shipment-row";
import { PendingImportNotice } from "@/components/shipments/pending-import";
import {
  listShipments,
  pendingImport,
  routeOrder,
} from "@/db/queries/shipments";
import {
  FILTERS,
  matchesFilter,
  needsOrder,
  shipmentNo,
  type Filter,
} from "@/domain/dispatch/shipment";
import { riyadhDayKey } from "@/domain/dispatch/day-plan";
import {
  matches,
  pageSize,
  paginate,
  param,
  plateSearchText,
} from "@/domain/list/query";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { formatDate, formatNumber, requestNow } from "@/lib/format";
import { cn } from "@/lib/utils";
import { getCurrentUser } from "@/lib/session";
import { NoAccess } from "@/components/molecules/no-access";
import { pageAccess } from "@/lib/auth/guard";
import { canAct } from "@/lib/auth/permissions";
import { branchOptions } from "@/db/queries/branches";
import { StatCard, type StatTone } from "@/components/molecules/stat-card";
import { segmentClass, segmentedClass } from "@/components/atoms/segmented";
import { Table, TableBody } from "@/components/molecules/table";

// Shipments (docs/ux/shipments.md): Dispatch and Trips in one table. Every
// shipment today has a vehicle and driver; what falls out of the morning
// plan is under "Needs a vehicle", with the vehicle that can best take it.
export default async function ShipmentsPage({
  searchParams,
}: PageProps<"/[lang]/shipments">) {
  const gate = await pageAccess("shipments", await getLocale());
  if (!gate) return <NoAccess />;
  const sp = await searchParams;
  const now = new Date(requestNow());
  const todayKey = riyadhDayKey(now);
  const dayKey = /^\d{4}-\d{2}-\d{2}$/.test(param(sp, "day"))
    ? param(sp, "day")
    : todayKey;
  const [t, locale, user, data] = await Promise.all([
    getDictionary(),
    getLocale(),
    getCurrentUser(),
    listShipments(dayKey === todayKey ? null : dayKey, now),
  ]);
  const [branchOpts, pending] = await Promise.all([
    branchOptions(locale),
    user ? pendingImport(user.id) : Promise.resolve([]),
  ]);
  const ts = t.shipments;
  const n = (x: number) => formatNumber(x, locale);
  const name = (x: { nameAr: string; nameEn: string }) =>
    locale === "ar" ? x.nameAr : x.nameEn;
  const mayAct = !!user && canAct(user.role, "shipments");

  // The Dispatcher starts from what needs a vehicle; everyone else sees all.
  const fParam = param(sp, "f") as Filter;
  const f: Filter = FILTERS.includes(fParam)
    ? fParam
    : user?.role === "dispatcher"
      ? "needs"
      : "all";
  const view = param(sp, "view") === "vehicle" ? "vehicle" : "list";
  const q = param(sp, "q");
  const branch = param(sp, "branch");
  const vehicle = param(sp, "vehicle");

  // Links keep every other filter: they live in the URL.
  const link = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries(sp))
      if (typeof v === "string" && v) next.set(k, v);
    next.delete("page");
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    const qs = next.toString();
    return qs ? `?${qs}` : "?";
  };

  // Search, branch and vehicle narrow everything below, tiles included.
  const scoped = data.rows.filter((r) => {
    if (branch && r.branchId !== branch) return false;
    if (vehicle && r.vehicleId !== vehicle) return false;
    return matches(
      q,
      shipmentNo(r.number),
      r.customerAr,
      r.customerEn,
      r.customerRef,
      r.driver?.nameAr,
      r.driver?.nameEn,
      ...(r.vehicle
        ? plateSearchText(r.vehicle.plateLetters, r.vehicle.plateNumber)
        : []),
    );
  });
  const count = (x: Filter) =>
    scoped.filter((r) => matchesFilter(r.state, x)).length;
  const filtered = scoped
    .filter((r) => matchesFilter(r.state, f))
    .sort((a, b) =>
      a.state.needsVehicle !== b.state.needsVehicle
        ? Number(b.state.needsVehicle) - Number(a.state.needsVehicle)
        : a.state.needsVehicle
          ? needsOrder(a, b)
          : a.windowStart.getTime() - b.windowStart.getTime() ||
            a.number - b.number,
    );
  const size = pageSize(param(sp, "size"));
  const p = paginate(filtered, param(sp, "page"), size);
  // By vehicle shows every group on one page.
  const pg =
    view === "list"
      ? p
      : {
          page: 1,
          pages: 1,
          total: filtered.length,
          from: filtered.length ? 1 : 0,
          to: filtered.length,
        };

  // Day: today and the six days before it.
  const dayOpts = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getTime() - (i + 1) * 86_400_000);
    return { value: riyadhDayKey(d), label: formatDate(d, locale) };
  });
  const vehicleOpts = data.vehicles
    .filter((v) => !branch || v.branchId === branch)
    .map((v) => ({ value: v.id, label: `${v.plateNumber} ${v.plateLetters}` }));

  // Four tiles, and they are the filters: click to select, again to clear.
  const total = scoped.filter((r) => r.status !== "cancelled").length;
  const c = { needs: count("needs"), down: count("down"), late: count("late"), delivered: count("delivered") };
  const tiles: { key: keyof typeof c; icon: typeof Truck; tone: StatTone; value: string }[] = [
    { key: "needs", icon: Truck, tone: c.needs ? "warn" : "muted", value: n(c.needs) },
    { key: "down", icon: TruckElectric, tone: c.down ? "danger" : "muted", value: n(c.down) },
    { key: "late", icon: Clock, tone: c.late ? "warn" : "muted", value: n(c.late) },
    { key: "delivered", icon: CircleCheck, tone: "ok", value: `${n(c.delivered)} / ${n(total)}` },
  ];

  // By vehicle: the same filtered shipments grouped under each route.
  const groups = (() => {
    const map = new Map<string, typeof filtered>();
    for (const r of filtered)
      map.set(r.vehicleId ?? "", [...(map.get(r.vehicleId ?? "") ?? []), r]);
    return [...map.entries()]
      .map(([vehicleId, rows]) => {
        const route = vehicleId ? (data.routes.get(vehicleId) ?? []) : [];
        return {
          vehicleId,
          rows: vehicleId ? rows.sort(routeOrder) : rows.sort(needsOrder),
          vehicle: rows[0].vehicle,
          driver: rows.find((r) => r.driver)?.driver ?? null,
          stops: route.length,
          delivered: route.filter((r) => r.status === "delivered").length,
        };
      })
      .sort((a, b) =>
        a.vehicleId === ""
          ? -1
          : b.vehicleId === ""
            ? 1
            : (a.vehicle?.plateNumber ?? "").localeCompare(
                b.vehicle?.plateNumber ?? "",
              ),
      );
  })();

  const actions = (
      <div className={segmentedClass} data-testid="view-switch">
        {(["list", "vehicle"] as const).map((v) => {
          const Icon = v === "list" ? List : Truck;
          return (
            <Link prefetch={false}
              key={v}
              href={link({ view: v === "list" ? null : v })}
              aria-current={view === v ? "page" : undefined}
              className={segmentClass(view === v)}
            >
              <Icon />
              {ts.view[v]}
            </Link>
          );
        })}
      </div>
  );

  return (
    // The page never scrolls: the table takes the height left and scrolls inside.
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader title={ts.title}>
        {mayAct && (
          <>
            <Link prefetch={false}
              href={`/${locale}/shipments/import`}
              className={cn(buttonVariants({ size: "sm", variant: "secondary" }))}
            >
              <Upload className="icon-size-md" />
              {ts.import.button}
            </Link>
            <Link prefetch={false}
              href={`/${locale}/shipments/new`}
              className={buttonVariants({ size: "sm" })}
            >
              <Plus className="icon-size-md" />
              {ts.new}
            </Link>
          </>
        )}
      </PageHeader>

      {mayAct && pending.length > 0 && (
        <PendingImportNotice
          count={pending.length}
          locale={locale}
          t={ts.pending}
        />
      )}

      <div className="grid shrink-0 grid-cols-2 gap-3 tablet:grid-cols-4">
        {tiles.map((tile) => (
          <StatCard
            key={tile.key}
            icon={tile.icon}
            label={ts.tiles[tile.key]}
            value={tile.value}
            tone={tile.tone}
            href={link({ f: f === tile.key ? "all" : tile.key })}
            active={f === tile.key}
            testId={`tile-${tile.key}`}
          />
        ))}
      </div>

      <div className="mt-4 flex min-h-0 flex-1 flex-col">
        <DataTable
          summary={fill(t.list.showing, {
            from: n(pg.from),
            to: n(pg.to),
            total: n(pg.total),
          })}
          page={pg.page}
          pages={pg.pages}
          size={size}
          empty={pg.total === 0}
          labels={{
            ...t.list,
            search: ts.searchHint,
            noResults:
              f === "needs" || f === "down" ? ts.none : t.list.noResults,
          }}
          filters={[
            {
              key: "day",
              label: ts.filters.day,
              options: dayOpts,
              emptyLabel: ts.filters.today,
            },
            { key: "branch", label: ts.filters.branch, options: branchOpts },
            { key: "vehicle", label: ts.filters.vehicle, options: vehicleOpts },
          ]}
          actions={actions}
        >
          <Table nowrap>
            <ShipmentHead t={t} />
            {view === "list" ? (
              <TableBody>
                {p.rows.map((r) => (
                  <ShipmentRow
                    key={r.id}
                    row={r}
                    t={t}
                    locale={locale}
                    editable={mayAct}
                  />
                ))}
              </TableBody>
            ) : (
              groups.map((g) => (
                <tbody
                  key={g.vehicleId || "none"}
                  className="divide-y divide-subtle border-t-thick border-subtle"
                >
                  <tr className="bg-neutral-subtle/40">
                    <th
                      colSpan={9}
                      className="px-3 py-2 text-start font-normal"
                    >
                      {g.vehicle ? (
                        <span className="flex items-center gap-3">
                          <Link
                            href={`/${locale}/vehicles/${g.vehicle.id}`} prefetch={false}
                            className="rounded-xs hover:opacity-80"
                          >
                            <PlateNumber letters={g.vehicle.plateLetters} number={g.vehicle.plateNumber} row={locale} />
                          </Link>
                          <span>{g.driver ? name(g.driver) : "—"}</span>
                          <span className="text-caption text-tertiary">
                            {fill(ts.groupMeta, {
                              n: n(g.stops),
                              d: n(g.delivered),
                            })}
                          </span>
                        </span>
                      ) : (
                        <span className="font-medium">
                          {ts.noVehicleGroup}{" "}
                          <span className="text-tertiary tabular-nums">
                            ({n(g.rows.length)})
                          </span>
                        </span>
                      )}
                    </th>
                  </tr>
                  {g.rows.map((r) => (
                    <ShipmentRow
                      key={r.id}
                      row={r}
                      t={t}
                      locale={locale}
                      editable={mayAct}
                    />
                  ))}
                </tbody>
              ))
            )}
          </Table>
        </DataTable>
      </div>
    </div>
  );
}
