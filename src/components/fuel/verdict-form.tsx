"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { fuelVerdictAction } from "@/server/actions";
import type { FuelVerdict } from "@/db/schema";
import { cn } from "@/lib/utils";
import { useAction } from "@/lib/use-action";

const ORDER: FuelVerdict[] = ["mechanical", "fraud", "behavior", "data_error", "ok"];

// The system pre-selects what the evidence suggests (D11). The controller
// always makes the call: a suggestion, never an automatic accusation.
export function VerdictForm({
  incidentId,
  suggested,
  current,
  labels,
}: {
  incidentId: string;
  suggested: FuelVerdict;
  current: FuelVerdict | null;
  labels: { verdict: Record<FuelVerdict, string>; hint: Record<FuelVerdict, string>; note: string; decide: string; suggestedTag: string };
}) {
  const [choice, setChoice] = useState<FuelVerdict>(current ?? suggested);
  const [note, setNote] = useState("");
  const { pending, run: act } = useAction();
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        act(() => fuelVerdictAction(incidentId, choice, note), { success: "saved" });
      }}
    >
      <div role="radiogroup" className="flex flex-col gap-2">
        {ORDER.map((v) => (
          <label
            key={v}
            className={cn(
              "flex cursor-pointer gap-3 rounded-lg border p-3 text-sm transition",
              choice === v ? "border-primary bg-primary/5" : "hover:bg-muted/50"
            )}
          >
            <input type="radio" name="verdict" value={v} checked={choice === v} onChange={() => setChoice(v)} className="mt-1 accent-primary" />
            <span>
              <span className="font-medium">
                {labels.verdict[v]}
                {v === suggested && <span className="ms-2 rounded bg-primary/10 px-1.5 py-0.5 text-xs text-primary">{labels.suggestedTag}</span>}
              </span>
              <span className="block text-xs text-muted-foreground">{labels.hint[v]}</span>
            </span>
          </label>
        ))}
      </div>
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        rows={2}
        placeholder={labels.note}
        className="rounded-lg border bg-background px-3 py-2 text-sm"
      />
      <Button type="submit" disabled={pending}>
        {labels.decide}
      </Button>
    </form>
  );
}
