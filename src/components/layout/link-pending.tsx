"use client";

import { useLinkStatus } from "next/link";
import { cn } from "@/lib/utils";

// A small dot on the link that was just clicked, for slow networks. Always
// rendered (only its opacity changes, so nothing shifts) and delayed 100 ms
// so fast navigations don't flash it. Must sit inside a <Link>.
export function LinkPending({ className }: { className?: string }) {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden
      className={cn(
        "size-1.5 shrink-0 rounded-full bg-brand-solid opacity-0 transition-opacity",
        pending && "animate-pulse opacity-100 delay-100",
        className
      )}
    />
  );
}
