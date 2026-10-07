"use client";

import { Info } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

// A small "i" beside a title that explains how the number is worked out.
// It's a button so keyboard users can reach it; hidden on paper.
export function InfoTip({ text, label, className }: { text: string; label: string; className?: string }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            aria-label={label}
            className={cn(
              "inline-flex shrink-0 cursor-help rounded-full text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring print:hidden",
              className
            )}
          />
        }
      >
        <Info className="size-3.5" aria-hidden />
      </TooltipTrigger>
      <TooltipContent className="text-start leading-relaxed">{text}</TooltipContent>
    </Tooltip>
  );
}

// A card title with its InfoTip on the same line.
export function TitleWithInfo({ title, info, label }: { title: string; info?: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {title}
      {info && <InfoTip text={info} label={label} />}
    </span>
  );
}
