"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { SelectMenu } from "@/components/ui/select-menu";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { inputClass } from "@/components/settings/field";
import { moveWorkOrderAction, setWorkshopAction } from "@/server/actions";
import { officeRecordArrivalAction, officeRecordPickupAction } from "@/server/driver-maintenance";
import { fill } from "@/i18n/fill";
import type { QuoteApproval, WoResolution, WorkOrderStatus } from "@/db/schema";
import { Money } from "./wo-extras";
import type { MaintenanceDictionary } from "@/i18n/maintenance-dictionary";
import { useAction } from "@/lib/use-action";
import { workshopOptionLabel, type WorkshopOption } from "./workshop-option";

type Workshop = WorkshopOption;
type Labels = {
  chooseWorkshop: string;
  checkIn: string;
  waitingParts: string;
  partsArrived: string;
  complete: string;
  cancel: string;
  reopen: string;
  cost: string;
  internal: string;
  external: string;
};

// One clear next step per status (the stepper above says what it is), plus
// the side moves: another workshop before repair starts, waiting parts,
// reopen, cancel. Repair done asks for the final bill, pickup for the odometer
// and the vehicle's condition, cancel for a reason, each in a sheet so the step
// can't be taken by a stray click. The driver usually confirms the drop-off and
// pickup in the app; the office records them here when they don't.
export function WorkOrderControls({
  id,
  status,
  workshopId,
  costSar,
  quote,
  approval,
  vehicleOdometerKm,
  workshops,
  labels,
  mt,
}: {
  id: string;
  status: WorkOrderStatus;
  workshopId: string | null;
  costSar: number | null;
  quote: { parts: number | null; labor: number | null };
  approval: QuoteApproval | null;
  vehicleOdometerKm: number;
  workshops: Workshop[];
  labels: Labels;
  mt: Pick<MaintenanceDictionary, "wo" | "errors" | "phase2" | "workshops">;
}) {
  const { pending, run: act } = useAction();
  const { lang } = useParams<{ lang: string }>();
  const [ws, setWs] = useState(workshopId ?? workshops[0]?.id ?? "");
  const [sheet, setSheet] = useState<"close" | "cancel" | "pickup" | null>(null);
  // Repair done: how it ended, the final bill as parts + labor, its number.
  const [resolution, setResolution] = useState<WoResolution>("fixed");
  const [parts, setParts] = useState("");
  const [labor, setLabor] = useState("");
  const [invoiceNo, setInvoiceNo] = useState("");
  const [reason, setReason] = useState("");
  // Pickup: the odometer and whether the vehicle is OK (a note when it isn't).
  const [odometer, setOdometer] = useState("");
  const [vehicleOk, setVehicleOk] = useState(true);
  const [note, setNote] = useState("");
  // The final bill went over the quote: kept in repair and sent for approval.
  const [overrunTotal, setOverrunTotal] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const quoted = quote.parts !== null || quote.labor !== null;
  const waiting = approval === "pending" || approval === "rejected";
  const failure = (r: { code?: string }) => mt.errors[r.code as keyof typeof mt.errors];

  const go = (to: WorkOrderStatus, extra: Parameters<typeof moveWorkOrderAction>[2] = {}, onDone?: () => void) =>
    act(() => moveWorkOrderAction(id, to, extra), { success: "saved", failure, onDone });

  const openSheet = (which: "close" | "cancel" | "pickup") => {
    // Start from the quote; an older order with only a total puts it under parts.
    const hasQuote = quote.parts !== null || quote.labor !== null;
    setParts(hasQuote ? String(quote.parts ?? 0) : costSar !== null ? String(costSar) : "");
    setLabor(hasQuote ? String(quote.labor ?? 0) : costSar !== null ? "0" : "");
    setResolution("fixed");
    setInvoiceNo("");
    setReason("");
    setOdometer(String(vehicleOdometerKm));
    setVehicleOk(true);
    setNote("");
    setError(null);
    setSheet(which);
  };

  const submitSheet = () => {
    if (sheet === "close") {
      const p = parts.trim() === "" ? 0 : Number(parts);
      const l = labor.trim() === "" ? 0 : Number(labor);
      if ((parts.trim() === "" && labor.trim() === "") || !Number.isFinite(p) || !Number.isFinite(l) || p < 0 || l < 0) return setError(mt.errors.cost_required);
      // Over the quote: saved and sent for approval, not an error.
      act(
        async () => {
          // Waiting for parts that came with the finished job: back to repair first.
          if (status === "waiting_parts") {
            const back = await moveWorkOrderAction(id, "repairing");
            if (!back.ok) return back;
          }
          // The final bill goes in when the workshop is done (ready for pickup).
          const r = await moveWorkOrderAction(id, "completed", { partsSar: p, laborSar: l, resolution, invoiceNo: invoiceNo.trim() || undefined });
          if (!r.ok && r.code === "overrun") {
            setSheet(null);
            setOverrunTotal(p + l);
            return { ok: true as const };
          }
          if (r.ok) toast.success(mt.wo.to.completed);
          return r;
        },
        { failure, onDone: () => setSheet(null) }
      );
    } else if (sheet === "pickup") {
      const km = Number(odometer);
      if (odometer.trim() === "" || !Number.isInteger(km) || km < vehicleOdometerKm) return setError(mt.errors.odometer_low);
      if (!vehicleOk && !note.trim()) return setError(mt.errors.note_required);
      act(() => officeRecordPickupAction(id, { odometerKm: km, ok: vehicleOk, note: vehicleOk ? null : note.trim() }), {
        success: "saved",
        failure: (r) => {
          if (r.code === "odometer_low" || r.code === "note_required") setError(mt.errors[r.code]);
          return failure(r);
        },
        onDone: () => setSheet(null),
      });
    } else if (sheet === "cancel") {
      if (!reason.trim()) return setError(mt.errors.reason_required);
      go("cancelled", { reason: reason.trim() }, () => setSheet(null));
    }
  };

  const workshopPicker = (
    <SelectMenu
      value={ws}
      onChange={setWs}
      options={workshops.map((w) => ({ value: w.id, label: workshopOptionLabel(w, labels, mt.workshops) }))}
      ariaLabel={labels.chooseWorkshop}
      className={cn("h-(--control-height) min-w-0 flex-1 justify-between ps-3 text-sm", status === "open" && "h-9")}
      testId="wo-workshop"
    />
  );
  const sendTo = () => act(() => setWorkshopAction(id, ws), { success: "saved", failure });
  // Another workshop: before the car is checked in, or after a refused quote.
  const canMoveShop = status === "assigned" || (status === "in_progress" && approval === "rejected");
  const cancellable = !["completed", "closed", "cancelled"].includes(status);

  return (
    <div className="flex flex-col gap-3">
      {status === "open" && (
        <div className="flex flex-col gap-2">
          {workshopPicker}
          <Button size="lg" disabled={pending || !ws} onClick={sendTo} data-testid="wo-send">
            {mt.wo.send}
          </Button>
        </div>
      )}

      <div className="flex flex-wrap gap-2 empty:hidden">
        {/* The driver taps Arrived in the app; the office records it otherwise. */}
        {status === "assigned" && (
          <Button disabled={pending} onClick={() => act(() => officeRecordArrivalAction(id), { success: "saved", failure })} data-testid="wo-record-arrival">
            {mt.wo.recordArrival}
          </Button>
        )}
        {/* Locked until the quote is in and, when it needs one, approved; the
            stepper above says what's missing. */}
        {status === "in_progress" && (
          <Button disabled={pending || !quoted || waiting} onClick={() => go("repairing")} data-testid="wo-to-repairing">
            {mt.wo.startRepair}
          </Button>
        )}
        {(status === "repairing" || status === "waiting_parts") && (
          <Button variant={status === "repairing" ? "default" : "outline"} disabled={pending || approval === "pending"} onClick={() => openSheet("close")} data-testid="wo-complete">
            {labels.complete}
          </Button>
        )}
        {status === "repairing" && (
          <Button variant="outline" disabled={pending} onClick={() => go("waiting_parts")} data-testid="wo-to-waiting_parts">
            {labels.waitingParts}
          </Button>
        )}
        {status === "waiting_parts" && (
          <Button disabled={pending} onClick={() => go("repairing")} data-testid="wo-to-repairing">
            {labels.partsArrived}
          </Button>
        )}
        {status === "completed" && (
          <>
            <Button disabled={pending || approval === "pending"} onClick={() => openSheet("pickup")} data-testid="wo-record-pickup">
              {mt.wo.recordPickup}
            </Button>
            <Button variant="outline" disabled={pending} onClick={() => go("repairing")} data-testid="wo-reopen">
              {labels.reopen}
            </Button>
          </>
        )}
      </div>

      {cancellable && (
        <Button variant="ghost" size="sm" className="self-center text-muted-foreground hover:text-danger" disabled={pending} onClick={() => openSheet("cancel")} data-testid="wo-cancel">
          {labels.cancel}
        </Button>
      )}

      {canMoveShop && workshops.length > 1 && (
        <div className="flex gap-2 border-t pt-3">
          {workshopPicker}
          <Button variant="outline" disabled={pending || !ws || ws === workshopId} onClick={sendTo} data-testid="wo-change-workshop">
            {mt.wo.changeWorkshop}
          </Button>
        </div>
      )}

      <Sheet open={sheet !== null} onOpenChange={(o) => !o && setSheet(null)}>
        <SheetContent>
          <form
            className="flex h-full flex-col"
            onSubmit={(e) => {
              e.preventDefault();
              submitSheet();
            }}
          >
            <SheetHeader>
              <SheetTitle>{sheet === "close" ? mt.wo.completeTitle : sheet === "pickup" ? mt.wo.recordPickup : mt.wo.cancelTitle}</SheetTitle>
              <SheetDescription>{sheet === "close" ? mt.wo.completeHint : sheet === "pickup" ? mt.wo.pickupHint : mt.wo.cancelHint}</SheetDescription>
            </SheetHeader>
            <div className="space-y-4 px-4">
              {sheet === "close" ? (
                <>
                  <fieldset className="space-y-1.5">
                    <legend className="mb-1.5 text-sm font-medium">{mt.phase2.resolution}</legend>
                    <div className="flex flex-wrap gap-2">
                      {(Object.keys(mt.phase2.resolutions) as WoResolution[]).map((r) => (
                        <label key={r} className="cursor-pointer rounded-full border px-3 py-1.5 text-sm has-checked:border-primary has-checked:bg-primary/10 has-checked:text-primary">
                          <input type="radio" name="resolution" value={r} checked={resolution === r} onChange={() => setResolution(r)} className="sr-only" data-testid={`res-${r}`} />
                          {mt.phase2.resolutions[r]}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <div className="space-y-1.5">
                    <span className="block text-sm font-medium">{mt.phase2.finalCost}</span>
                    <div className="grid grid-cols-2 gap-2">
                      <Money label={mt.phase2.parts} value={parts} onChange={(v) => (setParts(v), setError(null))} testId="close-parts" />
                      <Money label={mt.phase2.labor} value={labor} onChange={(v) => (setLabor(v), setError(null))} testId="close-labor" />
                    </div>
                    <span className="block text-xs text-muted-foreground">
                      {mt.phase2.total}: <span className="tabular-nums">{(Number(parts) || 0) + (Number(labor) || 0)}</span> {mt.phase2.sar}
                    </span>
                    {error && <span className="block text-xs text-destructive">{error}</span>}
                  </div>
                  <label className="block space-y-1.5">
                    <span className="text-sm font-medium">{mt.wo.invoiceNo}</span>
                    <input value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} maxLength={60} dir="auto" className={inputClass} data-testid="close-invoice" />
                  </label>
                </>
              ) : sheet === "pickup" ? (
                <>
                  <label className="block space-y-1.5">
                    <span className="text-sm font-medium">{mt.wo.odometer}</span>
                    <input
                      type="number"
                      min={vehicleOdometerKm}
                      step={1}
                      inputMode="numeric"
                      dir="ltr"
                      value={odometer}
                      onChange={(e) => (setOdometer(e.target.value), setError(null))}
                      className={inputClass + " tabular-nums"}
                      data-testid="pickup-odometer"
                    />
                  </label>
                  <fieldset className="space-y-1.5">
                    <legend className="mb-1.5 text-sm font-medium">{mt.wo.vehicleOk}</legend>
                    <div className="flex gap-2">
                      {([true, false] as const).map((v) => (
                        <label key={String(v)} className="cursor-pointer rounded-full border px-4 py-1.5 text-sm has-checked:border-primary has-checked:bg-primary/10 has-checked:text-primary">
                          <input type="radio" name="vehicle-ok" checked={vehicleOk === v} onChange={() => (setVehicleOk(v), setError(null))} className="sr-only" data-testid={`pickup-ok-${v ? "yes" : "no"}`} />
                          {v ? mt.wo.yes : mt.wo.no}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  {!vehicleOk && (
                    <label className="block space-y-1.5">
                      <span className="text-sm font-medium">{mt.wo.pickupNote}</span>
                      <textarea
                        rows={3}
                        maxLength={500}
                        value={note}
                        onChange={(e) => (setNote(e.target.value), setError(null))}
                        placeholder={mt.wo.pickupNotePlaceholder}
                        className={inputClass + " h-auto py-2"}
                        data-testid="pickup-note"
                      />
                    </label>
                  )}
                  {error && <span className="block text-xs text-destructive">{error}</span>}
                </>
              ) : (
                <label className="block space-y-1.5">
                  <span className="text-sm font-medium">{mt.wo.reasonLabel}</span>
                  <textarea
                    autoFocus
                    rows={3}
                    maxLength={300}
                    value={reason}
                    onChange={(e) => (setReason(e.target.value), setError(null))}
                    placeholder={mt.wo.reasonPlaceholder}
                    className={inputClass + " h-auto py-2"}
                    aria-invalid={!!error}
                    data-testid="cancel-reason"
                  />
                  {error && <span className="block text-xs text-destructive">{error}</span>}
                </label>
              )}
            </div>
            <SheetFooter className="mt-auto">
              <Button type="submit" variant={sheet === "cancel" ? "destructive" : "default"} disabled={pending} data-testid="sheet-submit">
                {sheet === "close" ? mt.wo.confirmComplete : sheet === "pickup" ? mt.wo.recordPickup : mt.wo.confirmCancel}
              </Button>
              <Button type="button" variant="outline" onClick={() => setSheet(null)}>
                {mt.wo.back}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      {/* Over the quote: say plainly that it was saved but waits for approval. */}
      <Sheet open={overrunTotal !== null} onOpenChange={(o) => !o && setOverrunTotal(null)}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>{mt.wo.overrunTitle}</SheetTitle>
            <SheetDescription data-testid="wo-overrun">{fill(mt.wo.overrunSent, { total: (overrunTotal ?? 0).toLocaleString(lang === "ar" ? "ar-SA" : "en-US") })}</SheetDescription>
          </SheetHeader>
          <SheetFooter className="mt-auto">
            <Button onClick={() => setOverrunTotal(null)}>{mt.wo.ok}</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}
