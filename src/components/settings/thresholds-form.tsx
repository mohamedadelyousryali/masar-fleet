"use client";

import { useEffect, useState } from "react";
import { Gauge, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DEFAULT_THRESHOLDS,
  THRESHOLD_KEYS,
  THRESHOLD_LIMITS,
  outOfRange,
  resetChanges,
  type Thresholds,
} from "@/domain/settings/thresholds";
import type { Dictionary } from "@/i18n/dictionary";
import { fill } from "@/i18n/fill";
import { useAction } from "@/lib/use-action";
import { previewThresholdsAction, resetThresholdsAction, saveThresholdsAction } from "@/server/settings-actions";
import type { ThresholdPreview } from "@/server/settings";
import { FormStatus } from "./field";

type Labels = Dictionary["settings"]["alertRules"] & Pick<Dictionary["settings"], "save" | "saving" | "cancel">;
type Draft = Record<keyof Thresholds, number>;
const FUEL: (keyof Thresholds)[] = ["fuelOverPct", "fuelDistanceM"];
const SERVICE: (keyof Thresholds)[] = ["serviceSoonKm", "serviceSoonDays"];

// Settings → Workspace → Alert rules (Admin only). Before saving, the impact
// preview replays last week's data with the new values next to the current
// ones. A value outside its range is refused inline and stays in the field.
export function ThresholdsForm({ initial, locale, labels }: { initial: Thresholds; locale: string; labels: Labels }) {
  const [saved, setSaved] = useState<Thresholds>(initial);
  const [values, setValues] = useState<Draft>(initial);
  const [status, setStatus] = useState<"idle" | "saved" | "reset" | "failed">("idle");
  const [confirmReset, setConfirmReset] = useState(false);
  const [preview, setPreview] = useState<{ key: string; data: ThresholdPreview } | null>(null);
  const { pending, run } = useAction();
  const num = (n: number) => new Intl.NumberFormat(locale === "ar" ? "ar-SA" : "en").format(n);

  const bad = outOfRange(values);
  const changed = THRESHOLD_KEYS.some((k) => values[k] !== saved[k]);
  const draftKey = JSON.stringify(values);
  const showPreview = changed && !bad.length;

  // Impact preview: recount (debounced) whenever the draft changes.
  useEffect(() => {
    if (!showPreview) return;
    const timer = setTimeout(async () => {
      try {
        const r = await previewThresholdsAction(values);
        if (r.ok) setPreview({ key: draftKey, data: r.preview });
      } catch {
        // The preview is a help, not a step: saving still works without it.
      }
    }, 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftKey, showPreview]);

  const done = (next: Thresholds, kind: "saved" | "reset") => {
    setSaved(next);
    setValues(next);
    setStatus(kind);
    setConfirmReset(false);
  };

  const changes = resetChanges(saved);
  const current = preview?.key === draftKey ? preview.data : null;
  const fuelChanged = FUEL.some((k) => values[k] !== saved[k]);
  const serviceChanged = SERVICE.some((k) => values[k] !== saved[k]);

  return (
    <form
      className="space-y-5"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (bad.length) return setStatus("failed");
        run(async () => {
          const r = await saveThresholdsAction(values);
          if (r.ok) done(r.saved, "saved");
          else setStatus("failed");
        });
      }}
    >
      <fieldset disabled={pending} className="grid gap-5 sm:grid-cols-2">
        {THRESHOLD_KEYS.map((key) => {
          const f = labels.fields[key];
          const lim = THRESHOLD_LIMITS[key];
          const wrong = bad.includes(key);
          return (
            <label key={key} className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium">{f.label}</span>
              <span className="text-xs text-muted-foreground">{f.hint}</span>
              <span className="flex items-center gap-2">
                <input
                  type="number"
                  inputMode="numeric"
                  dir="ltr"
                  step={lim.step}
                  value={Number.isNaN(values[key]) ? "" : values[key]}
                  aria-invalid={wrong}
                  onChange={(e) => {
                    setStatus("idle");
                    setValues((v) => ({ ...v, [key]: e.target.valueAsNumber }));
                  }}
                  className="h-8 w-28 rounded-lg border bg-background px-2.5 tabular-nums disabled:opacity-60 aria-invalid:border-status-danger aria-invalid:ring-2 aria-invalid:ring-status-danger/20"
                />
                <span className="text-muted-foreground">{f.unit}</span>
              </span>
              {wrong ? (
                <span role="alert" className="text-xs text-status-danger">
                  {fill(labels.outOfRange, { min: num(lim.min), max: num(lim.max) })}
                </span>
              ) : (
                <span className="text-xs text-muted-foreground">
                  {fill(labels.default, { n: num(DEFAULT_THRESHOLDS[key]) })} · {fill(labels.range, { min: num(lim.min), max: num(lim.max) })}
                </span>
              )}
            </label>
          );
        })}
      </fieldset>

      {showPreview && (
        <section aria-live="polite" className="rounded-lg border bg-muted/40 p-3 text-sm">
          <h3 className="mb-1.5 flex items-center gap-1.5 font-medium">
            <Gauge className="size-4" />
            {labels.preview.title}
          </h3>
          {!current ? (
            <p className="text-muted-foreground">{labels.preview.loading}</p>
          ) : (
            <ul className="space-y-1">
              {fuelChanged && (
                <li>
                  {fill(labels.preview.fuel, { next: num(current.fuel.next), current: num(current.fuel.current), total: num(current.fuel.checked) })}
                  {current.fuel.next === current.fuel.current && <span className="text-muted-foreground"> {labels.preview.same}</span>}
                </li>
              )}
              {serviceChanged && (
                <li>
                  {fill(labels.preview.service, { next: num(current.service.next), current: num(current.service.current) })}
                  {current.service.next === current.service.current && <span className="text-muted-foreground"> {labels.preview.same}</span>}
                </li>
              )}
            </ul>
          )}
          <p className="mt-1.5 text-xs text-muted-foreground">{labels.preview.basis}</p>
        </section>
      )}

      {confirmReset && (
        <section role="alertdialog" aria-labelledby="reset-title" className="rounded-lg border border-status-warn/40 bg-status-warn/10 p-3 text-sm">
          <h3 id="reset-title" className="font-medium">
            {labels.resetTitle}
          </h3>
          {changes.length ? (
            <>
              <p className="mt-1 text-muted-foreground">{labels.resetBody}</p>
              <ul className="mt-1.5 space-y-0.5">
                {changes.map(([k, from, to]) => (
                  <li key={k}>
                    <span className="font-medium">{labels.fields[k].label}</span>:{" "}
                    <span className="tabular-nums" dir="ltr">
                      {num(from)} → {num(to)}
                    </span>{" "}
                    {labels.fields[k].unit}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mt-1 text-muted-foreground">{labels.resetNone}</p>
          )}
          <div className="mt-3 flex gap-2">
            {changes.length > 0 && (
              <Button
                type="button"
                size="sm"
                disabled={pending}
                onClick={() =>
                  run(async () => {
                    const r = await resetThresholdsAction();
                    if (r.ok) done(r.saved, "reset");
                    else setStatus("failed");
                  })
                }
              >
                {labels.resetConfirm}
              </Button>
            )}
            <Button type="button" size="sm" variant="ghost" onClick={() => setConfirmReset(false)}>
              {labels.cancel}
            </Button>
          </div>
        </section>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending || !changed}>
          {pending ? labels.saving : labels.save}
        </Button>
        <Button type="button" variant="ghost" disabled={pending} onClick={() => setConfirmReset(true)}>
          <RotateCcw className="size-4" />
          {labels.reset}
        </Button>
        <FormStatus
          ok={status === "saved" ? labels.saved : status === "reset" ? labels.resetDone : null}
          error={status === "failed" ? labels.failed : null}
        />
      </div>
    </form>
  );
}
