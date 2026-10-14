"use client";

import dynamic from "next/dynamic";

// maplibre is heavy; load it after the page, in the browser only.
export const MiniMapLazy = dynamic(() => import("./mini-map"), {
  ssr: false,
  loading: () => <div className="size-full animate-pulse bg-muted motion-reduce:animate-none" />,
});
