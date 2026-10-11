"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, CalendarClock, Check, ChevronDown, Paperclip, Search, Wrench, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PlateNumber, plateText } from "@/components/fleet/plate-number";
import { StatusBadge } from "@/components/fleet/status-badge";
import { dueTone } from "@/components/maintenance/service-due-list";
import { inputClass } from "@/components/settings/field";
import { OTHER, SYSTEMS, systemByKey } from "@/domain/maintenance/faults";
import type { DueState, ServiceKey } from "@/domain/maintenance/preventive";
import type { MaintenanceDictionary } from "@/i18n/maintenance-dictionary";
import { fill } from "@/i18n/fill";
import { createWorkOrderAction } from "@/server/actions";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { workshopOptionLabel, type WorkshopOption } from "./workshop-option";

export type FormVehicle = {
  id: string;
  plateLetters: string;
  plateNumber: string;
  model: string;
  openWo: number | null;
  workshops: WorkshopOption[];
  services: { key: ServiceKey; state: DueState; due: string; booked: number | null }[];
};

type Kind = "fault" | "preventive";

// One look for every pick on the form: a chip that reads as chosen.
const MAX_FILES = 5;
const MAX_FILE_MB = 10;

const chip = (on: boolean) =>
  cn(
    "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/35",
    on ? "border-primary/40 bg-primary/10 font-medium text-primary" : "hover:bg-muted"
  );

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      {children}
    </fieldset>
  );
}

export function NewWorkOrderForm({
  vehicles,
  initial,
  lockVehicle,
  incidentId,
  issueIds,
  locale,
  mt,
  tw,
  serviceNames,
  labels,
}: {
  vehicles: FormVehicle[];
  initial: { vehicleId: string; system: string | null; canContinue: boolean | null; note: string };
  lockVehicle: boolean;
  incidentId: string | null;
  issueIds: string[];
  locale: string;
  mt: MaintenanceDictionary["newWo"];
  tw: MaintenanceDictionary["workshops"];
  serviceNames: Record<ServiceKey, string>;
  labels: { create: string; internal: string; external: string };
}) {
  const ar = locale === "ar";
  const [vehicleId, setVehicleId] = useState(initial.vehicleId);
  const [kind, setKind] = useState<Kind>("fault");
  const [system, setSystem] = useState(initial.system);
  const [symptom, setSymptom] = useState<string | null>(null);
  const [canContinue, setCanContinue] = useState(initial.canContinue);
  const [services, setServices] = useState<ServiceKey[]>([]);
  const [workshopId, setWorkshopId] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [note, setNote] = useState(initial.note);
  const fileRef = useRef<HTMLInputElement>(null);
  const { pending, run } = useAction();

  const vehicle = vehicles.find((v) => v.id === vehicleId) ?? null;
  const sys = systemByKey(system);
  const needsNote = kind === "fault" && (system === OTHER || symptom === OTHER);
  const ready =
    !!vehicle &&
    (kind === "preventive"
      ? services.length > 0
      : !!sys && (!sys.symptoms.length || !!symptom) && canContinue !== null && (!needsNote || !!note.trim()));

  const pickVehicle = (id: string) => {
    setVehicleId(id);
    // Workshops and booked services belong to the vehicle.
    setWorkshopId("");
    setServices([]);
  };

  return (
    <form
      className="flex max-w-2xl flex-col gap-7 pb-10"
      onSubmit={(e) => {
        e.preventDefault();
        if (!ready) return;
        run(() =>
          createWorkOrderAction({
            vehicleId,
            kind,
            serviceKeys: services,
            system,
            symptom,
            canContinue,
            note,
            attachments: files.length,
            workshopId: workshopId || null,
            incidentId,
            issueIds,
            locale,
          })
        );
      }}
    >
      <Field label={mt.vehicle}>
        <VehiclePicker vehicles={vehicles} value={vehicleId} onChange={pickVehicle} locked={lockVehicle} locale={locale} mt={mt} />
        {vehicle?.openWo && (
          <p className="flex items-start gap-2 rounded-lg bg-warning/10 px-3 py-2 text-sm" data-testid="already-open">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" />
            <span>
              <span className="font-medium">{fill(mt.alreadyOpen, { n: String(vehicle.openWo) })}</span>{" "}
              <span className="text-muted-foreground">{mt.secondOk}</span>
            </span>
          </p>
        )}
      </Field>

      <Field label={mt.type}>
        <div role="radiogroup" className="grid grid-cols-2 gap-3">
          {(
            [
              { k: "fault", icon: Wrench, title: mt.fault, hint: mt.faultHint },
              { k: "preventive", icon: CalendarClock, title: mt.preventive, hint: mt.preventiveHint },
            ] as const
          ).map((o) => (
            <label
              key={o.k}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-xl border bg-card p-3 transition-[border-color,background-color] hover:border-border-strong has-focus-visible:ring-3 has-focus-visible:ring-ring/35",
                kind === o.k && "border-primary bg-primary/5 ring-1 ring-primary hover:border-primary"
              )}
              data-testid={`kind-${o.k}`}
            >
              <input type="radio" name="kind" value={o.k} checked={kind === o.k} onChange={() => setKind(o.k)} className="sr-only" />
              <o.icon className={cn("mt-0.5 size-5 shrink-0", kind === o.k ? "text-primary" : "text-muted-foreground")} />
              <span className="min-w-0">
                <span className="block text-sm font-medium">{o.title}</span>
                <span className="block text-xs text-muted-foreground">{o.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </Field>

      {kind === "fault" ? (
        <>
          <Field label={mt.system}>
            <div className="flex flex-wrap gap-2" data-testid="systems">
              {SYSTEMS.map((x) => (
                <button
                  key={x.key}
                  type="button"
                  aria-pressed={system === x.key}
                  onClick={() => {
                    setSystem(x.key);
                    setSymptom(null);
                  }}
                  className={chip(system === x.key)}
                >
                  {x.label[ar ? "ar" : "en"]}
                </button>
              ))}
            </div>
          </Field>
          {sys && sys.symptoms.length > 0 && (
            <Field label={mt.symptom}>
              <div className="flex flex-wrap gap-2" data-testid="symptoms">
                {[...sys.symptoms, { key: OTHER, label: { ar: mt.other, en: mt.other } }].map((x) => (
                  <button key={x.key} type="button" aria-pressed={symptom === x.key} onClick={() => setSymptom(x.key)} className={chip(symptom === x.key)}>
                    {x.label[ar ? "ar" : "en"]}
                  </button>
                ))}
              </div>
            </Field>
          )}
          <Field label={mt.canContinue}>
            <div className="flex gap-2" data-testid="can-continue">
              <button type="button" aria-pressed={canContinue === true} onClick={() => setCanContinue(true)} className={chip(canContinue === true)}>
                {mt.yes}
              </button>
              <button
                type="button"
                aria-pressed={canContinue === false}
                onClick={() => setCanContinue(false)}
                className={cn(chip(canContinue === false), canContinue === false && "border-destructive/40 bg-destructive/10 text-destructive")}
              >
                {mt.no}
              </button>
            </div>
          </Field>
        </>
      ) : (
        <Field label={mt.services}>
          {!vehicle ? (
            <p className="text-sm text-muted-foreground">{mt.choose}</p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2" data-testid="services">
              {vehicle.services.map((x) => {
                const on = services.includes(x.key);
                return (
                  <label
                    key={x.key}
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-lg border bg-card px-3 py-2.5 text-sm transition-colors hover:border-border-strong has-focus-visible:ring-3 has-focus-visible:ring-ring/35",
                      on && "border-primary bg-primary/5 hover:border-primary",
                      x.booked && "cursor-not-allowed opacity-60 hover:border-border"
                    )}
                  >
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={on}
                      disabled={!!x.booked}
                      onChange={() => setServices(on ? services.filter((k) => k !== x.key) : [...services, x.key])}
                    />
                    <span className={cn("flex size-4 shrink-0 items-center justify-center rounded border", on && "border-primary bg-primary text-primary-foreground")}>
                      {on && <Check className="size-3" />}
                    </span>
                    <span className="min-w-0 flex-1 font-medium">{serviceNames[x.key]}</span>
                    {x.booked ? (
                      <span className="text-xs text-muted-foreground" dir="auto">
                        {fill(mt.booked, { n: String(x.booked) })}
                      </span>
                    ) : (
                      <StatusBadge tone={dueTone[x.state]}>{x.due}</StatusBadge>
                    )}
                  </label>
                );
              })}
            </div>
          )}
        </Field>
      )}

      <Field label={mt.workshopOptional}>
        <select value={workshopId} onChange={(e) => setWorkshopId(e.target.value)} disabled={!vehicle} className={cn(inputClass, "max-w-sm")} data-testid="new-wo-workshop">
          <option value="">{mt.noWorkshop}</option>
          {vehicle?.workshops.map((w) => (
            <option key={w.id} value={w.id}>
              {workshopOptionLabel(w, labels, tw)}
            </option>
          ))}
        </select>
      </Field>

      <Field label={mt.attachments}>
        <input
          ref={fileRef}
          type="file"
          multiple
          accept="image/*,application/pdf,audio/*"
          className="hidden"
          onChange={(e) => {
            // Kept small until real storage lands (docs/ux/maintenance.md).
            const picked = Array.from(e.target.files ?? []).filter((f) => f.size <= MAX_FILE_MB * 1024 * 1024);
            setFiles([...files, ...picked].slice(0, MAX_FILES));
            e.target.value = "";
          }}
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" disabled={files.length >= MAX_FILES} onClick={() => fileRef.current?.click()}>
            <Paperclip className="size-4" />
            {mt.addFiles}
          </Button>
          {files.map((f, i) => (
            <span key={i} className="inline-flex h-8 max-w-56 items-center gap-1 rounded-full border bg-muted/50 ps-3 pe-1 text-xs">
              <span className="truncate" dir="auto">
                {f.name}
              </span>
              <button type="button" aria-label={mt.clear} onClick={() => setFiles(files.filter((_, j) => j !== i))} className="rounded-full p-1 hover:bg-muted">
                <X className="size-3" />
              </button>
            </span>
          ))}
        </div>
        <p className="mt-1 text-xs text-muted-foreground">{mt.filesHint}</p>
      </Field>

      <Field label={needsNote ? mt.noteRequired : mt.note}>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          required={needsNote}
          placeholder={mt.notePlaceholder}
          className={cn(inputClass, "h-auto py-2")}
          data-testid="new-wo-note"
        />
      </Field>

      <Button type="submit" disabled={pending || !ready} className="self-start" data-testid="new-wo-create">
        {labels.create}
      </Button>
    </form>
  );
}

// A select you can type into: the plate (drawn) and the model, searchable.
function VehiclePicker({
  vehicles,
  value,
  onChange,
  locked,
  locale,
  mt,
}: {
  vehicles: FormVehicle[];
  value: string;
  onChange: (id: string) => void;
  locked: boolean;
  locale: string;
  mt: MaintenanceDictionary["newWo"];
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const current = vehicles.find((v) => v.id === value);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);
  const needle = q.trim().toLowerCase().replace(/\s+/g, "");
  const shown = vehicles.filter((v) =>
    [v.plateNumber, v.plateLetters, plateText(v.plateLetters, v.plateNumber, "en"), plateText(v.plateLetters, v.plateNumber, "ar"), v.model].some((x) =>
      x.toLowerCase().replace(/\s+/g, "").includes(needle)
    )
  );
  return (
    <div ref={box} className="relative max-w-sm" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      <button
        type="button"
        disabled={locked}
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className={cn(inputClass, "flex h-11 w-full items-center gap-3 text-start disabled:opacity-100")}
        data-testid="pick-vehicle"
      >
        {current ? (
          <>
            <PlateNumber letters={current.plateLetters} number={current.plateNumber} row={locale} />
            <span className="min-w-0 flex-1 truncate text-sm">{current.model}</span>
          </>
        ) : (
          <span className="flex-1 text-sm text-muted-foreground">{mt.choose}</span>
        )}
        {!locked && <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />}
      </button>
      {open && (
        <div className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-xl border bg-popover shadow-lg">
          <div className="flex items-center gap-2 border-b px-3">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={mt.searchPlate} className="h-10 w-full bg-transparent text-sm outline-none" data-testid="vehicle-search" />
          </div>
          <ul role="listbox" className="max-h-72 overflow-y-auto p-1">
            {shown.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted-foreground">{mt.noVehicles}</li>}
            {shown.map((v) => (
              <li key={v.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={v.id === value}
                  onClick={() => {
                    onChange(v.id);
                    setOpen(false);
                    setQ("");
                  }}
                  className={cn("flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-start text-sm hover:bg-accent focus-visible:bg-accent focus-visible:outline-none", v.id === value && "bg-primary/5")}
                >
                  <PlateNumber letters={v.plateLetters} number={v.plateNumber} row={locale} />
                  <span className="min-w-0 flex-1 truncate">{v.model}</span>
                  {v.id === value && <Check className="size-4 shrink-0 text-primary" />}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
