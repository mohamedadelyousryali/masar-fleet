"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { AlertTriangle, Fuel, Gauge, List, Map as MapIcon, MapPin, MessageSquare, Search, User, X } from "lucide-react";
import { PlateNumber } from "@/components/fleet/plate-number";
import { StatusBadge, vehicleStatusTone, type Tone } from "@/components/fleet/status-badge";
import { MOVEMENTS, movementIcon, movementTone } from "@/components/fleet/movement";
import { Button, buttonVariants } from "@/components/ui/button";
import { tableBox } from "@/components/ui/data-table";
import { FilterChip } from "@/components/ui/filter-chip";
import { Pagination } from "@/components/ui/pagination";
import { control, SelectMenu } from "@/components/ui/select-menu";
import { matches, PAGE_SIZES, paginate, plateSearchText } from "@/domain/list/query";
import { fill } from "@/i18n/fill";
import type { LiveVehicle } from "@/db/queries/fleet";
import type { Dictionary } from "@/i18n/dictionary";
import type { MonitoringDictionary } from "@/i18n/monitoring-dictionary";
import type { Locale } from "@/i18n/config";
import type { Movement } from "@/simulator/engine";
import { cn } from "@/lib/utils";

// MapLibre touches `window`, so it only loads in the browser.
const FleetMap = dynamic(() => import("./fleet-map").then((m) => m.FleetMap), {
  ssr: false,
  loading: () => <div className="size-full animate-pulse bg-muted" />,
});

const POLL_MS = 4000; // P2-1: at least every 5 s

type Branch = { id: string; nameAr: string; nameEn: string };
type T = Pick<Dictionary, "map" | "movement" | "movementHint" | "phase" | "vehicleStatus" | "alertType" | "list">;
type Filters = { q: string; branch: string; movement: Movement | "all"; view: "map" | "list" };
type ActiveIncident = { id: string; number: number; type: keyof Dictionary["alertType"] };

export function LiveFleetView({
  initial,
  initialNow,
  branches,
  locale,
  filters,
  incidents,
  canMessage,
  t,
  tm,
}: {
  initial: LiveVehicle[];
  initialNow: number;
  branches: Branch[];
  locale: Locale;
  filters: Filters;
  // Read once on page load (docs/ux/monitoring.md); a refresh updates it.
  incidents: Record<string, ActiveIncident>;
  canMessage: boolean;
  t: T;
  tm: MonitoringDictionary["map"];
}) {
  const [vehicles, setVehicles] = useState(initial);
  const [serverNow, setServerNow] = useState(initialNow);
  const [q, setQ] = useState(filters.q);
  const [branch, setBranch] = useState<string>(filters.branch);
  const [movement, setMovement] = useState<Movement | "all">(filters.movement);
  const [view, setView] = useState<"map" | "list">(filters.view);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [size, setSize] = useState<number>(PAGE_SIZES[1]);

  // Keep the filters in the URL so a refresh or a shared link opens the same
  // view. replaceState: filter changes don't pile up in the back button.
  useEffect(() => {
    const url = new URL(window.location.href);
    const set = (key: string, value: string, fallback: string) =>
      value === fallback ? url.searchParams.delete(key) : url.searchParams.set(key, value);
    set("q", q.trim(), "");
    set("branch", branch, "all");
    set("movement", movement, "all");
    set("view", view, "map");
    window.history.replaceState(window.history.state, "", url);
  }, [q, branch, movement, view]);

  // Poll for fresh positions; pause while the tab is hidden.
  useEffect(() => {
    let alive = true;
    const tick = async () => {
      if (document.hidden) return;
      const res = await fetch("/api/live", { cache: "no-store" });
      if (!res.ok || !alive) return;
      const data = await res.json();
      setVehicles(data.vehicles);
      setServerNow(data.now);
    };
    const id = setInterval(tick, POLL_MS);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  const name = (x: { nameAr: string; nameEn: string }) => (locale === "ar" ? x.nameAr : x.nameEn);
  // Branch and search narrow the fleet; the movement chips count within that.
  const inScope = useMemo(
    () =>
      vehicles.filter(
        (v) =>
          (branch === "all" || v.branchId === branch) &&
          matches(q, v.make, v.model, `${v.make} ${v.model}`, v.driver?.nameAr, v.driver?.nameEn, ...plateSearchText(v.plateLetters, v.plateNumber)),
      ),
    [vehicles, branch, q],
  );
  const visible = useMemo(
    () => inScope.filter((v) => movement === "all" || v.live.movement === movement),
    [inScope, movement],
  );
  const counts = useMemo(() => {
    const c: Record<Movement, number> = { moving: 0, idle: 0, stopped: 0, offline: 0 };
    inScope.forEach((v) => c[v.live.movement]++);
    return c;
  }, [inScope]);

  // A vehicle the filters hide closes its panel.
  const selected = visible.find((v) => v.id === selectedId) ?? null;
  const incident = selected ? incidents[selected.id] : undefined;
  const nf = useMemo(() => new Intl.NumberFormat(locale === "ar" ? "ar-SA" : "en-SA"), [locale]);
  const n = (x: number) => nf.format(x);
  const rtf = useMemo(() => new Intl.RelativeTimeFormat(locale === "ar" ? "ar-SA" : "en", { numeric: "auto" }), [locale]);
  const ago = (ms: number) => {
    const s = Math.max(0, Math.round((serverNow - ms) / 1000));
    return s < 60 ? rtf.format(-s, "second") : rtf.format(-Math.round(s / 60), "minute");
  };
  const phaseText = (v: LiveVehicle) =>
    t.phase[v.live.phase].replace("{place}", v.live.destination ? name(v.live.destination) : "");
  const labelFor = useCallback((v: LiveVehicle) => `${v.plateNumber} · ${v.make} ${v.model}`, []);

  const filtersOn = q.trim() !== "" || branch !== "all" || movement !== "all";
  const paged = paginate(visible, String(page), size);

  return (
    // The page never scrolls: the map or the table takes the height left.
    <div className="flex h-full min-h-0 flex-col">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <label className="relative min-w-0 flex-1 basis-56 sm:max-w-xs">
          <span className="sr-only">{tm.searchHint}</span>
          <Search className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder={tm.searchHint}
            className={cn(control, "w-full ps-8 pe-3 placeholder:text-muted-foreground")}
          />
        </label>

        <SelectMenu
          label={tm.branch}
          value={branch === "all" ? "" : branch}
          active={branch !== "all"}
          options={[{ value: "", label: t.map.allBranches }, ...branches.map((b) => ({ value: b.id, label: name(b) }))]}
          onChange={(v) => {
            setBranch(v || "all");
            setPage(1);
          }}
        />

        {/* The movement chips double as the map legend. */}
        <div className="flex flex-wrap items-center gap-1.5" data-testid="movement-chips">
          <FilterChip
            active={movement === "all"}
            onClick={() => {
              setMovement("all");
              setPage(1);
            }}
          >
            {t.map.allStatuses}
            <span className="tabular-nums">{n(inScope.length)}</span>
          </FilterChip>
          {MOVEMENTS.map((m) => {
            const Icon = movementIcon[m];
            return (
              <FilterChip
                key={m}
                active={movement === m}
                title={t.movementHint[m]}
                onClick={() => {
                  setMovement(m);
                  setPage(1);
                }}
              >
                <Icon className={cn("size-3", toneText[movementTone[m]])} aria-hidden />
                {t.movement[m]}
                <span className="tabular-nums">{n(counts[m])}</span>
              </FilterChip>
            );
          })}
        </div>

        {filtersOn && (
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-foreground"
            onClick={() => {
              setQ("");
              setBranch("all");
              setMovement("all");
              setPage(1);
            }}
          >
            <X className="size-4" />
            {t.list.clear}
          </Button>
        )}

        <div className="ms-auto inline-flex rounded-lg border border-border bg-card p-0.5 dark:bg-transparent">
          <ViewButton active={view === "map"} onClick={() => setView("map")} icon={MapIcon} label={t.map.viewMap} />
          <ViewButton active={view === "list"} onClick={() => setView("list")} icon={List} label={t.map.viewList} />
        </div>
      </div>

      {view === "map" ? (
        <div className="relative min-h-[420px] flex-1 overflow-hidden rounded-xl border border-border">
          <FleetMap
            vehicles={visible}
            selectedId={selected?.id ?? null}
            onSelect={setSelectedId}
            locale={locale}
            fitKey={`${branch}|${movement}`}
            labelFor={labelFor}
          />
          {selected && (
            <aside className="absolute inset-y-3 end-3 flex w-[min(340px,calc(100%-1.5rem))] flex-col overflow-y-auto rounded-xl border border-border bg-card shadow-lg">
              <div className="flex items-start justify-between gap-3 p-4 pb-3">
                <div className="flex min-w-0 flex-col items-start gap-2.5">
                  <PlateNumber letters={selected.plateLetters} number={selected.plateNumber} />
                  <p className="truncate text-base font-semibold">
                    {selected.make} {selected.model}
                  </p>
                </div>
                <Button variant="ghost" size="icon-sm" className="-me-1.5 -mt-1 text-muted-foreground" onClick={() => setSelectedId(null)} aria-label={t.map.close}>
                  <X className="size-4" />
                </Button>
              </div>

              {/* One status: what the vehicle is doing now. */}
              <div className="flex flex-col items-start gap-1.5 px-4 pb-4" data-testid="panel-badges">
                <StatusBadge tone={movementTone[selected.live.movement]}>{t.movement[selected.live.movement]}</StatusBadge>
                <p className="text-sm text-muted-foreground">{phaseText(selected)}</p>
                {selected.live.movement === "offline" && (
                  <p className="mt-1 w-full rounded-md bg-danger-subtle px-2.5 py-2 text-xs text-danger-subtle-foreground">{t.map.offlineWarning}</p>
                )}
              </div>

              <dl className="divide-y divide-border-subtle border-t border-border-subtle px-4 text-sm">
                <Row icon={User} label={t.map.driver}>
                  {selected.driver ? name(selected.driver) : <span className="font-normal text-muted-foreground">{t.map.noDriver}</span>}
                </Row>
                {/* Availability only when it differs from the norm, so it never competes with the movement badge. */}
                {selected.status !== "active" && (
                  <Row icon={AlertTriangle} label={tm.vehicleState}>
                    <StatusBadge tone={vehicleStatusTone[selected.status]}>{t.vehicleStatus[selected.status]}</StatusBadge>
                  </Row>
                )}
                <Row icon={Gauge} label={t.map.speed}>
                  <span className="tabular-nums">{n(selected.live.speedKmh)}</span> <span className="font-normal text-muted-foreground">{t.map.kmh}</span>
                </Row>
                <Row icon={Fuel} label={t.map.fuel}>
                  <span className="flex items-center gap-2">
                    <span className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
                      <span
                        className={cn("block h-full rounded-full", selected.live.fuelPct < 30 ? "bg-warning" : "bg-success")}
                        style={{ width: `${selected.live.fuelPct}%` }}
                      />
                    </span>
                    <span className="min-w-9 tabular-nums">{n(selected.live.fuelPct)}%</span>
                  </span>
                </Row>
                <Row icon={MapPin} label={t.map.lastUpdate}>
                  <span className={cn(selected.live.movement === "offline" && "text-danger")}>{ago(selected.live.lastUpdate)}</span>
                </Row>
              </dl>

              <div className="mt-auto flex flex-col gap-2 border-t border-border-subtle p-4">
                {incident && (
                  <Link
                    prefetch={false}
                    href={`/${locale}/incidents/${incident.id}`}
                    data-testid="panel-incident"
                    className="flex items-center gap-2 rounded-lg border border-danger/30 bg-danger-subtle px-3 py-2 text-sm text-danger-subtle-foreground hover:bg-danger-subtle/70"
                  >
                    <AlertTriangle className="size-4 shrink-0 text-danger" />
                    <span className="min-w-0">
                      <span className="block text-xs opacity-80">{tm.openIncident}</span>
                      <span className="block truncate font-medium">
                        <bdi dir="ltr">INC-{incident.number}</bdi> · {t.alertType[incident.type]}
                      </span>
                    </span>
                  </Link>
                )}
                <Link href={`/${locale}/vehicles/${selected.id}`} prefetch={false} className={buttonVariants()}>
                  {t.map.openProfile}
                </Link>
                {canMessage && selected.driver && (
                  <Link
                    prefetch={false}
                    href={`/${locale}/messages/${selected.driver.id}`}
                    data-testid="panel-message"
                    className={buttonVariants({ variant: "outline" })}
                  >
                    <MessageSquare className="size-4" />
                    {tm.messageDriver}
                  </Link>
                )}
              </div>
            </aside>
          )}
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className={tableBox}>
            {visible.length === 0 ? (
              <div className="py-16 text-center text-sm text-muted-foreground">{t.list.noResults}</div>
            ) : (
              // Fixed column widths: changing a filter swaps rows, never moves columns.
              <table className="w-full min-w-[820px] table-fixed text-sm">
                <colgroup>
                  <col className="w-[30%]" />
                  <col className="w-[20%]" />
                  <col className="w-[24%]" />
                  <col className="w-[12%]" />
                  <col className="w-[14%]" />
                </colgroup>
                <thead className="bg-muted text-muted-foreground">
                  <tr className="[&>th]:px-3 [&>th]:py-3 [&>th]:text-start [&>th]:text-[13px] [&>th]:font-medium [&>th]:whitespace-nowrap">
                    <th>{t.map.vehicle}</th>
                    <th>{t.map.driver}</th>
                    <th>{t.map.activity}</th>
                    <th>{t.map.speed}</th>
                    <th>{t.map.lastUpdate}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {paged.rows.map((v) => (
                    <tr key={v.id} className="transition-colors hover:bg-muted/50 [&>td]:px-3 [&>td]:py-3 [&>td]:whitespace-nowrap">
                      <td>
                        {/* Only the plate and the name open the vehicle, not the whole row. */}
                        <Link href={`/${locale}/vehicles/${v.id}`} prefetch={false} className="inline-flex items-center gap-3 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/35">
                          <PlateNumber letters={v.plateLetters} number={v.plateNumber} row={locale} />
                          <span className="font-medium">
                            {v.make} {v.model}
                          </span>
                        </Link>
                      </td>
                      <td className="truncate">{v.driver ? name(v.driver) : <span className="text-muted-foreground">{t.map.noDriver}</span>}</td>
                      <td>
                        <StatusBadge tone={movementTone[v.live.movement]}>{t.movement[v.live.movement]}</StatusBadge>
                        <div className="mt-1 truncate text-xs text-muted-foreground">{phaseText(v)}</div>
                      </td>
                      <td className="tabular-nums">
                        {n(v.live.speedKmh)} <span className="text-muted-foreground">{t.map.kmh}</span>
                      </td>
                      <td className={cn(v.live.movement === "offline" && "text-danger")}>{ago(v.live.lastUpdate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <Pagination
            page={paged.page}
            pages={paged.pages}
            size={size}
            sizes={PAGE_SIZES}
            summary={fill(t.list.showing, { from: n(paged.from), to: n(paged.to), total: n(paged.total) })}
            locale={locale}
            labels={t.list}
            onPage={setPage}
            onSize={(s) => {
              setSize(s);
              setPage(1);
            }}
            className="mt-3"
          />
        </div>
      )}
    </div>
  );
}

// Icon color per tone, readable on the chip's surface in both themes.
const toneText: Record<Tone, string> = {
  ok: "text-success",
  info: "text-info",
  warn: "text-warning-text",
  danger: "text-danger",
  neutral: "text-muted-foreground",
};

function ViewButton({
  active,
  onClick,
  icon: Icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex h-6 items-center gap-1.5 rounded-md px-2.5 text-xs outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/35",
        active ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
      )}
    >
      <Icon className="size-3.5" />
      {label}
    </button>
  );
}

function Row({
  icon: Icon,
  label,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-3 py-2.5">
      <dt className="flex shrink-0 items-center gap-2 text-muted-foreground">
        <Icon className="size-4" />
        {label}
      </dt>
      <dd className="min-w-0 truncate text-end font-medium">{children}</dd>
    </div>
  );
}
