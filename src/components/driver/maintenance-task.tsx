"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, CircleCheck, MapPin, Phone, Wrench, X } from "lucide-react";
import { driverArrivedAction, driverCollectedAction, driverDeclineAction } from "@/server/driver-maintenance";
import type { DriverMaintenanceTask } from "@/db/queries/ops";
import type { DriverDictionary } from "@/i18n/driver-dictionary";
import { Card, CardContent } from "@/components/atoms/card";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { Textarea } from "@/components/atoms/textarea";

type Labels = DriverDictionary["maintenance"] & { yes: string; no: string; send: string };

const mapUrl = (w: NonNullable<DriverMaintenanceTask["workshop"]>) =>
  w.lat != null && w.lng != null
    ? `https://maps.google.com/?q=${w.lat},${w.lng}`
    : w.address
      ? `https://maps.google.com/?q=${encodeURIComponent(w.address)}`
      : null;

// The driver's drop-off or pickup for a work order: where, when, and one button
// to confirm it (docs/ux/maintenance-cycle-build.md → Driver).
export function MaintenanceTask({
  task,
  workshopName,
  day,
  title,
  labels,
}: {
  task: DriverMaintenanceTask;
  workshopName: string | null;
  day: string | null;
  title: string;
  labels: Labels;
}) {
  const router = useRouter();
  const { pending, run } = useAction();
  const [declining, setDeclining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [odometer, setOdometer] = useState(String(task.vehicleOdometerKm));
  const [ok, setOk] = useState<boolean | null>(null);
  const [note, setNote] = useState("");

  const message = (code?: string) => {
    if (code === "odometer_low") return labels.errors.odometer_low.replace("{km}", task.vehicleOdometerKm.toLocaleString("en"));
    if (code === "note_required" || code === "reason_required" || code === "not_allowed") return labels.errors[code];
    return labels.errors.generic;
  };

  const act = (fn: () => Promise<{ ok: true } | { ok: false; code: string }>) => {
    setError(null);
    run(fn, {
      success: "sent",
      failure: (r) => {
        const m = message(r.code);
        setError(m);
        return m;
      },
      onDone: () => router.refresh(),
    });
  };

  const decline = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return setError(labels.errors.reason_required);
    act(() => driverDeclineAction(task.woId, reason.trim()));
  };

  const collect = (e: React.FormEvent) => {
    e.preventDefault();
    const km = Number(odometer);
    if (!odometer || !Number.isFinite(km) || km < task.vehicleOdometerKm) return setError(message("odometer_low"));
    if (ok === null) return setError(labels.errors.generic);
    if (!ok && !note.trim()) return setError(labels.errors.note_required);
    act(() => driverCollectedAction(task.woId, { odometerKm: Math.round(km), ok, note: ok ? null : note.trim() }));
  };

  const w = task.workshop;
  const map = w ? mapUrl(w) : null;

  return (
    <section className="rounded-2xl border-medium border-brand bg-brand-subtle p-4">
      <p className="flex items-center gap-1.5 text-caption font-semibold text-brand uppercase">
        <Wrench className="icon-size-md" />
        {labels.title}
      </p>
      <p className="mt-1 text-title">{task.kind === "dropoff" ? labels.dropoff : labels.pickup}</p>
      <p className="mt-1 text-body text-tertiary">
        <span dir="ltr">WO-{task.number}</span> · {title}
      </p>

      {w ? (
        <>
          <p className="mt-2 flex items-center gap-1.5 font-medium">
            <MapPin className="icon-size-md shrink-0" />
            {workshopName}
          </p>
          {w.address && <p className="mt-1 text-body text-tertiary">{w.address}</p>}
        </>
      ) : (
        <p className="mt-2 text-body text-tertiary">{labels.noWorkshop}</p>
      )}
      {day && (
        <p className="mt-1 flex items-center gap-1.5 text-tertiary">
          <CalendarDays className="icon-size-md shrink-0" />
          {day}
        </p>
      )}

      {(w?.phone || map) && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          {w?.phone && (
            <a href={`tel:${w.phone}`} className="flex h-11 items-center justify-center gap-2 rounded-xl border bg-surface text-body-large font-medium">
              <Phone className="icon-size-lg" />
              {labels.call}
            </a>
          )}
          {map && (
            <a
              href={map}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-11 items-center justify-center gap-2 rounded-xl border bg-surface text-body-large font-medium"
            >
              <MapPin className="icon-size-lg" />
              {labels.map}
            </a>
          )}
        </div>
      )}

      <div className="mt-4">
        {task.kind === "dropoff" && (
          <>
            <button
              disabled={pending}
              onClick={() => act(() => driverArrivedAction(task.woId))}
              className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-brand-solid text-subtitle text-on-brand disabled:opacity-60"
            >
              <CircleCheck className="icon-size-lg" />
              {labels.arrived}
            </button>
            {declining ? (
              <Card size="sm" render={<form onSubmit={decline} />} className="mt-2">
                <CardContent>
                <label htmlFor="wo-reason" className="mb-2 block font-medium">
                  {labels.reason}
                </label>
                <Textarea
                  id="wo-reason"
                  required
                  rows={2}
                  maxLength={500}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  size="lg"
                  maxRows={6}
                />
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button type="submit" disabled={pending} className="min-h-11 rounded-lg bg-brand-solid px-2 font-medium text-on-brand disabled:opacity-60">
                    {labels.send}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDeclining(false);
                      setError(null);
                    }}
                    className="flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-neutral-subtle px-2 font-medium"
                  >
                    <X className="icon-size-md" />
                    {labels.cancel}
                  </button>
                </div>
                </CardContent>
              </Card>
            ) : (
              <button
                onClick={() => setDeclining(true)}
                className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-xl border bg-surface text-body-large font-medium"
              >
                {labels.cantMakeIt}
              </button>
            )}
          </>
        )}

        {task.kind === "pickup" && (
          <form onSubmit={collect} className="flex flex-col gap-3">
            <div>
              <label htmlFor="wo-odometer" className="mb-1 block font-medium">
                {labels.odometer}
              </label>
              <input
                id="wo-odometer"
                type="number"
                inputMode="numeric"
                dir="ltr"
                required
                min={task.vehicleOdometerKm}
                step={1}
                value={odometer}
                onChange={(e) => setOdometer(e.target.value)}
                className="h-12 w-full rounded-xl border bg-surface px-3 text-subtitle font-normal"
              />
            </div>
            <fieldset>
              <legend className="mb-1 font-medium">{labels.vehicleOk}</legend>
              <div className="grid grid-cols-2 gap-2">
                {([true, false] as const).map((v) => (
                  <button
                    key={String(v)}
                    type="button"
                    aria-pressed={ok === v}
                    onClick={() => setOk(v)}
                    className={cn(
                      "min-h-11 rounded-xl border-medium bg-surface font-medium",
                      ok === v && (v ? "border-success bg-success-solid/10" : "border-danger bg-danger-solid/10")
                    )}
                  >
                    {v ? labels.yes : labels.no}
                  </button>
                ))}
              </div>
            </fieldset>
            {ok === false && (
              <div>
                <label htmlFor="wo-note" className="mb-1 block font-medium">
                  {labels.note}
                </label>
                <Textarea
                  id="wo-note"
                  required
                  rows={2}
                  maxLength={500}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  size="lg"
                  maxRows={6}
                />
              </div>
            )}
            <button
              type="submit"
              disabled={pending || ok === null}
              className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-success-solid text-subtitle text-on-success disabled:opacity-60"
            >
              <CircleCheck className="icon-size-lg" />
              {labels.collected}
            </button>
          </form>
        )}

        {error && (
          <p role="alert" className="mt-2 rounded-lg bg-danger-solid/10 p-2 text-body text-danger">
            {error}
          </p>
        )}
      </div>
    </section>
  );
}
