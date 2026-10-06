"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  describeBlockReason,
  type ReasonLabels,
} from "@/components/compliance/describe";
import type { Dictionary } from "@/i18n/dictionary";
import { assignTripAction } from "@/server/actions";
import { useAction } from "@/lib/use-action";

type Option = { id: string; label: string };

// "Or pick any vehicle": any vehicle in the branch that may take work.
// Blocked or unavailable vehicles are never offered; the server still applies
// the block rules and answers with the reason if the UI is bypassed.
export function ManualAssign({
  tripId,
  options,
  locale,
  labels,
  reasonLabels,
}: {
  tripId: string;
  options: Option[];
  locale: "ar" | "en";
  labels: Pick<
    Dictionary["shipments"],
    "otherVehicle" | "pick" | "assign" | "refused" | "errors"
  >;
  reasonLabels: ReasonLabels;
}) {
  const { pending, run: act } = useAction();
  const [vehicleId, setVehicleId] = useState("");
  const [refusal, setRefusal] = useState<string[] | null>(null);

  // A refusal is explained inline, next to the picker, so it isn't also toasted.
  const assign = () => {
    setRefusal(null);
    act(
      async () => {
        const res = await assignTripAction(tripId, vehicleId);
        if (!res.ok)
          setRefusal(
            res.code === "blocked"
              ? res.reasons.map((r) =>
                  describeBlockReason(r, reasonLabels, locale),
                )
              : [labels.errors[res.code]],
          );
        return res.ok ? res : undefined;
      },
      { success: "assigned" },
    );
  };

  return (
    <div className="mt-3 border-t pt-3">
      <p className="mb-2 text-xs font-medium text-muted-foreground">
        {labels.otherVehicle}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={vehicleId}
          onChange={(e) => {
            setVehicleId(e.target.value);
            setRefusal(null);
          }}
          className="h-8 min-w-0 flex-1 rounded-lg border border-input bg-transparent px-2 text-sm"
        >
          <option value="">{labels.pick}</option>
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
        <Button
          size="sm"
          variant="outline"
          disabled={!vehicleId || pending}
          onClick={assign}
        >
          {labels.assign}
        </Button>
      </div>
      {refusal && (
        <div
          role="alert"
          className="mt-2 rounded-lg border border-status-danger/40 bg-status-danger/5 p-2 text-xs text-status-danger"
        >
          <p className="font-medium">{labels.refused}</p>
          <ul className="mt-0.5 list-inside list-disc">
            {refusal.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
