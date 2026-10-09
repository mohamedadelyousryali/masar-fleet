"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { assignTripAction } from "@/server/actions";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";

export type AssignOption = {
  vehicleId: string;
  plate: string;
  driver: string;
  extra: string;
  why: string[];
};

// The vehicle cell of a shipment that needs one. Opening it lists the vehicles
// that fit, the suggested one first and marked; picking one assigns it right
// away. "Other vehicle…" opens the shipment page for the full list.
export function AssignPicker({
  tripId,
  options,
  otherHref,
  labels,
}: {
  tripId: string;
  options: AssignOption[];
  otherHref: string;
  labels: { pick: string; suggested: string; other: string };
}) {
  const { pending, run, t } = useAction();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={pending}
        className={cn(buttonVariants({ size: "sm", variant: "outline" }))}
      >
        {labels.pick}
        <ChevronDown data-icon="inline-end" className="size-3.5 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-auto min-w-72">
        {options.map((o, i) => (
          <DropdownMenuItem
            key={o.vehicleId}
            onClick={() =>
              run(() => assignTripAction(tripId, o.vehicleId), {
                success: "assigned",
                failure: (r) => t.assign[r.code as keyof typeof t.assign],
              })
            }
            className="items-start py-1.5"
          >
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5">
                <span dir="ltr" className="tabular-nums">
                  {o.plate}
                </span>
                <span className="truncate text-muted-foreground">
                  {o.driver}
                </span>
                {i === 0 && (
                  <Badge variant="secondary">{labels.suggested}</Badge>
                )}
              </span>
              <span className="block text-xs text-muted-foreground">
                {o.why.join(" · ")}
              </span>
            </span>
            <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
              {o.extra}
            </span>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link prefetch={false} href={otherHref} />}>
          {labels.other}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
