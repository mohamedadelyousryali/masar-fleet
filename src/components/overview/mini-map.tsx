"use client";

import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { localizeLabels, STYLE_URL, tokenColor } from "@/components/map/fleet-map";
import type { Locale } from "@/i18n/config";

export type MiniMapPoint = { lng: number; lat: number; tone: "ok" | "warn" | "danger" | "neutral" };

const TONE_TOKEN = {
  ok: "--map-marker-ok",
  warn: "--map-marker-warn",
  danger: "--map-marker-danger",
  neutral: "--map-marker-neutral",
} as const;

// A glance, not a tool: no zoom, no popups. The card around it links to /map.
export default function MiniMap({ points, locale }: { points: MiniMapPoint[]; locale: Locale }) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!container.current) return;
    const m = new maplibregl.Map({
      container: container.current,
      style: STYLE_URL,
      center: [45.5, 24.2],
      zoom: 4.2,
      interactive: false,
      attributionControl: { compact: true },
    });
    if (points.length) {
      const bounds = new maplibregl.LngLatBounds();
      points.forEach((p) => bounds.extend([p.lng, p.lat]));
      m.fitBounds(bounds, { padding: 24, maxZoom: 10, duration: 0 });
    }
    m.on("style.load", () => {
      localizeLabels(m, locale);
      const ring = tokenColor("--map-marker-ring");
      m.addSource("fleet", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: points.map((p) => ({
            type: "Feature",
            geometry: { type: "Point", coordinates: [p.lng, p.lat] },
            properties: { color: tokenColor(TONE_TOKEN[p.tone]), z: p.tone === "ok" ? 0 : 1 },
          })),
        },
      });
      m.addLayer({
        id: "fleet",
        type: "circle",
        source: "fleet",
        layout: { "circle-sort-key": ["get", "z"] },
        paint: { "circle-radius": 4.5, "circle-color": ["get", "color"], "circle-stroke-width": 1.5, "circle-stroke-color": ring },
      });
    });
    return () => m.remove();
  }, [points, locale]);

  return <div ref={container} className="size-full" aria-hidden />;
}
