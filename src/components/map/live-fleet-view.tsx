"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { AlertTriangle, Fuel, Gauge, List, Map as MapIcon, MapPin, MessageSquare, User, X } from "lucide-react";
import { PlateNumber } from "@/components/fleet/plate-number";
import { StatusBadge, vehicleStatusTone } from "@/components/fleet/status-badge";
import { MOVEMENTS, movementIcon, movementTone } from "@/components/fleet/movement";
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
type T = Pick<Dictionary, "map" | "movement" | "movementHint" | "phase" | "vehicleStatus" | "alertType">;
type Filters = { branch: string; movement: Movement | "all"; view: "map" | "list" };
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
  const [branch, setBranch] = useState<string>(filters.branch);
  const [movement, setMovement] = useState<Movement | "all">(filters.movement);
  const [view, setView] = useState<"map" | "list">(filters.view);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Keep the filters in the URL so a refresh or a shared link opens the same
  // view. replaceState: filter changes don't pile up in the back button.
  useEffect(() => {
    const url = new URL(window.location.href);
    const set = (key: string, value: string, fallback: string) =>
      value === fallback ? url.searchParams.delete(key) : url.searchParams.set(key, value);
    set("branch", branch, "all");
    set("movement", movement, "all");
    set("view", view, "map");
    window.history.replaceState(window.history.state, "", url);
  }, [branch, movement, view]);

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

  const inBranch = useMemo(
    () => vehicles.filter((v) => branch === "all" || v.branchId === branch),
    [vehicles, branch]
  );
  const visible = useMemo(
    () => inBranch.filter((v) => movement === "all" || v.live.movement === movement),
    [inBranch, movement]
  );
  const counts = useMemo(() => {
    const c: Record<Movement, number> = { moving: 0, idle: 0, stopped: 0, offline: 0 };
    inBranch.forEach((v) => c[v.live.movement]++);
    return c;
  }, [inBranch]);

  const selected = vehicles.find((v) => v.id === selectedId) ?? null;
  const incident = selected ? incidents[selected.id] : undefined;
  const nf = useMemo(() => new Intl.NumberFormat(locale === "ar" ? "ar-SA" : "en-SA"), [locale]);
  const rtf = useMemo(() => new Intl.RelativeTimeFormat(locale === "ar" ? "ar-SA" : "en", { numeric: "auto" }), [locale]);
  const ago = (ms: number) => {
    const s = Math.max(0, Math.round((serverNow - ms) / 1000));
    return s < 60 ? rtf.format(-s, "second") : rtf.format(-Math.round(s / 60), "minute");
  };
  const name = (x: { nameAr: string; nameEn: string }) => (locale === "ar" ? x.nameAr : x.nameEn);
  const phaseText = (v: LiveVehicle) =>
    t.phase[v.live.phase].replace("{place}", v.live.destination ? name(v.live.destination) : "");
  const labelFor = useCallback((v: LiveVehicle) => `${v.plateNumber} · ${v.make} ${v.model}`, []);

  return (
    <div className="flex flex-col gap-3">
      {/* Filters: branch + movement chips (the chips double as the map legend) */}
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={branch}
          onChange={(e) => {
            setBranch(e.target.value);
            setSelectedId(null);
          }}
          className="h-8 rounded-lg border bg-background px-2 text-sm"
          aria-label={t.map.allBranches}
        >
          <option value="all">{t.map.allBranches}</option>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {name(b)}
            </option>
          ))}
        </select>

        <div className="flex flex-wrap gap-1.5">
          <Chip active={movement === "all"} onClick={() => setMovement("all")}>
            {t.map.allStatuses} · {nf.format(inBranch.length)}
          </Chip>
          {MOVEMENTS.map((m) => {
            const Icon = movementIcon[m];
            return (
              <Chip key={m} active={movement === m} onClick={() => setMovement(m)} title={t.movementHint[m]}>
                <span className={cn("grid size-4 place-items-center rounded-full", toneBg[movementTone[m]])}>
                  <Icon className="size-2.5" />
                </span>
                {t.movement[m]} · {nf.format(counts[m])}
              </Chip>
            );
          })}
        </div>

        <div className="ms-auto flex rounded-lg border p-0.5">
          <ViewButton active={view === "map"} onClick={() => setView("map")} icon={MapIcon} label={t.map.viewMap} />
          <ViewButton active={view === "list"} onClick={() => setView("list")} icon={List} label={t.map.viewList} />
        </div>
      </div>

      {view === "map" ? (
        <div className="relative h-[calc(100svh-11rem)] min-h-[420px] overflow-hidden rounded-xl border">
          <FleetMap
            vehicles={visible}
            selectedId={selectedId}
            onSelect={setSelectedId}
            locale={locale}
            fitKey={`${branch}|${movement}`}
            labelFor={labelFor}
          />
          {selected && (
            <aside className="absolute inset-y-3 end-3 flex w-[min(320px,calc(100%-1.5rem))] flex-col gap-4 overflow-y-auto rounded-xl border bg-card p-4 shadow-lg">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <PlateNumber letters={selected.plateLetters} number={selected.plateNumber} />
                  <p className="mt-2 font-medium">
                    {selected.make} {selected.model}
                  </p>
                </div>
                <button onClick={() => setSelectedId(null)} className="rounded-md p-1 outline-none transition-colors hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/35" aria-label={t.map.close}>
                  <X className="size-4" />
                </button>
              </div>

              <div className="flex flex-col gap-1.5">
                {/* Movement and availability are two badges, never merged (D6). */}
                <div className="flex flex-wrap gap-1.5" data-testid="panel-badges">
                  <StatusBadge tone={movementTone[selected.live.movement]}>{t.movement[selected.live.movement]}</StatusBadge>
                  <StatusBadge tone={vehicleStatusTone[selected.status]}>{t.vehicleStatus[selected.status]}</StatusBadge>
                </div>
                <p className="text-sm text-muted-foreground">{phaseText(selected)}</p>
                {selected.live.movement === "offline" && (
                  <p className="rounded-md bg-danger/10 px-2 py-1.5 text-xs text-danger">{t.map.offlineWarning}</p>
                )}
              </div>

              <dl className="grid gap-3 text-sm">
                <Row icon={User} label={t.map.driver}>
                  {selected.driver ? name(selected.driver) : <span className="text-muted-foreground">{t.map.noDriver}</span>}
                </Row>
                <Row icon={Gauge} label={t.map.speed}>
                  {nf.format(selected.live.speedKmh)} {t.map.kmh}
                </Row>
                <Row icon={Fuel} label={t.map.fuel}>
                  <span className="flex items-center gap-2">
                    <span className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
                      <span
                        className={cn("block h-full", selected.live.fuelPct < 30 ? "bg-warning" : "bg-success")}
                        style={{ width: `${selected.live.fuelPct}%` }}
                      />
                    </span>
                    {nf.format(selected.live.fuelPct)}%
                  </span>
                </Row>
                <Row icon={MapPin} label={t.map.lastUpdate}>
                  <span className={cn(selected.live.movement === "offline" && "text-danger")}>
                    {ago(selected.live.lastUpdate)}
                  </span>
                </Row>
              </dl>

              {incident && (
                <Link prefetch={false}
                  href={`/${locale}/incidents/${incident.id}`}
                  data-testid="panel-incident"
                  className="flex items-center gap-2 rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-sm hover:bg-danger/10"
                >
                  <AlertTriangle className="size-4 shrink-0 text-danger" />
                  <span className="min-w-0">
                    <span className="block text-xs text-muted-foreground">{tm.openIncident}</span>
                    <span className="block truncate font-medium">
                      <bdi dir="ltr">INC-{incident.number}</bdi> · {t.alertType[incident.type]}
                    </span>
                  </span>
                </Link>
              )}

              <div className="mt-auto flex flex-col gap-2">
                <Link
                  href={`/${locale}/vehicles/${selected.id}`} prefetch={false}
                  className="rounded-lg bg-primary px-3 py-2 text-center text-sm font-medium text-primary-foreground hover:bg-primary-hover"
                >
                  {t.map.openProfile}
                </Link>
                {canMessage && selected.driver && (
                  <Link prefetch={false}
                    href={`/${locale}/messages/${selected.driver.id}`}
                    data-testid="panel-message"
                    className="flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-muted"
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
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted text-muted-foreground">
              <tr className="[&>th]:px-3 [&>th]:py-3 [&>th]:text-start [&>th]:text-[13px] [&>th]:font-medium">
                <th>{t.map.vehicle}</th>
                <th>{t.map.driver}</th>
                <th>{t.map.activity}</th>
                <th className="text-end!">{t.map.speed}</th>
                <th>{t.map.lastUpdate}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {visible.map((v) => (
                <tr key={v.id} className="hover:bg-muted/50 [&>td]:px-3 [&>td]:py-3">
                  <td>
                    <Link href={`/${locale}/vehicles/${v.id}`} prefetch={false} className="flex items-center gap-3">
                      <PlateNumber letters={v.plateLetters} number={v.plateNumber} />
                      <span className="whitespace-nowrap">
                        {v.make} {v.model}
                      </span>
                    </Link>
                  </td>
                  <td className="whitespace-nowrap">{v.driver ? name(v.driver) : "—"}</td>
                  <td>
                    <StatusBadge tone={movementTone[v.live.movement]}>{t.movement[v.live.movement]}</StatusBadge>
                    <div className="mt-0.5 text-xs text-muted-foreground">{phaseText(v)}</div>
                  </td>
                  <td className="text-end tabular-nums">{nf.format(v.live.speedKmh)}</td>
                  <td className={cn("whitespace-nowrap", v.live.movement === "offline" && "text-danger")}>
                    {ago(v.live.lastUpdate)}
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

const toneBg = {
  ok: "bg-success text-success-foreground",
  info: "bg-info text-info-foreground",
  warn: "bg-warning text-warning-foreground",
  danger: "bg-danger text-danger-foreground",
  neutral: "bg-neutral text-neutral-foreground",
} as const;

function Chip({
  active,
  children,
  ...props
}: React.ComponentProps<"button"> & { active: boolean }) {
  return (
    <button
      {...props}
      aria-pressed={active}
      className={cn(
        "flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm transition",
        active ? "border-primary/40 bg-brand-subtle text-brand-subtle-foreground" : "bg-background hover:bg-accent"
      )}
    >
      {children}
    </button>
  );
}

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
      onClick={onClick}
      aria-pressed={active}
      className={cn("flex h-7 items-center gap-1.5 rounded-md px-2.5 text-sm", active ? "bg-muted font-medium" : "text-muted-foreground")}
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
    <div className="flex items-center justify-between gap-3">
      <dt className="flex items-center gap-2 text-muted-foreground">
        <Icon className="size-4" />
        {label}
      </dt>
      <dd className="text-end">{children}</dd>
    </div>
  );
}
