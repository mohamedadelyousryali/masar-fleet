"use client";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

// The best vehicle for a shipment that has none yet, marked "suggested"; the
// reason behind it shows on hover or keyboard focus.
export function SuggestedVehicle({ plate, driver, tag, why, title }: { plate: string; driver: string; tag: string; why: string[]; title: string }) {
  return (
    <Tooltip>
      <TooltipTrigger
        aria-label={`${title}: ${why.join(" · ")}`}
        className="inline-flex max-w-full items-center gap-1.5 rounded text-start outline-offset-2 hover:underline"
      >
        <span className="shrink-0 rounded border border-dashed border-primary/60 px-1 text-[10px] font-medium text-primary">{tag}</span>
        <span dir="ltr" className="shrink-0 tabular-nums">
          {plate}
        </span>
        <span className="truncate text-muted-foreground">{driver}</span>
      </TooltipTrigger>
      <TooltipContent className="flex-col items-start">
        <span className="font-medium">{title}</span>
        {why.map((w) => (
          <span key={w}>{w}</span>
        ))}
      </TooltipContent>
    </Tooltip>
  );
}
