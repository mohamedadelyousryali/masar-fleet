"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { fuelVerdictAction } from "@/server/actions";
import type { FuelVerdict } from "@/db/schema";
import { cn } from "@/lib/utils";
import { useAction } from "@/lib/use-action";

const ORDER: FuelVerdict[] = ["fraud", "mechanical", "behavior", "data_error", "ok"];
type Code = "not_found" | "note_required" | "driver_not_heard" | "locked";

export type VerdictLabels = {
  verdict: Record<FuelVerdict, string>;
  hint: Record<FuelVerdict, string>;
  effect: Record<FuelVerdict, string>;
  errors: Record<Code, string>;
  noteRequired: string;
  noteOptional: string;
  fraudNeedsAnswer: string;
  decide: string;
  revise: string;
  cancel: string;
  suggestedTag: string;
};

// The system marks what the evidence suggests; the Ops Manager decides
// (docs/ux/fuel.md). Under each choice: what saving it will do. Fraud needs
// the driver heard and a note; a revision always needs a note. Once decided,
// the form stays folded behind "Revise verdict".
export function VerdictForm({
  incidentId,
  suggested,
  current,
  heard,
  labels,
}: {
  incidentId: string;
  suggested: FuelVerdict;
  current: FuelVerdict | null;
  heard: boolean;
  labels: VerdictLabels;
}) {
  const [open, setOpen] = useState(!current);
  const [choice, setChoice] = useState<FuelVerdict>(current ?? suggested);
  const [note, setNote] = useState("");
  const { pending, run: act } = useAction();
  const noteRequired = choice === "fraud" || !!current;
  const blocked = choice === "fraud" && !heard;

  if (!open) {
    return (
      <Button variant="outline" onClick={() => setOpen(true)}>
        {labels.revise}
      </Button>
    );
  }

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        act(() => fuelVerdictAction(incidentId, choice, note), {
          success: "saved",
          failure: (r) => (r.code ? labels.errors[r.code as Code] : undefined),
          onDone: () => {
            setNote("");
            if (current) setOpen(false);
          },
        });
      }}
    >
      <div role="radiogroup" className="flex flex-col gap-2">
        {ORDER.map((v) => (
          <label
            key={v}
            className={cn(
              "flex cursor-pointer gap-3 rounded-lg border p-3 text-sm transition",
              choice === v ? "border-primary bg-brand-subtle" : "hover:bg-muted/50"
            )}
          >
            <input type="radio" name="verdict" value={v} checked={choice === v} onChange={() => setChoice(v)} className="mt-1 accent-primary" />
            <span>
              <span className="font-medium">
                {labels.verdict[v]}
                {v === suggested && <span className="ms-2 rounded bg-brand-subtle px-1.5 py-0.5 text-xs text-brand-text">{labels.suggestedTag}</span>}
              </span>
              <span className="block text-xs text-muted-foreground">{labels.hint[v]}</span>
              <span className="mt-1 block text-xs">→ {labels.effect[v]}</span>
            </span>
          </label>
        ))}
      </div>
      {blocked && <p className="rounded-lg bg-status-warn/10 px-3 py-2 text-xs text-status-warn-foreground">{labels.fraudNeedsAnswer}</p>}
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        rows={2}
        required={noteRequired}
        placeholder={noteRequired ? labels.noteRequired : labels.noteOptional}
        className="rounded-lg border bg-background px-3 py-2 text-sm"
      />
      <div className="flex gap-2">
        <Button type="submit" className="flex-1" disabled={pending || blocked || (noteRequired && !note.trim())}>
          {labels.decide}
        </Button>
        {current && (
          <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
            {labels.cancel}
          </Button>
        )}
      </div>
    </form>
  );
}
