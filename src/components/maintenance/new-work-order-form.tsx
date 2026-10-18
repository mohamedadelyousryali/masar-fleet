"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { TriangleAlert, Check, ChevronDown, Search } from "lucide-react";
import { Button } from "@/components/atoms/button";
import { SelectMenu } from "@/components/molecules/select-menu";
import { PlateNumber, plateText } from "@/components/atoms/plate-number";
import { inputClass } from "@/components/settings/field";
import { OTHER, SYSTEMS, systemByKey } from "@/domain/maintenance/faults";
import type { MaintenanceDictionary } from "@/i18n/maintenance-dictionary";
import { fill } from "@/i18n/fill";
import { createWorkOrderAction } from "@/server/actions";
import { uploadWoFile } from "@/lib/wo-upload";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { NoteComposer } from "./note-composer";
import { workshopOptionLabel, type WorkshopOption } from "./workshop-option";

export type FormVehicle = {
  id: string;
  plateLetters: string;
  plateNumber: string;
  model: string;
  openWo: number | null;
  workshops: WorkshopOption[];
};

// One look for every pick on the form: a chip that reads as chosen.
const chip = (on: boolean) =>
  cn(
 "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-body transition-colors outline-none focus-visible:focus-ring",
    on
      ? "border-brand/40 bg-brand-solid/10 font-medium text-brand"
      : "hover:bg-neutral-subtle",
  );

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-body-strong">{label}</legend>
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
  labels,
}: {
  vehicles: FormVehicle[];
  initial: {
    vehicleId: string;
    system: string | null;
    canContinue: boolean | null;
    note: string;
  };
  lockVehicle: boolean;
  incidentId: string | null;
  issueIds: string[];
  locale: string;
  mt: MaintenanceDictionary["newWo"];
  tw: MaintenanceDictionary["workshops"];
  labels: { create: string; internal: string; external: string };
}) {
  const ar = locale === "ar";
  const [vehicleId, setVehicleId] = useState(initial.vehicleId);
  const [system, setSystem] = useState(initial.system);
  const [symptom, setSymptom] = useState<string | null>(null);
  const [canContinue, setCanContinue] = useState(initial.canContinue);
  const [workshopId, setWorkshopId] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [note, setNote] = useState(initial.note);
  const { pending, run } = useAction();
  const router = useRouter();

  const vehicle = vehicles.find((v) => v.id === vehicleId) ?? null;
  const sys = systemByKey(system);
  const needsNote = system === OTHER || symptom === OTHER;
  const ready =
    !!vehicle &&
    !!sys &&
    (!sys.symptoms.length || !!symptom) &&
    canContinue !== null &&
    (!needsNote || !!note.trim());

  const pickVehicle = (id: string) => {
    setVehicleId(id);
    // Workshops belong to the vehicle.
    setWorkshopId("");
  };

  return (
    <form
      className="flex max-w-2xl flex-col gap-8 pb-10"
      onSubmit={(e) => {
        e.preventDefault();
        if (!ready) return;
        run(async () => {
          const r = await createWorkOrderAction({
            vehicleId,
            kind: "fault",
            serviceKeys: [],
            system,
            symptom,
            canContinue,
            note,
            workshopId: workshopId || null,
            incidentId,
            issueIds,
            locale,
          });
          // One request per file (src/lib/wo-upload.ts); a file that fails
          // can be added again from the order.
          for (const f of files) await uploadWoFile(r.id, f);
          router.push(`/${locale}/maintenance?wo=${encodeURIComponent(r.id)}`);
          return r;
        });
      }}
    >
      <Field label={mt.vehicle}>
        <VehiclePicker
          vehicles={vehicles}
          value={vehicleId}
          onChange={pickVehicle}
          locked={lockVehicle}
          locale={locale}
          mt={mt}
        />
        {vehicle?.openWo && (
          <p
            className="flex items-start gap-2 rounded-lg bg-warning-solid/10 px-3 py-2 text-body"
            data-testid="already-open"
          >
            <TriangleAlert className="mt-0.5 icon-size-md shrink-0 icon-warning" />
            <span>
              <span className="font-medium">
                {fill(mt.alreadyOpen, { n: String(vehicle.openWo) })}
              </span>{" "}
              <span className="text-tertiary">{mt.secondOk}</span>
            </span>
          </p>
        )}
      </Field>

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
            {[
              ...sys.symptoms,
              { key: OTHER, label: { ar: mt.other, en: mt.other } },
            ].map((x) => (
              <button
                key={x.key}
                type="button"
                aria-pressed={symptom === x.key}
                onClick={() => setSymptom(x.key)}
                className={chip(symptom === x.key)}
              >
                {x.label[ar ? "ar" : "en"]}
              </button>
            ))}
          </div>
        </Field>
      )}
      <Field label={mt.canContinue}>
        <div className="flex gap-2" data-testid="can-continue">
          <button
            type="button"
            aria-pressed={canContinue === true}
            onClick={() => setCanContinue(true)}
            className={chip(canContinue === true)}
          >
            {mt.yes}
          </button>
          <button
            type="button"
            aria-pressed={canContinue === false}
            onClick={() => setCanContinue(false)}
            className={cn(
              chip(canContinue === false),
              canContinue === false &&
                "border-danger/40 bg-danger-solid/10 text-danger",
            )}
          >
            {mt.no}
          </button>
        </div>
      </Field>

      <Field label={mt.workshopOptional}>
        <SelectMenu
          value={workshopId}
          onChange={setWorkshopId}
          options={[
            { value: "", label: mt.noWorkshop },
            ...(vehicle?.workshops ?? []).map((w) => ({
              value: w.id,
              label: workshopOptionLabel(w, labels, tw),
            })),
          ]}
          ariaLabel={mt.workshopOptional}
          disabled={!vehicle}
          className="h-(--control-height) w-full max-w-sm justify-between ps-3 text-body"
          testId="new-wo-workshop"
        />
      </Field>

      <Field label={needsNote ? mt.noteRequired : mt.note}>
        <NoteComposer
          id="new-wo-note"
          note={note}
          onNote={setNote}
          files={files}
          onFiles={setFiles}
          required={needsNote}
          labels={{
            placeholder: mt.notePlaceholder,
            attach: mt.addFiles,
            remove: mt.clear,
            limit: mt.filesHint,
            drop: mt.dropFiles,
          }}
        />
      </Field>

      <Button
        type="submit"
        disabled={pending || !ready}
        className="self-start"
        data-testid="new-wo-create"
      >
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
    const away = (e: PointerEvent) =>
      !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);
  const needle = q.trim().toLowerCase().replace(/\s+/g, "");
  const shown = vehicles.filter((v) =>
    [
      v.plateNumber,
      v.plateLetters,
      plateText(v.plateLetters, v.plateNumber, "en"),
      plateText(v.plateLetters, v.plateNumber, "ar"),
      v.model,
    ].some((x) => x.toLowerCase().replace(/\s+/g, "").includes(needle)),
  );
  return (
    <div
      ref={box}
      className="relative max-w-sm"
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
    >
      <button
        type="button"
        disabled={locked}
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className={cn(
          inputClass,
          "flex h-11 w-full items-center gap-3 text-start disabled:opacity-100",
        )}
        data-testid="pick-vehicle"
      >
        {current ? (
          <>
            <PlateNumber
              letters={current.plateLetters}
              number={current.plateNumber}
              row={locale}
            />
            <span className="min-w-0 flex-1 truncate text-body">
              {current.model}
            </span>
          </>
        ) : (
          <span className="flex-1 text-body text-tertiary">
            {mt.choose}
          </span>
        )}
        {!locked && (
          <ChevronDown
            className={cn(
              "icon-size-md shrink-0 icon-tertiary transition-transform",
              open && "rotate-180",
            )}
          />
        )}
      </button>
      {open && (
        <div className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-xl border bg-raised shadow-raised">
          <div className="flex items-center gap-2 border-b px-3">
            <Search className="icon-size-md shrink-0 icon-tertiary" />
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={mt.searchPlate}
              className="h-10 w-full bg-transparent text-body outline-none"
              data-testid="vehicle-search"
            />
          </div>
          <ul role="listbox" className="max-h-72 overflow-y-auto p-1">
            {shown.length === 0 && (
              <li className="px-3 py-6 text-center text-body text-tertiary">
                {mt.noVehicles}
              </li>
            )}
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
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-start text-body hover:bg-surface-hover focus-visible:bg-surface-hover focus-visible:outline-none",
                    v.id === value && "bg-brand-solid/5",
                  )}
                >
                  <PlateNumber
                    letters={v.plateLetters}
                    number={v.plateNumber}
                    row={locale}
                  />
                  <span className="min-w-0 flex-1 truncate">{v.model}</span>
                  {v.id === value && (
                    <Check className="icon-size-md shrink-0 icon-brand" />
                  )}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
