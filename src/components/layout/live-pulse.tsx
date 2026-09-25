"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

// Keeps every open page current without websockets: every 15 s it pings
// /api/tick (which also runs the rules engine) and re-renders the page
// only if something changed. Pauses while the tab is hidden.
export function LivePulse({ intervalMs = 15_000, scope = "office" }: { intervalMs?: number; scope?: "office" | "driver" }) {
  const router = useRouter();
  const last = useRef<string | null>(null);
  useEffect(() => {
    const tick = async () => {
      if (document.hidden) return;
      const res = await fetch(`/api/tick?scope=${scope}`, { cache: "no-store" });
      if (!res.ok) return;
      const text = await res.text();
      if (last.current !== null && last.current !== text) router.refresh();
      last.current = text;
    };
    tick();
    const id = setInterval(tick, intervalMs);
    return () => clearInterval(id);
  }, [router, intervalMs, scope]);
  return null;
}
