"use client";

import { useState } from "react";
import { CheckCircle2, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DEFAULT_THRESHOLDS, THRESHOLD_KEYS, THRESHOLD_LIMITS, type Thresholds } from "@/domain/settings/thresholds";
import type { InsightsDictionary } from "@/i18n/insights-dictionary";
import { fill } from "@/i18n/fill";
import { resetThresholdsAction, saveThresholdsAction } from "@/server/planning-actions";
import { useAction } from "@/lib/use-action";

type Labels = InsightsDictionary["settings"]["thresholds"];

// Settings → Alert rules. Admin edits; everyone else sees the same form disabled.
export function ThresholdsForm({
  initial,
  canEdit,
  locale,
  labels,
}: {
  initial: Thresholds;
  canEdit: boolean;
  locale: string;
  labels: Labels;
}) {
  const [values, setValues] = useState<Thresholds>(initial);
  const [status, setStatus] = useState<"idle" | "saved" | "failed">("idle");
  const { pending, run: act } = useAction();
  const num = (n: number) => new Intl.NumberFormat(locale === "ar" ? "ar-SA" : "en").format(n);

  // Saved / failed is shown inline under the form; a thrown error still toasts.
  const run = (fn: () => Promise<{ ok: boolean; saved?: Thresholds }>) =>
    act(async () => {
      const res = await fn();
      if (res.ok && res.saved) {
        setValues(res.saved);
        setStatus("saved");
      } else setStatus("failed");
    });

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => saveThresholdsAction(values));
      }}
    >
      <fieldset disabled={!canEdit || pending} className="grid gap-4 sm:grid-cols-2">
        {THRESHOLD_KEYS.map((key) => {
          const f = labels.fields[key];
          const lim = THRESHOLD_LIMITS[key];
          return (
            <label key={key} className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium">{f.label}</span>
              <span className="text-xs text-muted-foreground">{f.hint}</span>
              <span className="flex items-center gap-2">
                <input
                  type="number"
                  inputMode="numeric"
                  dir="ltr"
                  min={lim.min}
                  max={lim.max}
                  step={lim.step}
                  required
                  value={values[key]}
                  onChange={(e) => {
                    setStatus("idle");
                    setValues((v) => ({ ...v, [key]: e.target.valueAsNumber }));
                  }}
                  className="h-8 w-28 rounded-lg border bg-background px-2.5 tabular-nums disabled:opacity-60"
                />
                <span className="text-muted-foreground">{f.unit}</span>
              </span>
              <span className="text-xs text-muted-foreground">
                {fill(labels.default, { n: num(DEFAULT_THRESHOLDS[key]) })} · {fill(labels.range, { min: num(lim.min), max: num(lim.max) })}
              </span>
            </label>
          );
        })}
      </fieldset>
      {canEdit && (
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={pending}>
            {pending ? labels.saving : labels.save}
          </Button>
          <Button type="button" variant="ghost" disabled={pending} onClick={() => run(() => resetThresholdsAction())}>
            {labels.reset}
          </Button>
          <span role="status" className="text-sm">
            {status === "saved" && (
              <span className="flex items-center gap-1.5 text-status-ok">
                <CheckCircle2 className="size-4" />
                {labels.saved}
              </span>
            )}
            {status === "failed" && (
              <span className="flex items-center gap-1.5 text-status-danger">
                <AlertTriangle className="size-4" />
                {labels.failed}
              </span>
            )}
          </span>
        </div>
      )}
    </form>
  );
}
