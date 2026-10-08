"use client";

import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { STYLE_URL, localizeLabels, tokenColor } from "@/components/map/fleet-map";
import type { Locale } from "@/i18n/config";

type Point = { lat: number; lng: number };

function pin(color: string, svg: string) {
  const el = document.createElement("div");
  el.innerHTML = `
    <div style="width:28px;height:28px;border-radius:9999px;background:${color};display:grid;place-items:center;
      box-shadow:0 0 0 2px var(--map-marker-ring),0 1px 4px rgb(0 0 0 / .35);">
      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" style="stroke:var(--map-marker-glyph)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${svg}</svg>
    </div>`;
  return el;
}

// Check page evidence: the station and where the tracker put the truck at
// that minute, joined by a dashed line. No tracker position → the station alone.
export function FillMap({ locale, station, truck, labels }: { locale: Locale; station: Point; truck: Point | null; labels: { station: string; truck: string } }) {
  const container = useRef<HTMLDivElement>(null);
  const tLat = truck?.lat;
  const tLng = truck?.lng;
  useEffect(() => {
    const truck = tLat != null && tLng != null ? { lat: tLat, lng: tLng } : null;
    if (!container.current) return;
    const m = new maplibregl.Map({
      container: container.current,
      style: STYLE_URL,
      center: [station.lng, station.lat],
      zoom: 12,
      attributionControl: { compact: true },
    });
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), locale === "ar" ? "top-left" : "top-right");
    m.on("style.load", () => {
      localizeLabels(m, locale);
      if (!truck) return;
      m.addSource("gap", {
        type: "geojson",
        data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: [[station.lng, station.lat], [truck.lng, truck.lat]] } },
      });
      m.addLayer({ id: "gap", type: "line", source: "gap", paint: { "line-color": tokenColor("--map-marker-danger"), "line-width": 2, "line-dasharray": [2, 2] } });
    });
    // Station: a pump. Truck: a box.
    new maplibregl.Marker({ element: pin("var(--map-marker-brand)", '<path d="M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h12M14 10h2a2 2 0 0 1 2 2v3a1 1 0 0 0 2 0V8l-3-3"/>') })
      .setLngLat([station.lng, station.lat])
      .setPopup(new maplibregl.Popup({ offset: 16, closeButton: false }).setText(labels.station))
      .addTo(m);
    if (!truck) return () => m.remove();
    new maplibregl.Marker({ element: pin("var(--map-marker-ink)", '<rect x="3" y="7" width="12" height="9" rx="1"/><path d="M15 10h4l2 3v3h-6"/><circle cx="7" cy="18" r="1.5"/><circle cx="17" cy="18" r="1.5"/>') })
      .setLngLat([truck.lng, truck.lat])
      .setPopup(new maplibregl.Popup({ offset: 16, closeButton: false }).setText(labels.truck))
      .addTo(m);
    m.fitBounds(
      [
        [Math.min(station.lng, truck.lng), Math.min(station.lat, truck.lat)],
        [Math.max(station.lng, truck.lng), Math.max(station.lat, truck.lat)],
      ],
      { padding: 48, maxZoom: 15, duration: 0 }
    );
    return () => m.remove();
  }, [locale, station.lat, station.lng, tLat, tLng, labels.station, labels.truck]);

  return <div ref={container} data-testid="fill-map" className="size-full" />;
}
