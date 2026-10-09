import Link from "next/link";
import { Plus, Upload, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/fleet/page-header";
import { PlateNumber } from "@/components/fleet/plate-number";
import { DataTable } from "@/components/ui/data-table";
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
import { formatDate, formatNumber, formatTime, requestNow } from "@/lib/format";
import { cn } from "@/lib/utils";
import { getCurrentUser } from "@/lib/session";
import { NoAccess } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";
import { canAct } from "@/lib/auth/permissions";
import { branchOptions } from "@/db/queries/branches";
import { Figure } from "@/components/ui/figure";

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
  const show = param(sp, "show");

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
  const tiles = [
    { key: "needs" as const, value: n(count("needs")), danger: false },
    {
      key: "down" as const,
      value: n(count("down")),
      danger: count("down") > 0,
    },
    { key: "late" as const, value: n(count("late")), danger: false },
    {
      key: "delivered" as const,
      value: `${n(count("delivered"))} / ${n(total)}`,
      danger: false,
    },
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
    <>
      <div className="flex rounded-lg border p-0.5 text-sm">
        {(["list", "vehicle"] as const).map((v) => (
          <Link prefetch={false}
            key={v}
            href={link({ view: v === "list" ? null : v })}
            className={cn(
              "rounded-md px-3 py-1",
              view === v
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {ts.view[v]}
          </Link>
        ))}
      </div>
    </>
  );

  return (
    // The page never scrolls: the table takes the height left and scrolls inside.
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader title={ts.title}>
        {mayAct && (
          <>
            <Link prefetch={false}
              href={`/${locale}/shipments/import`}
              className={cn(buttonVariants({ size: "sm", variant: "outline" }))}
            >
              <Upload className="size-4" />
              {ts.import.button}
            </Link>
            <Link prefetch={false}
              href={`/${locale}/shipments/new`}
              className={buttonVariants({ size: "sm" })}
            >
              <Plus className="size-4" />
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

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {tiles.map((tile) => {
          const selected = f === tile.key;
          return (
            <Link prefetch={false}
              key={tile.key}
              href={link({ f: selected ? "all" : tile.key })}
              aria-pressed={selected}
              data-tile={tile.key}
              className={cn(
                "rounded-xl border bg-card p-4 transition-colors hover:bg-muted/50",
                tile.danger && "border-danger/40 bg-danger/5",
                selected && "border-foreground ring-2 ring-foreground",
              )}
            >
              <span
                className={cn(
                  "block text-3xl font-semibold tabular-nums",
                  tile.danger && "text-danger",
                )}
              >
                {typeof tile.value === "string" ? <Figure value={tile.value} /> : tile.value}
              </span>
              <span className="mt-1 block text-sm text-muted-foreground">
                {ts.tiles[tile.key]}
              </span>
            </Link>
          );
        })}
      </div>
      {data.isToday && (
        <p className="mt-2 text-end text-xs">
          <Link prefetch={false}
            href={link({ show: show === "free" ? null : "free" })}
            className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            {fill(ts.freeLink, { n: n(data.free.length) })}
          </Link>
        </p>
      )}

      {show === "free" && data.isToday && (
        <Card className="mt-2">
          <CardHeader className="flex flex-row items-start justify-between gap-2">
            <div>
              <CardTitle>{ts.freeTitle}</CardTitle>
              <p className="text-xs text-muted-foreground">{ts.freeHint}</p>
            </div>
            <Link prefetch={false}
              href={link({ show: null })}
              aria-label={ts.close}
              className="rounded-md p-1 hover:bg-muted"
            >
              <X className="size-4" />
            </Link>
          </CardHeader>
          <CardContent>
            {data.free.length === 0 ? (
              <p className="text-sm text-muted-foreground">{ts.noFree}</p>
            ) : (
              <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {data.free.map((v) => (
                  <li
                    key={v.id}
                    className="flex items-center gap-3 rounded-lg bg-muted/50 p-2 text-sm"
                  >
                    <Link href={`/${locale}/vehicles/${v.id}`} prefetch={false}>
                      <PlateNumber
                        letters={v.plateLetters}
                        number={v.plateNumber}
                      />
                    </Link>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">
                        {v.driver && name(v.driver)}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {fill(ts.freeFrom, {
                          time: formatTime(v.freeFrom, locale),
                        })}{" "}
                        · {fill(ts.stopsLeft, { n: n(v.stopsLeft) })} ·{" "}
                        {fill(ts.reasons.spare, { kg: n(v.spareKg) })}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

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
          <table className="w-full text-sm">
            <ShipmentHead t={t} />
            {view === "list" ? (
              <tbody className="divide-y divide-border-subtle">
                {p.rows.map((r) => (
                  <ShipmentRow
                    key={r.id}
                    row={r}
                    t={t}
                    locale={locale}
                    editable={mayAct}
                  />
                ))}
              </tbody>
            ) : (
              groups.map((g) => (
                <tbody
                  key={g.vehicleId || "none"}
                  className="divide-y divide-border-subtle border-t-4 border-border-subtle"
                >
                  <tr className="bg-muted/40">
                    <th
                      colSpan={9}
                      className="px-3 py-2 text-start font-normal"
                    >
                      {g.vehicle ? (
                        <span className="flex items-center gap-3">
                          <Link
                            href={`/${locale}/vehicles/${g.vehicle.id}`} prefetch={false}
                            dir="ltr"
                            className="font-medium tabular-nums hover:underline"
                          >
                            {g.vehicle.plateNumber} {g.vehicle.plateLetters}
                          </Link>
                          <span>{g.driver ? name(g.driver) : "—"}</span>
                          <span className="text-xs text-muted-foreground">
                            {fill(ts.groupMeta, {
                              n: n(g.stops),
                              d: n(g.delivered),
                            })}
                          </span>
                        </span>
                      ) : (
                        <span className="font-medium">
                          {ts.noVehicleGroup}{" "}
                          <span className="text-muted-foreground tabular-nums">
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
          </table>
        </DataTable>
      </div>
    </div>
  );
}
