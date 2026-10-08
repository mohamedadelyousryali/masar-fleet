"use client";

import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { STYLE_URL, localizeLabels, tokenColor } from "@/components/map/fleet-map";
import type { Locale } from "@/i18n/config";

type Point = { lat: number; lng: number };

// Settings → Branches → Add branch: click the map to drop the depot pin,
// click again to move it. Opens on the chosen city.
export function DepotPicker({
  locale,
  center,
  value,
  onPick,
}: {
  locale: Locale;
  center: Point;
  value: Point | null;
  onPick: (p: Point) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const marker = useRef<maplibregl.Marker | null>(null);
  const onPickRef = useRef(onPick);
  useEffect(() => {
    onPickRef.current = onPick;
  });

  // Create the map once.
  const startRef = useRef(center);
  useEffect(() => {
    if (!container.current) return;
    const m = new maplibregl.Map({
      container: container.current,
      style: STYLE_URL,
      center: [startRef.current.lng, startRef.current.lat],
      zoom: 9,
      attributionControl: { compact: true },
    });
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), locale === "ar" ? "top-right" : "top-left");
    m.on("style.load", () => localizeLabels(m, locale));
    m.on("click", (e) => onPickRef.current({ lat: +e.lngLat.lat.toFixed(5), lng: +e.lngLat.lng.toFixed(5) }));
    m.getCanvas().style.cursor = "crosshair";
    map.current = m;
    return () => {
      m.remove();
      map.current = null;
      marker.current = null;
    };
  }, [locale]);

  // A new city → fly there.
  useEffect(() => {
    map.current?.flyTo({ center: [center.lng, center.lat], zoom: 9, duration: 600 });
  }, [center.lat, center.lng]);

  // The pin follows the picked point.
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    if (!value) {
      marker.current?.remove();
      marker.current = null;
      return;
    }
    if (!marker.current) marker.current = new maplibregl.Marker({ color: tokenColor("--map-marker-brand") }).setLngLat([value.lng, value.lat]).addTo(m);
    else marker.current.setLngLat([value.lng, value.lat]);
  }, [value]);

  return <div ref={container} data-testid="depot-map" className="size-full" />;
}
