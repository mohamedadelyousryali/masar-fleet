import Link from "next/link";
import { Plus, Upload, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/fleet/page-header";
import { PlateNumber } from "@/components/fleet/plate-number";
import { ListShell } from "@/components/fleet/list-shell";
import { listText } from "@/components/fleet/list-labels";
import { ShipmentRow } from "@/components/shipments/shipment-row";
import { listShipments, routeOrder } from "@/db/queries/shipments";
import { FILTERS, matchesFilter, needsOrder, shipmentNo, type Filter } from "@/domain/dispatch/shipment";
import { riyadhDayKey } from "@/domain/dispatch/day-plan";
import { matches, paginate, param, plateSearchText } from "@/domain/list/query";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { formatDate, formatNumber, formatTime, requestNow } from "@/lib/format";
import { cn } from "@/lib/utils";
import { getCurrentUser } from "@/lib/session";
import { NoAccess } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";
import { canAct } from "@/lib/auth/permissions";
import { branchOptions } from "@/db/queries/branches";

// Shipments (docs/ux/shipments.md): Dispatch and Trips in one list. Every
// shipment today has a vehicle and driver; what falls out of the morning
// plan is under "Needs a vehicle", with the route that can best take it.
export default async function ShipmentsPage({ searchParams }: PageProps<"/[lang]/shipments">) {
  const gate = await pageAccess("shipments", await getLocale());
  if (!gate) return <NoAccess />;
  const sp = await searchParams;
  const now = new Date(requestNow());
  const todayKey = riyadhDayKey(now);
  const dayKey = /^\d{4}-\d{2}-\d{2}$/.test(param(sp, "day")) ? param(sp, "day") : todayKey;
  const [t, locale, user, data, branchOpts] = await Promise.all([
    getDictionary(),
    getLocale(),
    getCurrentUser(),
    listShipments(dayKey === todayKey ? null : dayKey, now),
    getLocale().then((l) => branchOptions(l)),
  ]);
  const ts = t.shipments;
  const n = (x: number) => formatNumber(x, locale);
  const name = (x: { nameAr: string; nameEn: string }) => (locale === "ar" ? x.nameAr : x.nameEn);
  const mayAct = !!user && canAct(user.role, "shipments");

  // The Dispatcher starts from what needs a vehicle; everyone else sees all.
  const fParam = param(sp, "f") as Filter;
  const f: Filter = FILTERS.includes(fParam) ? fParam : user?.role === "dispatcher" ? "needs" : "all";
  const why = param(sp, "why");
  const view = param(sp, "view") === "vehicle" ? "vehicle" : "list";
  const q = param(sp, "q");
  const branch = param(sp, "branch");
  const vehicle = param(sp, "vehicle");
  const show = param(sp, "show");

  // Links keep every other filter: they live in the URL.
  const link = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) if (typeof v === "string" && v) next.set(k, v);
    next.delete("page");
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    const qs = next.toString();
    return qs ? `?${qs}` : "?";
  };

  // Search, branch and vehicle narrow everything below, chips included.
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
      ...(r.vehicle ? plateSearchText(r.vehicle.plateLetters, r.vehicle.plateNumber) : [])
    );
  });
  const count = (x: Filter) => scoped.filter((r) => matchesFilter(r.state, x)).length;
  const filtered = scoped
    .filter((r) => matchesFilter(r.state, f, f === "needs" ? why : undefined))
    .sort((a, b) =>
      a.state.needsVehicle !== b.state.needsVehicle
        ? Number(b.state.needsVehicle) - Number(a.state.needsVehicle)
        : a.state.needsVehicle
          ? needsOrder(a, b)
          : a.windowStart.getTime() - b.windowStart.getTime() || a.number - b.number
    );
  const p = paginate(filtered, param(sp, "page"));
  const shell = listText(t, locale, view === "list" ? p : { page: 1, pages: 1, total: filtered.length, from: filtered.length ? 1 : 0, to: filtered.length }, ts.searchHint);

  // Day picker: today and the six days before it.
  const dayOpts = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getTime() - (i + 1) * 86_400_000);
    return { value: riyadhDayKey(d), label: formatDate(d, locale) };
  });
  const vehicleOpts = data.vehicles
    .filter((v) => !branch || v.branchId === branch)
    .map((v) => ({ value: v.id, label: `${v.plateNumber} ${v.plateLetters}` }));

  const pr = data.progress;
  const segments = [
    { key: "delivered" as const, value: pr.delivered, cls: "bg-status-ok" },
    { key: "on_the_way" as const, value: pr.onTheWay, cls: "bg-status-info" },
    { key: "not_started" as const, value: pr.notStarted, cls: "bg-muted-foreground/40" },
    { key: "late" as const, value: pr.late, cls: "bg-status-danger" },
  ];
  const chips: Filter[] = ["needs", "late", "on_the_way", "all"];

  // By vehicle: the same filtered shipments grouped under each route.
  const groups = (() => {
    const map = new Map<string, typeof filtered>();
    for (const r of filtered) map.set(r.vehicleId ?? "", [...(map.get(r.vehicleId ?? "") ?? []), r]);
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
      .sort((a, b) => (a.vehicleId === "" ? -1 : b.vehicleId === "" ? 1 : (a.vehicle?.plateNumber ?? "").localeCompare(b.vehicle?.plateNumber ?? "")));
  })();

  return (
    <>
      <PageHeader title={ts.title} description={ts.subtitle}>
        {mayAct && (
          <div className="flex gap-2">
            <Link href={`/${locale}/shipments/import`} className={buttonVariants({ size: "sm", variant: "outline" })}>
              <Upload className="size-4" />
              {ts.import.button}
            </Link>
            <Link href={`/${locale}/shipments/new`} className={buttonVariants({ size: "sm" })}>
              <Plus className="size-4" />
              {ts.new}
            </Link>
          </div>
        )}
      </PageHeader>

      {/* (a) Today in one bar: each part is a filter. */}
      <section className="rounded-xl border bg-card p-4">
        <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted">
          {segments.map((sg) =>
            sg.value > 0 ? (
              <Link
                key={sg.key}
                href={link({ f: sg.key, why: null })}
                aria-label={ts.progress[sg.key]}
                className={cn(sg.cls, "h-full hover:opacity-80", f === sg.key && "ring-2 ring-foreground ring-inset")}
                style={{ width: `${(sg.value / Math.max(1, pr.total)) * 100}%` }}
              />
            ) : null
          )}
        </div>
        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <span className="font-medium">{data.isToday ? ts.progress.today : formatDate(data.dayStart, locale)}</span>
          {segments.map((sg) => (
            <Link key={sg.key} href={link({ f: sg.key, why: null })} className={cn("flex items-center gap-1.5 hover:underline", f === sg.key && "font-semibold")}>
              <span className={cn("size-2.5 rounded-full", sg.cls)} />
              <span className="tabular-nums">{n(sg.value)}</span> {ts.progress[sg.key]}
            </Link>
          ))}
          <span className="text-muted-foreground">{fill(ts.progress.of, { n: n(pr.total) })}</span>
        </p>

        {/* (b) What needs a person. */}
        {data.isToday && (
          <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t pt-3 text-sm">
            <span className="font-medium">{ts.needsYou}:</span>
            <Link href={link({ f: "needs", why: null })} className="hover:underline">
              <span className="font-semibold tabular-nums">{n(data.needs.noVehicle)}</span> {ts.noVehicle}
            </Link>
            <span className="text-muted-foreground">·</span>
            <Link
              href={link({ f: "needs", why: "vehicle_down" })}
              className={cn("hover:underline", data.needs.vehicleDown > 0 && "rounded-md bg-status-danger/10 px-1.5 text-status-danger")}
            >
              <span className="font-semibold tabular-nums">{n(data.needs.vehicleDown)}</span> {ts.vehicleDown}
            </Link>
            <span className="text-muted-foreground">·</span>
            <Link href={link({ show: show === "free" ? null : "free" })} className="hover:underline">
              <span className="font-semibold tabular-nums">{n(data.free.length)}</span> {ts.free}
            </Link>
          </p>
        )}
      </section>

      {show === "free" && data.isToday && (
        <Card className="mt-4">
          <CardHeader className="flex flex-row items-start justify-between gap-2">
            <div>
              <CardTitle>{ts.freeTitle}</CardTitle>
              <p className="text-xs text-muted-foreground">{ts.freeHint}</p>
            </div>
            <Link href={link({ show: null })} aria-label={ts.close} className="rounded-md p-1 hover:bg-muted">
              <X className="size-4" />
            </Link>
          </CardHeader>
          <CardContent>
            {data.free.length === 0 ? (
              <p className="text-sm text-muted-foreground">{ts.noFree}</p>
            ) : (
              <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {data.free.map((v) => (
                  <li key={v.id} className="flex items-center gap-3 rounded-lg bg-muted/50 p-2 text-sm">
                    <Link href={`/${locale}/vehicles/${v.id}`}>
                      <PlateNumber letters={v.plateLetters} number={v.plateNumber} />
                    </Link>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{v.driver && name(v.driver)}</span>
                      <span className="block text-xs text-muted-foreground">
                        {fill(ts.freeFrom, { time: formatTime(v.freeFrom, locale) })} · {fill(ts.stopsLeft, { n: n(v.stopsLeft) })} ·{" "}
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

      {/* Quick filters and the view toggle */}
      <div className="mt-4 mb-3 flex flex-wrap items-center gap-2">
        {chips.map((c) => (
          <Link
            key={c}
            href={link({ f: c, why: null })}
            className={cn(
              "rounded-full border px-3 py-1 text-sm",
              f === c && !why ? "border-foreground bg-foreground text-background" : "hover:bg-muted",
              c === "needs" && f !== c && count("needs") > 0 && "border-status-warn"
            )}
          >
            {ts.chips[c]}
            {c !== "all" && <span className="ms-1.5 tabular-nums opacity-70">{n(count(c))}</span>}
          </Link>
        ))}
        {why && (
          <Link href={link({ why: null })} className="flex items-center gap-1 rounded-full border border-status-danger px-3 py-1 text-sm text-status-danger">
            {ts.why[why as keyof typeof ts.why] ?? why}
            <X className="size-3.5" />
          </Link>
        )}
        <div className="ms-auto flex rounded-lg border p-0.5 text-sm">
          {(["list", "vehicle"] as const).map((v) => (
            <Link
              key={v}
              href={link({ view: v === "list" ? null : v })}
              className={cn("rounded-md px-3 py-1", view === v ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}
            >
              {ts.view[v]}
            </Link>
          ))}
        </div>
      </div>

      <ListShell
        {...shell}
        labels={{ ...shell.labels, noResults: f === "needs" ? ts.none : shell.labels.noResults }}
        filters={[
          { key: "day", label: ts.filters.day, options: dayOpts, emptyLabel: ts.filters.today },
          { key: "branch", label: ts.filters.branch, options: branchOpts },
          { key: "vehicle", label: ts.filters.vehicle, options: vehicleOpts },
        ]}
      >
        {view === "list" ? (
          <div className="rounded-xl border bg-card px-4">
            <ul className="divide-y">
              {p.rows.map((r) => (
                <ShipmentRow key={r.id} row={r} t={t} locale={locale} editable={mayAct} />
              ))}
            </ul>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {groups.map((g) => (
              <section key={g.vehicleId || "none"} className="rounded-xl border bg-card px-4 pt-3">
                <header className="flex flex-wrap items-center gap-3 border-b pb-2">
                  {g.vehicle ? (
                    <>
                      <Link href={`/${locale}/vehicles/${g.vehicle.id}`}>
                        <PlateNumber letters={g.vehicle.plateLetters} number={g.vehicle.plateNumber} />
                      </Link>
                      <span className="text-sm font-medium">{g.driver ? name(g.driver) : "—"}</span>
                      <span className="text-xs text-muted-foreground">{fill(ts.groupMeta, { n: n(g.stops), d: n(g.delivered) })}</span>
                    </>
                  ) : (
                    <span className="text-sm font-medium">
                      {ts.noVehicleGroup} <span className="text-muted-foreground tabular-nums">({n(g.rows.length)})</span>
                    </span>
                  )}
                </header>
                <ul className="divide-y">
                  {g.rows.map((r) => (
                    <ShipmentRow key={r.id} row={r} t={t} locale={locale} showVehicle={false} editable={mayAct} />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </ListShell>
    </>
  );
}
