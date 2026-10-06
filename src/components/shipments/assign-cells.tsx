"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, ChevronDown, Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { assignTripAction } from "@/server/actions";
import { useAction } from "@/lib/use-action";

export type AssignOption = {
  vehicleId: string;
  plate: string;
  driver: string;
  extra: string;
  why: string[];
};

// Vehicle, Status and Action cells of a row that needs a vehicle. The vehicle
// cell is a picker: the suggested vehicle comes first and is preselected, the
// other vehicles that fit follow, and "Other vehicle…" opens the shipment page
// for the full list. Assign gives the shipment to the one picked.
export function AssignCells({
  tripId,
  options,
  status,
  otherHref,
  labels,
}: {
  tripId: string;
  options: AssignOption[];
  status: React.ReactNode;
  otherHref: string;
  labels: { assign: string; suggested: string; why: string; other: string };
}) {
  const [picked, setPicked] = useState(options[0]);
  const { pending, run, t } = useAction();
  const suggested = picked.vehicleId === options[0].vehicleId;

  return (
    <>
      <td>
        <span className="flex items-center gap-1">
          <DropdownMenu>
            <DropdownMenuTrigger
              title={picked.driver}
              className="inline-flex items-center gap-1.5 rounded-md border bg-background px-2 py-1 text-start hover:bg-muted"
            >
              <span dir="ltr" className="tabular-nums">
                {picked.plate}
              </span>
              {suggested && (
                <Badge variant="secondary">{labels.suggested}</Badge>
              )}
              <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-auto min-w-72">
              {options.map((o, i) => (
                <DropdownMenuItem
                  key={o.vehicleId}
                  onClick={() => setPicked(o)}
                  className="items-start py-1.5"
                >
                  <Check
                    className={
                      o.vehicleId === picked.vehicleId
                        ? "mt-0.5"
                        : "invisible mt-0.5"
                    }
                  />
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
              <DropdownMenuItem render={<Link href={otherHref} />}>
                {labels.other}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Tooltip>
            <TooltipTrigger
              aria-label={`${labels.why}: ${[...picked.why, picked.extra].join(" · ")}`}
              className="shrink-0 rounded p-0.5 text-muted-foreground hover:text-foreground"
            >
              <Info className="size-3.5" />
            </TooltipTrigger>
            <TooltipContent className="flex-col items-start">
              <span className="font-medium">{picked.driver}</span>
              <span className="font-medium">{labels.why}</span>
              {[...picked.why, picked.extra].filter(Boolean).map((w) => (
                <span key={w}>{w}</span>
              ))}
            </TooltipContent>
          </Tooltip>
        </span>
      </td>
      <td>{status}</td>
      <td className="sticky end-0 bg-card text-end shadow-[inset_1px_0_0_var(--border)] rtl:shadow-[inset_-1px_0_0_var(--border)]">
        <Button
          size="sm"
          disabled={pending}
          onClick={() =>
            run(() => assignTripAction(tripId, picked.vehicleId), {
              success: "assigned",
              failure: (r) => t.assign[r.code as keyof typeof t.assign],
            })
          }
        >
          {labels.assign}
        </Button>
      </td>
    </>
  );
}
