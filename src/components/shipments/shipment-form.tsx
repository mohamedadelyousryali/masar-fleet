"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, FormStatus, inputClass } from "@/components/settings/field";
import type { Dictionary } from "@/i18n/dictionary";
import { useAction } from "@/lib/use-action";
import { createShipmentAction, editShipmentAction } from "@/server/actions";

type T = Dictionary["shipments"];
type Place = { id: string; name: string };
export type ShipmentFormValues = {
  branchId: string;
  customer: string;
  customerRef: string;
  pickupId: string;
  destinationId: string;
  addressNote: string;
  day: string;
  from: string;
  to: string;
  weightKg: string;
  cargo: string;
  recipientName: string;
  recipientPhone: string;
};

// New shipment (all fields) or Edit (time, address, cargo, contact). Pickup
// defaults to the branch depot. Errors come back from the server as codes.
export function ShipmentForm({
  mode,
  shipmentId,
  initial,
  places,
  branches,
  locale,
  t,
}: {
  mode: "create" | "edit";
  shipmentId?: string;
  initial: ShipmentFormValues;
  places: Record<string, { depot: Place; destinations: Place[] }>;
  branches: { value: string; label: string }[];
  locale: string;
  t: T;
}) {
  const tf = t.form;
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [error, setError] = useState<keyof T["form"]["errors"] | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const { pending, run } = useAction();
  const set =
    (k: keyof ShipmentFormValues) =>
    (
      e: React.ChangeEvent<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      >,
    ) => {
      setOk(null);
      const value = e.target.value;
      // A new branch has other places: start again from its depot.
      setV((x) =>
        k === "branchId"
          ? { ...x, branchId: value, pickupId: "", destinationId: "" }
          : { ...x, [k]: value },
      );
    };
  const branchPlaces = places[v.branchId] ?? {
    depot: { id: "", name: "" },
    destinations: [],
  };
  const err = (codes: (keyof T["form"]["errors"])[]) =>
    error && codes.includes(error) ? tf.errors[error] : null;

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData();
        for (const [k, val] of Object.entries(v)) form.set(k, val);
        run(async () => {
          const r =
            mode === "create"
              ? await createShipmentAction(form)
              : await editShipmentAction(shipmentId!, form);
          if (!r.ok)
            return setError(r.code === "has_vehicle" ? "not_open" : r.code);
          setError(null);
          if (mode === "create") router.push(`/${locale}/shipments/${r.id}`);
          else setOk(t.detail.saved);
        });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {mode === "create" && (
          <>
            <Field label={tf.customer} error={err(["customer"])}>
              <input
                value={v.customer}
                onChange={set("customer")}
                aria-invalid={error === "customer"}
                className={inputClass}
                autoComplete="off"
              />
            </Field>
            <Field
              label={tf.customerRef}
              hint={tf.customerRefHint}
              error={err(["duplicate_ref"])}
            >
              <input
                value={v.customerRef}
                onChange={set("customerRef")}
                dir="ltr"
                className={`${inputClass} text-start`}
                autoComplete="off"
              />
            </Field>
            <Field label={tf.branch}>
              <select
                value={v.branchId}
                onChange={set("branchId")}
                className={`${inputClass} px-2`}
              >
                {branches.map((b) => (
                  <option key={b.value} value={b.value}>
                    {b.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={tf.pickup}>
              <select
                value={v.pickupId}
                onChange={set("pickupId")}
                className={`${inputClass} px-2`}
              >
                <option value="">
                  {tf.depot.replace("{name}", branchPlaces.depot.name)}
                </option>
                {branchPlaces.destinations.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </Field>
          </>
        )}
        <Field label={tf.destination} error={err(["place"])}>
          <select
            value={v.destinationId}
            onChange={set("destinationId")}
            aria-invalid={error === "place"}
            className={`${inputClass} px-2`}
          >
            <option value="">—</option>
            {branchPlaces.destinations.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label={tf.addressNote}>
          <input
            value={v.addressNote}
            onChange={set("addressNote")}
            className={inputClass}
            autoComplete="off"
          />
        </Field>
        <div className="grid grid-cols-3 gap-2 sm:col-span-2">
          <Field label={tf.day} error={err(["window"])}>
            <input
              type="date"
              value={v.day}
              onChange={set("day")}
              disabled={mode === "edit"}
              dir="ltr"
              className={inputClass}
            />
          </Field>
          <Field label={tf.from}>
            <input
              type="time"
              value={v.from}
              onChange={set("from")}
              aria-invalid={error === "window"}
              dir="ltr"
              className={inputClass}
            />
          </Field>
          <Field label={tf.to}>
            <input
              type="time"
              value={v.to}
              onChange={set("to")}
              aria-invalid={error === "window"}
              dir="ltr"
              className={inputClass}
            />
          </Field>
        </div>
        <Field label={tf.weight} error={err(["weight"])}>
          <input
            type="number"
            min={1}
            value={v.weightKg}
            onChange={set("weightKg")}
            aria-invalid={error === "weight"}
            dir="ltr"
            className={inputClass}
          />
        </Field>
        <Field label={tf.cargo}>
          <input
            value={v.cargo}
            onChange={set("cargo")}
            className={inputClass}
            autoComplete="off"
          />
        </Field>
        <Field label={tf.recipientName}>
          <input
            value={v.recipientName}
            onChange={set("recipientName")}
            className={inputClass}
            autoComplete="off"
          />
        </Field>
        <Field label={tf.recipientPhone} error={err(["phone"])}>
          <input
            value={v.recipientPhone}
            onChange={set("recipientPhone")}
            inputMode="tel"
            dir="ltr"
            aria-invalid={error === "phone"}
            className={`${inputClass} text-start`}
            autoComplete="off"
          />
        </Field>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {mode === "create" ? tf.create : t.detail.save}
        </Button>
        <FormStatus
          ok={ok}
          error={error === "not_open" ? tf.errors.not_open : null}
        />
      </div>
      {mode === "edit" && (
        <p className="text-xs text-muted-foreground">{t.detail.editHint}</p>
      )}
    </form>
  );
}
