"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Plus, Trash } from "lucide-react";
import { Button } from "@/components/atoms/button";
import { Skeleton } from "@/components/atoms/skeleton";
import { SelectMenu, fieldSelect } from "@/components/molecules/select-menu";
import { CITIES, CITY_KEYS, type CityKey } from "@/domain/settings/cities";
import type { Dictionary } from "@/i18n/dictionary";
import type { Locale } from "@/i18n/config";
import { fill } from "@/i18n/fill";
import { useAction } from "@/lib/use-action";
import { addBranchAction, deleteBranchAction } from "@/server/settings-actions";
import { Field, FormStatus, inputClass } from "./field";

// MapLibre touches `window`, so it only loads in the browser.
const DepotPicker = dynamic(() => import("./depot-picker").then((m) => m.DepotPicker), {
  ssr: false,
  loading: () => <Skeleton radius="none" className="size-full" />,
});

type T = Dictionary["settings"];
type AddError = "name" | "nameTaken" | "city" | "depot" | "depotOutside";

// Settings → Branches → Add branch. A refused name keeps everything typed
// and says why under the field.
export function AddBranchForm({ locale, t }: { locale: Locale; t: T }) {
  const tb = t.branches;
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [city, setCity] = useState<CityKey>("riyadh");
  const [depot, setDepot] = useState<{ lat: number; lng: number } | null>(null);
  const [workshop, setWorkshop] = useState("");
  const [error, setError] = useState<AddError | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  const { pending, run } = useAction();
  const num = (n: number) => new Intl.NumberFormat(locale === "ar" ? "ar-SA" : "en", { maximumFractionDigits: 4 }).format(n);

  if (!open)
    return (
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={() => setOpen(true)}>
          <Plus className="icon-size-md" />
          {tb.add}
        </Button>
        <FormStatus ok={added ? fill(tb.added, { name: added }) : null} />
      </div>
    );

  return (
    <form
      className="flex flex-col gap-4 rounded-xl border p-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        run(async () => {
          const r = await addBranchAction({ name, city, lat: depot?.lat ?? null, lng: depot?.lng ?? null, workshop });
          if (!r.ok) return setError(r.code as AddError);
          setAdded(r.name);
          setError(null);
          setName("");
          setDepot(null);
          setWorkshop("");
          setOpen(false);
        });
      }}
    >
      <h3 className="font-medium">{tb.addTitle}</h3>
      <div className="layout-form">
        <Field label={tb.nameField} error={error === "name" || error === "nameTaken" ? tb.errors[error] : null}>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={error === "name" || error === "nameTaken"}
            className={inputClass}
            autoFocus
          />
        </Field>
        <Field label={tb.cityField} error={error === "city" ? tb.errors.city : null}>
          <SelectMenu
            value={city}
            options={CITY_KEYS.map((c) => ({ value: c, label: t.cities[c] }))}
            onChange={(v) => setCity(v as CityKey)}
            ariaLabel={tb.cityField}
            className={fieldSelect}
          />
        </Field>
      </div>
      <div className="flex flex-col gap-1.5 text-body">
        <span className="font-medium">{tb.depot}</span>
        <div
          className={`h-64 overflow-hidden rounded-lg border ${error === "depot" || error === "depotOutside" ? "border-danger ring-medium ring-danger/20" : ""}`}
        >
          <DepotPicker locale={locale} center={CITIES[city]} value={depot} onPick={setDepot} />
        </div>
        {error === "depot" || error === "depotOutside" ? (
          <span role="alert" className="text-caption text-danger">
            {tb.errors[error]}
          </span>
        ) : (
          <span className="text-caption text-tertiary" aria-live="polite">
            {depot ? fill(tb.depotPicked, { lat: num(depot.lat), lng: num(depot.lng) }) : tb.depotHint}
          </span>
        )}
      </div>
      <Field label={tb.workshop} hint={tb.workshopHint}>
        <input value={workshop} onChange={(e) => setWorkshop(e.target.value)} className={inputClass} />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? t.saving : tb.submit}
        </Button>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
          {t.cancel}
        </Button>
      </div>
    </form>
  );
}

// Delete, only offered for an empty branch; asks first. The server checks
// again (vehicles, drivers, users, invites, trips, repairs).
export function DeleteBranchButton({ branchId, name, t }: { branchId: string; name: string; t: T }) {
  const [confirming, setConfirming] = useState(false);
  const { pending, run } = useAction();
  if (!confirming)
    return (
      <Button size="sm" variant="ghost" onClick={() => setConfirming(true)} aria-label={`${t.branches.delete} ${name}`}>
        <Trash className="icon-size-md" />
        {t.branches.delete}
      </Button>
    );
  return (
    <span role="alertdialog" className="inline-flex flex-wrap items-center justify-end gap-2 text-caption">
      <span>{fill(t.branches.deleteConfirm, { name })}</span>
      <Button
        size="sm"
        variant="destructive"
        disabled={pending}
        onClick={() => run(() => deleteBranchAction(branchId), { success: "done", failure: () => t.branches.inUse })}
      >
        {t.branches.delete}
      </Button>
      <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>
        {t.cancel}
      </Button>
    </span>
  );
}
