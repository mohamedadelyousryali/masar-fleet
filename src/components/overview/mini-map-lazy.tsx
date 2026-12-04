"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/atoms/skeleton";

// maplibre is heavy; load it after the page, in the browser only.
export const MiniMapLazy = dynamic(() => import("./mini-map"), {
  ssr: false,
  loading: () => <Skeleton radius="none" className="size-full" />,
});
