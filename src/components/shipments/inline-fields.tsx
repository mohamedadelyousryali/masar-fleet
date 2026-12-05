"use client";

import { Button } from "@/components/atoms/button";
import { useState } from "react";
import type { Dictionary } from "@/i18n/dictionary";
import { useAction } from "@/lib/use-action";
import { Input } from "@/components/atoms/input";
import { quickEditShipmentAction } from "@/server/actions";

type T = Dictionary["shipments"]["inline"];
type Code = keyof T["errors"];

// One cell of a shipment that has no vehicle yet (window, weight or customer
// ref), edited in place: click it, Enter or leaving it saves, Escape cancels.
// A shipment with a vehicle is changed on its page instead, so its driver
// gets a change card.
export function InlineCell({
  id,
  field,
  value,
  label,
  t,
}: {
  id: string;
  field: "window" | "weight" | "ref";
  value: {
    from?: string;
    to?: string;
    weightKg?: number;
    customerRef?: string;
  };
  label: React.ReactNode;
  t: T;
}) {
  const initial = {
    from: value.from ?? "",
    to: value.to ?? "",
    weight: String(value.weightKg ?? ""),
    ref: value.customerRef ?? "",
  };
  const [editing, setEditing] = useState(false);
  const [v, setV] = useState(initial);
  const [error, setError] = useState<Code | null>(null);
  const { pending, run } = useAction();

  const reset = () => {
    setV(initial);
    setEditing(false);
    setError(null);
  };
  const save = () => {
    const patch =
      field === "window"
        ? v.from === initial.from && v.to === initial.to
          ? null
          : { from: v.from, to: v.to }
        : field === "weight"
          ? v.weight === initial.weight
            ? null
            : { weightKg: Number(v.weight) }
          : v.ref.trim() === initial.ref
            ? null
            : { customerRef: v.ref };
    if (!patch) return reset();
    // Problems are shown in the cell, not as a toast.
    run(async () => {
      const r = await quickEditShipmentAction(id, patch);
      if (!r.ok)
        return setError(
          r.code === "weight" ||
            r.code === "duplicate_ref" ||
            r.code === "has_vehicle"
            ? r.code
            : "window",
        );
      setError(null);
      setEditing(false);
    });
  };
  const keys = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      save();
    }
    if (e.key === "Escape") reset();
  };
  // Leaving the cell (not moving between its own inputs) saves.
  const blur = (e: React.FocusEvent<HTMLSpanElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) save();
  };

  if (!editing)
    return (
      <Button
        variant="text"
        title={t.edit}
        data-inline={field}
        onClick={() => setEditing(true)}
        className="px-0.5 text-start text-default underline decoration-dotted decoration-(--color-text-tertiary)/60 hover:bg-neutral-subtle hover:text-default"
      >
        {label}
      </Button>
    );
  return (
    <span className="inline-flex flex-col gap-0.5">
      <span onBlur={blur} className="inline-flex items-center gap-1">
        {field === "window" && (
          <>
            <Input
              size="sm"
              invalid={!!error}
              aria-label="from"
              type="time"
              dir="ltr"
              autoFocus
              value={v.from}
              onKeyDown={keys}
              onChange={(e) => setV({ ...v, from: e.target.value })}
              className="w-auto"
              disabled={pending}
            />
            –
            <Input
              size="sm"
              invalid={!!error}
              aria-label="to"
              type="time"
              dir="ltr"
              value={v.to}
              onKeyDown={keys}
              onChange={(e) => setV({ ...v, to: e.target.value })}
              className="w-auto"
              disabled={pending}
            />
          </>
        )}
        {field === "weight" && (
          <Input
            size="sm"
            invalid={!!error}
            aria-label="kg"
            type="number"
            min={1}
            dir="ltr"
            autoFocus
            value={v.weight}
            onKeyDown={keys}
            onChange={(e) => setV({ ...v, weight: e.target.value })}
            className="w-20"
            disabled={pending}
          />
        )}
        {field === "ref" && (
          <Input
            size="sm"
            invalid={!!error}
            aria-label="ref"
            dir="ltr"
            autoFocus
            value={v.ref}
            onKeyDown={keys}
            onChange={(e) => setV({ ...v, ref: e.target.value })}
            className="w-28"
            disabled={pending}
          />
        )}
      </span>
      {error && (
        <span
          role="alert"
          className="text-caption whitespace-normal text-danger"
        >
          {t.errors[error]}
        </span>
      )}
    </span>
  );
}
