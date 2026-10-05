"use client";

import { useState } from "react";
import type { Dictionary } from "@/i18n/dictionary";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { quickEditShipmentAction } from "@/server/actions";

type T = Dictionary["shipments"]["inline"];
type Field = "window" | "weight" | "ref";
type Code = keyof T["errors"];

// The meta line of a shipment that has no vehicle yet: click the window, the
// weight or the customer ref to change it in place. Enter or leaving the
// field saves; Escape cancels. A shipment with a vehicle is edited on its
// page instead, so its driver gets a change card.
export function InlineFields({
  id,
  route,
  window,
  weightKg,
  weightLabel,
  customerRef,
  t,
}: {
  id: string;
  route: string;
  window: { from: string; to: string; label: string };
  weightKg: number;
  weightLabel: string;
  customerRef: string;
  t: T;
}) {
  const [editing, setEditing] = useState<Field | null>(null);
  const [v, setV] = useState({ from: window.from, to: window.to, weight: String(weightKg), ref: customerRef });
  const [error, setError] = useState<Code | null>(null);
  const { pending, run } = useAction();

  const reset = () => {
    setV({ from: window.from, to: window.to, weight: String(weightKg), ref: customerRef });
    setEditing(null);
    setError(null);
  };
  const save = () => {
    const unchanged = v.from === window.from && v.to === window.to && Number(v.weight) === weightKg && v.ref.trim() === customerRef;
    if (unchanged) return reset();
    // Errors are shown inline next to the field, not as a toast.
    run(async () => {
      const r = await quickEditShipmentAction(id, { from: v.from, to: v.to, weightKg: Number(v.weight), customerRef: v.ref });
      if (!r.ok) return setError(r.code === "weight" || r.code === "duplicate_ref" || r.code === "has_vehicle" ? r.code : "window");
      setError(null);
      setEditing(null);
    });
  };
  const keys = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      save();
    }
    if (e.key === "Escape") reset();
  };
  // Leaving the field (not moving between its own inputs) saves.
  const blur = (e: React.FocusEvent<HTMLSpanElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) save();
  };
  const chip = (field: Field, label: React.ReactNode) => (
    <button
      type="button"
      title={t.edit}
      data-inline={field}
      onClick={() => {
        setError(null);
        setEditing(field);
      }}
      className="rounded px-0.5 underline decoration-dotted underline-offset-2 hover:bg-muted hover:text-foreground"
    >
      {label}
    </button>
  );
  const input = "h-6 rounded border bg-background px-1 text-xs text-foreground";

  return (
    <div className="text-xs text-muted-foreground">
      <p className="flex flex-wrap items-center gap-x-1 gap-y-1">
        <span className="truncate">{route}</span>
        <span>·</span>
        {editing === "window" ? (
          <span onBlur={blur} className="inline-flex items-center gap-1">
            <input aria-label="from" type="time" dir="ltr" autoFocus value={v.from} onKeyDown={keys} onChange={(e) => setV({ ...v, from: e.target.value })} className={cn(input, error === "window" && "border-status-danger")} disabled={pending} />
            –
            <input aria-label="to" type="time" dir="ltr" value={v.to} onKeyDown={keys} onChange={(e) => setV({ ...v, to: e.target.value })} className={cn(input, error === "window" && "border-status-danger")} disabled={pending} />
          </span>
        ) : (
          chip("window", window.label)
        )}
        <span>·</span>
        {editing === "weight" ? (
          <span onBlur={blur}>
            <input aria-label="kg" type="number" min={1} dir="ltr" autoFocus value={v.weight} onKeyDown={keys} onChange={(e) => setV({ ...v, weight: e.target.value })} className={cn(input, "w-20", error === "weight" && "border-status-danger")} disabled={pending} />
          </span>
        ) : (
          chip("weight", weightLabel)
        )}
        <span>·</span>
        {editing === "ref" ? (
          <span onBlur={blur}>
            <input aria-label="ref" dir="ltr" autoFocus value={v.ref} onKeyDown={keys} onChange={(e) => setV({ ...v, ref: e.target.value })} className={cn(input, "w-28", error === "duplicate_ref" && "border-status-danger")} disabled={pending} />
          </span>
        ) : (
          chip("ref", customerRef ? <span dir="ltr">{customerRef}</span> : t.refEmpty)
        )}
        {editing && <span className="text-[10px]">{t.save}</span>}
      </p>
      {error && (
        <p role="alert" className="mt-0.5 text-status-danger">
          {t.errors[error]}
        </p>
      )}
    </div>
  );
}
