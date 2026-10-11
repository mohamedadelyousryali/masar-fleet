"use client";

import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import type { Dictionary } from "@/i18n/dictionary";
import { useAction } from "@/lib/use-action";
import { addWorkshopAction, updateWorkshopAction, type WorkshopInput } from "@/server/workshop-actions";
import { Field, inputClass } from "./field";

type T = Dictionary["settings"];
type ErrorCode = keyof T["workshops"]["errors"];

export type WorkshopRow = {
  id: string;
  nameAr: string;
  nameEn: string;
  branchId: string;
  internal: boolean;
  phone: string | null;
  whatsapp: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  brands: string[] | null;
  dealer: boolean;
};

const blank = (branchId: string): WorkshopInput => ({
  nameAr: "",
  nameEn: "",
  branchId,
  internal: false,
  phone: "",
  whatsapp: "",
  address: "",
  lat: "",
  lng: "",
  brands: "",
  dealer: false,
});

const fromRow = (w: WorkshopRow): WorkshopInput => ({
  nameAr: w.nameAr,
  nameEn: w.nameEn,
  branchId: w.branchId,
  internal: w.internal,
  phone: w.phone ?? "",
  whatsapp: w.whatsapp ?? "",
  address: w.address ?? "",
  lat: w.lat === null ? "" : String(w.lat),
  lng: w.lng === null ? "" : String(w.lng),
  brands: (w.brands ?? []).join(", "),
  dealer: w.dealer,
});

// Settings → Workshops → Add / Edit, in a sheet. A refused save keeps what
// was typed and says why under the field.
export function WorkshopSheet({
  workshop,
  branches,
  t,
}: {
  workshop: WorkshopRow | null;
  branches: { value: string; label: string }[];
  t: T;
}) {
  const tw = t.workshops;
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<WorkshopInput>(() => blank(branches[0]?.value ?? ""));
  const [error, setError] = useState<ErrorCode | null>(null);
  const { pending, run } = useAction();
  const set = <K extends keyof WorkshopInput>(k: K, v: WorkshopInput[K]) => setForm((f) => ({ ...f, [k]: v }));
  const err = (...codes: ErrorCode[]) => (error && codes.includes(error) ? tw.errors[error] : null);

  const start = () => {
    setForm(workshop ? fromRow(workshop) : blank(branches[0]?.value ?? ""));
    setError(null);
    setOpen(true);
  };

  const text = (k: "nameAr" | "nameEn" | "phone" | "whatsapp" | "address" | "lat" | "lng" | "brands", props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <input value={form[k]} onChange={(e) => set(k, e.target.value)} className={inputClass} {...props} />
  );

  return (
    <>
      {workshop ? (
        <Button size="sm" variant="ghost" onClick={start} aria-label={`${tw.edit} ${workshop.nameEn}`} data-testid="workshop-edit">
          <Pencil className="size-4" />
          {tw.edit}
        </Button>
      ) : (
        <Button onClick={start} data-testid="workshop-add">
          <Plus className="size-4" />
          {tw.add}
        </Button>
      )}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="overflow-y-auto">
          <form
            className="flex min-h-full flex-col"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              run(
                async () => {
                  const r = workshop ? await updateWorkshopAction(workshop.id, form) : await addWorkshopAction(form);
                  setError(r.ok ? null : r.code);
                  return r;
                },
                {
                  success: "saved",
                  failure: (r) => tw.errors[r.code as ErrorCode],
                  onDone: () => setOpen(false),
                }
              );
            }}
          >
            <SheetHeader>
              <SheetTitle>{workshop ? tw.editTitle : tw.addTitle}</SheetTitle>
              <SheetDescription>{tw.formDesc}</SheetDescription>
            </SheetHeader>
            <div className="grid gap-4 px-4 pb-4">
              <Field label={tw.nameAr} error={!form.nameAr.trim() ? err("name") : null}>
                {text("nameAr", { dir: "rtl", "aria-invalid": error === "name" && !form.nameAr.trim(), autoFocus: true })}
              </Field>
              <Field label={tw.nameEn} error={!form.nameEn.trim() ? err("name") : null}>
                {text("nameEn", { dir: "ltr", "aria-invalid": error === "name" && !form.nameEn.trim() })}
              </Field>
              <Field label={tw.branch} error={err("branch")}>
                <select value={form.branchId} onChange={(e) => set("branchId", e.target.value)} className={`${inputClass} px-2`}>
                  {branches.map((b) => (
                    <option key={b.value} value={b.value}>
                      {b.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Check label={tw.internalField} hint={tw.internalHint} checked={form.internal} onChange={(v) => set("internal", v)} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={tw.phoneField}>{text("phone", { type: "tel", dir: "ltr", inputMode: "tel" })}</Field>
                <Field label={tw.whatsapp}>{text("whatsapp", { type: "tel", dir: "ltr", inputMode: "tel" })}</Field>
              </div>
              <Field label={tw.address}>{text("address")}</Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={tw.lat} error={err("location", "locationOutside")} hint={tw.latLngHint}>
                  {text("lat", { dir: "ltr", inputMode: "decimal", "aria-invalid": error === "location" || error === "locationOutside" })}
                </Field>
                <Field label={tw.lng}>
                  {text("lng", { dir: "ltr", inputMode: "decimal", "aria-invalid": error === "location" || error === "locationOutside" })}
                </Field>
              </div>
              <Field label={tw.brandsField} hint={tw.brandsHint}>
                {text("brands")}
              </Field>
              <Check label={tw.dealerField} hint={tw.dealerHint} checked={form.dealer} onChange={(v) => set("dealer", v)} />
            </div>
            <SheetFooter className="mt-auto flex-row gap-2">
              <Button type="submit" disabled={pending} data-testid="workshop-save">
                {pending ? t.saving : tw.submit}
              </Button>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                {t.cancel}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </>
  );
}

function Check({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 text-sm">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 size-4 accent-primary" />
      <span className="flex flex-col gap-0.5">
        <span className="font-medium">{label}</span>
        <span className="text-xs text-muted-foreground">{hint}</span>
      </span>
    </label>
  );
}
