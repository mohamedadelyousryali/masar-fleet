"use client";

import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { LiveVehicle } from "@/db/queries/fleet";
import type { Locale } from "@/i18n/config";
import type { Movement } from "@/simulator/engine";

// Free vector tiles, no API key (Architecture.md §8).
export const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";

// Arabic letters must be joined and shaped right-to-left, which the map's
// text renderer can't do on its own; this official plugin handles it.
if (typeof window !== "undefined") {
  // Worker file copied to public/ by scripts/copy-maplibre-worker.mjs.
  maplibregl.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");
}
if (typeof window !== "undefined" && maplibregl.getRTLTextPluginStatus() === "unavailable") {
  maplibregl.setRTLTextPlugin(
    "https://cdn.jsdelivr.net/npm/@mapbox/mapbox-gl-rtl-text@0.3.0/dist/mapbox-gl-rtl-text.js",
    true
  );
}

/** Resolves a color token (e.g. "--map-marker-brand") to an `rgb()` string,
 *  for MapLibre paint/marker options that can't read CSS variables. */
export function tokenColor(name: string): string {
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return "rgb(0 0 0)";
  ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name).trim() || "black";
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return `rgb(${r} ${g} ${b})`;
}

// Marker look per movement status: color + a distinct shape (SVG path).
const MARKER: Record<Movement, { color: string; svg: string }> = {
  moving: { color: "var(--map-marker-success)", svg: '<path d="M12 2 19 21 12 17 5 21z" style="fill:var(--map-marker-glyph)"/>' },
  idle: { color: "var(--map-marker-warning)", svg: '<rect x="7" y="5" width="3.5" height="14" style="fill:var(--map-marker-glyph)"/><rect x="13.5" y="5" width="3.5" height="14" style="fill:var(--map-marker-glyph)"/>' },
  stopped: { color: "var(--map-marker-neutral)", svg: '<rect x="7" y="7" width="10" height="10" style="fill:var(--map-marker-glyph)"/>' },
  offline: { color: "var(--map-marker-danger)", svg: '<path d="M3 3l18 18M8.5 16.4a5 5 0 0 1 7 0M5 12.9a10 10 0 0 1 5.2-2.8M19 12.9a10 10 0 0 0-2-1.4" fill="none" style="stroke:var(--map-marker-glyph)" stroke-width="2.4" stroke-linecap="round"/>' },
};

function markerHtml(v: LiveVehicle, selected: boolean) {
  const m = MARKER[v.live.movement];
  // Only a moving vehicle points somewhere; the others stay upright.
  const rotate = v.live.movement === "moving" ? `transform: rotate(${Math.round(v.live.heading)}deg);` : "";
  return `
    <div style="width:28px;height:28px;border-radius:9999px;background:${m.color};
      display:grid;place-items:center;cursor:pointer;
      box-shadow:0 0 0 ${selected ? 3 : 2}px ${selected ? "var(--map-marker-ring-selected)" : "var(--map-marker-ring)"},0 1px 4px rgb(0 0 0 / .35);">
      <svg viewBox="0 0 24 24" width="15" height="15" style="${rotate}">${m.svg}</svg>
    </div>`;
}

export function localizeLabels(map: maplibregl.Map, locale: Locale) {
  const field: maplibregl.ExpressionSpecification =
    locale === "ar"
      ? ["coalesce", ["get", "name:ar"], ["get", "name"], ["get", "name_en"]]
      : ["coalesce", ["get", "name_en"], ["get", "name:en"], ["get", "name:latin"], ["get", "name"]];
  for (const layer of map.getStyle().layers ?? []) {
    if (layer.type !== "symbol") continue;
    const current = map.getLayoutProperty(layer.id, "text-field");
    if (current && JSON.stringify(current).includes("name")) {
      map.setLayoutProperty(layer.id, "text-field", field);
    }
  }
}

export function FleetMap({
  vehicles,
  selectedId,
  onSelect,
  locale,
  fitKey,
  labelFor,
}: {
  vehicles: LiveVehicle[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  locale: Locale;
  /** Changes when filters change → the map re-frames the visible vehicles. */
  fitKey: string;
  labelFor: (v: LiveVehicle) => string;
}) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const markers = useRef(new Map<string, maplibregl.Marker>());
  const onSelectRef = useRef(onSelect);
  useEffect(() => {
    onSelectRef.current = onSelect;
  });

  // Create the map once.
  useEffect(() => {
    if (!container.current) return;
    const m = new maplibregl.Map({
      container: container.current,
      style: STYLE_URL,
      center: [45.5, 24.2], // Saudi Arabia
      zoom: 4.6,
      attributionControl: { compact: true },
    });
    // Zoom buttons go on the start side; the vehicle panel opens on the end side.
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), locale === "ar" ? "top-right" : "top-left");
    m.on("style.load", () => localizeLabels(m, locale));
    map.current = m;
    const all = markers.current;
    return () => {
      all.clear();
      m.remove();
      map.current = null;
    };
  }, [locale]);

  // Add / move / remove markers whenever new data arrives.
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const seen = new Set<string>();
    for (const v of vehicles) {
      seen.add(v.id);
      let marker = markers.current.get(v.id);
      if (!marker) {
        const el = document.createElement("div");
        el.addEventListener("click", (e) => {
          e.stopPropagation();
          onSelectRef.current(v.id);
        });
        marker = new maplibregl.Marker({ element: el }).setLngLat([v.live.lng, v.live.lat]).addTo(m);
        markers.current.set(v.id, marker);
      }
      marker.setLngLat([v.live.lng, v.live.lat]);
      const el = marker.getElement();
      el.innerHTML = markerHtml(v, v.id === selectedId);
      el.title = labelFor(v);
      el.style.zIndex = v.id === selectedId ? "10" : v.live.movement === "moving" ? "2" : "1";
    }
    for (const [id, marker] of markers.current) {
      if (!seen.has(id)) {
        marker.remove();
        markers.current.delete(id);
      }
    }
  }, [vehicles, selectedId, labelFor]);

  // Re-frame when the filter changes (not on every data refresh).
  const vehiclesRef = useRef(vehicles);
  useEffect(() => {
    vehiclesRef.current = vehicles;
  });
  useEffect(() => {
    const m = map.current;
    const vs = vehiclesRef.current;
    if (!m || vs.length === 0) return;
    const bounds = new maplibregl.LngLatBounds();
    vs.forEach((v) => bounds.extend([v.live.lng, v.live.lat]));
    m.fitBounds(bounds, { padding: 60, maxZoom: 12, duration: 600 });
  }, [fitKey]);

  // Pan to a vehicle when it gets selected.
  useEffect(() => {
    const v = vehiclesRef.current.find((x) => x.id === selectedId);
    if (v && map.current) map.current.easeTo({ center: [v.live.lng, v.live.lat], duration: 500 });
  }, [selectedId]);

  return <div ref={container} className="size-full" />;
}
