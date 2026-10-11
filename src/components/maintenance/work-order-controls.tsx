"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { inputClass } from "@/components/settings/field";
import { moveWorkOrderAction, setWorkshopAction } from "@/server/actions";
import type { WoResolution, WorkOrderStatus } from "@/db/schema";
import { Money } from "./wo-extras";
import { workOrderTransitions } from "@/domain/maintenance/work-order";
import type { MaintenanceDictionary } from "@/i18n/maintenance-dictionary";
import { useAction } from "@/lib/use-action";

type Workshop = { id: string; name: string; internal: boolean };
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

// The buttons come straight from the lifecycle (docs/ux/maintenance.md,
// Flow 2): only valid next steps appear. Close asks for the cost and cancel
// for a reason, each in a sheet so the step can't be taken by a stray click.
export function WorkOrderControls({
  id,
  status,
  workshopId,
  costSar,
  quote,
  workshops,
  labels,
  mt,
}: {
  id: string;
  status: WorkOrderStatus;
  workshopId: string | null;
  costSar: number | null;
  quote: { parts: number | null; labor: number | null };
  workshops: Workshop[];
  labels: Labels;
  mt: Pick<MaintenanceDictionary, "wo" | "errors" | "phase2">;
}) {
  const { pending, run: act } = useAction();
  const [ws, setWs] = useState(workshopId ?? workshops[0]?.id ?? "");
  const [cost, setCost] = useState("");
  const [sheet, setSheet] = useState<"close" | "cancel" | null>(null);
  // Closing: how it ended and the final cost as parts + labor.
  const [resolution, setResolution] = useState<WoResolution>("fixed");
  const [parts, setParts] = useState("");
  const [labor, setLabor] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const next = workOrderTransitions[status];
  const failure = (r: { code?: string }) => mt.errors[r.code as keyof typeof mt.errors];

  const go = (to: WorkOrderStatus, extra: Parameters<typeof moveWorkOrderAction>[2] = {}, onDone?: () => void) =>
    act(() => moveWorkOrderAction(id, to, extra), { success: "saved", failure, onDone });

  const openSheet = (which: "close" | "cancel") => {
    // Start from the quote; an older order with only a total puts it under parts.
    const hasQuote = quote.parts !== null || quote.labor !== null;
    setParts(hasQuote ? String(quote.parts ?? 0) : costSar !== null ? String(costSar) : "");
    setLabor(hasQuote ? String(quote.labor ?? 0) : costSar !== null ? "0" : "");
    setResolution("fixed");
    setReason("");
    setError(null);
    setSheet(which);
  };

  const submitSheet = () => {
    if (sheet === "close") {
      const p = parts.trim() === "" ? 0 : Number(parts);
      const l = labor.trim() === "" ? 0 : Number(labor);
      if ((parts.trim() === "" && labor.trim() === "") || !Number.isFinite(p) || !Number.isFinite(l) || p < 0 || l < 0) return setError(mt.errors.cost_required);
      go("closed", { partsSar: p, laborSar: l, resolution }, () => setSheet(null));
    } else if (sheet === "cancel") {
      if (!reason.trim()) return setError(mt.errors.reason_required);
      go("cancelled", { reason: reason.trim() }, () => setSheet(null));
    }
  };

  const label: Partial<Record<WorkOrderStatus, string>> = {
    in_progress: status === "waiting_parts" ? labels.partsArrived : status === "completed" ? labels.reopen : labels.checkIn,
    waiting_parts: labels.waitingParts,
  };

  return (
    <div className="flex flex-col gap-3">
      {status === "open" && (
        <div className="flex flex-col gap-2">
          <select value={ws} onChange={(e) => setWs(e.target.value)} className="h-9 rounded-lg border bg-background px-2 text-sm" aria-label={labels.chooseWorkshop} data-testid="wo-workshop">
            {workshops.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name} · {w.internal ? labels.internal : labels.external}
              </option>
            ))}
          </select>
          <Button disabled={pending || !ws} onClick={() => act(() => setWorkshopAction(id, ws), { success: "saved", failure })} data-testid="wo-send">
            {mt.wo.send}
          </Button>
        </div>
      )}

      {status === "in_progress" && (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            go("completed", cost ? { costSar: Number(cost) } : {});
          }}
        >
          <input
            type="number"
            min={0}
            inputMode="decimal"
            value={cost}
            onChange={(e) => setCost(e.target.value)}
            placeholder={mt.wo.costKnown}
            aria-label={mt.wo.costKnown}
            className="h-9 min-w-0 flex-1 rounded-lg border bg-background px-3 text-sm"
          />
          <Button type="submit" disabled={pending} data-testid="wo-complete">
            {labels.complete}
          </Button>
        </form>
      )}

      <div className="flex flex-wrap gap-2">
        {next.includes("closed") && (
          <Button disabled={pending} onClick={() => openSheet("close")} data-testid="wo-close">
            {mt.wo.closeTitle}
          </Button>
        )}
        {next
          .filter((to) => to === "in_progress" || to === "waiting_parts")
          .map((to) => (
            <Button key={to} variant={to === "in_progress" && status !== "completed" ? "default" : "outline"} disabled={pending} onClick={() => go(to)} data-testid={`wo-to-${to}`}>
              {label[to]}
            </Button>
          ))}
        {next.includes("cancelled") && (
          <Button variant="ghost" disabled={pending} onClick={() => openSheet("cancel")} data-testid="wo-cancel">
            {labels.cancel}
          </Button>
        )}
      </div>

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
              <SheetTitle>{sheet === "close" ? mt.wo.closeTitle : mt.wo.cancelTitle}</SheetTitle>
              <SheetDescription>{sheet === "close" ? mt.wo.closeHint : mt.wo.cancelHint}</SheetDescription>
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
                {sheet === "close" ? mt.wo.confirmClose : mt.wo.confirmCancel}
              </Button>
              <Button type="button" variant="outline" onClick={() => setSheet(null)}>
                {mt.wo.back}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
