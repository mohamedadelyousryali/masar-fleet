"use client";

import { useState } from "react";
import { Button } from "@/components/atoms/button";
import { Badge } from "@/components/atoms/badge";
import { Checkbox } from "@/components/atoms/checkbox";
import { Radio, RadioGroup } from "@/components/atoms/radio";
import { Input } from "@/components/atoms/input";
import { fuelVerdictAction } from "@/server/actions";
import type { FuelVerdict } from "@/db/schema";
import type { DataFix } from "@/domain/fuel/anomaly";
import { useAction } from "@/lib/use-action";
import { Textarea } from "@/components/atoms/textarea";
import { Alert } from "@/components/molecules/alert";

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
  fix: { title: string; tank: string; station: string };
};

// What a data_error verdict can put right at the source, so the next fill-up
// isn't flagged for the same reason.
export type DataFixOptions = { tankLiters: number | null; station: boolean };


// The system marks what the evidence suggests; the Ops Manager decides
// (docs/ux/fuel.md). Under each choice: what saving it will do. Fraud needs
// the driver heard and a note; a revision always needs a note. Once decided,
// the form stays folded behind "Revise verdict".
export function VerdictForm({
  incidentId,
  suggested,
  current,
  heard,
  fixes,
  labels,
}: {
  incidentId: string;
  suggested: FuelVerdict;
  current: FuelVerdict | null;
  heard: boolean;
  fixes: DataFixOptions;
  labels: VerdictLabels;
}) {
  const [open, setOpen] = useState(!current);
  const [choice, setChoice] = useState<FuelVerdict>(current ?? suggested);
  const [note, setNote] = useState("");
  const [tank, setTank] = useState(fixes.tankLiters ? String(fixes.tankLiters) : "");
  const [moveStation, setMoveStation] = useState(false);
  const canFix = fixes.tankLiters !== null || fixes.station;
  const { pending, run: act } = useAction();
  const noteRequired = choice === "fraud" || !!current;
  const blocked = choice === "fraud" && !heard;

  if (!open) {
    return (
      <Button variant="secondary" onClick={() => setOpen(true)}>
        {labels.revise}
      </Button>
    );
  }

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        const fix: DataFix = {};
        if (choice === "data_error") {
          if (fixes.tankLiters !== null && Number(tank) > 0 && Number(tank) !== fixes.tankLiters) fix.tankLiters = Number(tank);
          if (moveStation) fix.moveStation = true;
        }
        act(() => fuelVerdictAction(incidentId, choice, note, fix), {
          success: "saved",
          failure: (r) => (r.code ? labels.errors[r.code as Code] : undefined),
          onDone: () => {
            setNote("");
            if (current) setOpen(false);
          },
        });
      }}
    >
      <RadioGroup<FuelVerdict> name="verdict" variant="outline" value={choice} onValueChange={setChoice}>
        {ORDER.map((v) => (
          <Radio
            key={v}
            value={v}
            label={
              <>
                {labels.verdict[v]}
                {v === suggested && <Badge tone="brand" size="sm" className="ms-2">{labels.suggestedTag}</Badge>}
              </>
            }
            description={
              <>
                {labels.hint[v]}
                <span className="mt-1 block text-default">→ {labels.effect[v]}</span>
              </>
            }
          />
        ))}
      </RadioGroup>
      {choice === "data_error" && canFix && (
        <fieldset className="flex flex-col gap-2 rounded-lg border border-dashed p-3 text-body">
          <legend className="px-1 text-caption text-tertiary">{labels.fix.title}</legend>
          {fixes.tankLiters !== null && (
            <label className="flex items-center justify-between gap-3">
              {labels.fix.tank}
              <Input
                size="sm"
                type="number"
                min={1}
                inputMode="numeric"
                value={tank}
                onChange={(e) => setTank(e.target.value)}
                className="w-24 text-end tabular-nums"
              />
            </label>
          )}
          {fixes.station && (
            <Checkbox label={labels.fix.station} checked={moveStation} onCheckedChange={setMoveStation} />
          )}
        </fieldset>
      )}
      {blocked && <Alert tone="warning" size="sm">{labels.fraudNeedsAnswer}</Alert>}
      <Textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        rows={2}
        required={noteRequired}
        placeholder={noteRequired ? labels.noteRequired : labels.noteOptional}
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
