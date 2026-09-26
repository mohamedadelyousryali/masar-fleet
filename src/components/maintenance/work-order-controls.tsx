"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { moveWorkOrderAction, setWorkshopAction } from "@/server/actions";
import type { WorkOrderStatus } from "@/db/schema";
import { workOrderTransitions } from "@/domain/maintenance/work-order";
import { useAction } from "@/lib/use-action";

type Workshop = { id: string; name: string; internal: boolean };
type Labels = {
  chooseWorkshop: string;
  assign: string;
  checkIn: string;
  waitingParts: string;
  partsArrived: string;
  complete: string;
  closeWo: string;
  cancel: string;
  reopen: string;
  cost: string;
  internal: string;
  external: string;
};

// The buttons come straight from the lifecycle (D9): only valid next steps appear.
export function WorkOrderControls({
  id,
  status,
  workshopId,
  workshops,
  labels,
}: {
  id: string;
  status: WorkOrderStatus;
  workshopId: string | null;
  workshops: Workshop[];
  labels: Labels;
}) {
  const { pending, run: act } = useAction();
  const [ws, setWs] = useState(workshopId ?? workshops[0]?.id ?? "");
  const [cost, setCost] = useState("");
  const next = workOrderTransitions[status];
  const go = (to: WorkOrderStatus, c?: number) => act(() => moveWorkOrderAction(id, to, c), { success: "saved" });

  const label: Partial<Record<WorkOrderStatus, string>> = {
    in_progress: status === "waiting_parts" ? labels.partsArrived : status === "completed" ? labels.reopen : labels.checkIn,
    waiting_parts: labels.waitingParts,
    closed: labels.closeWo,
    cancelled: labels.cancel,
  };

  return (
    <div className="flex flex-col gap-3">
      {status === "open" && (
        <div className="flex flex-col gap-2">
          <select value={ws} onChange={(e) => setWs(e.target.value)} className="h-9 rounded-lg border bg-background px-2 text-sm" aria-label={labels.chooseWorkshop}>
            {workshops.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name} · {w.internal ? labels.internal : labels.external}
              </option>
            ))}
          </select>
          <Button disabled={pending || !ws} onClick={() => act(() => setWorkshopAction(id, ws), { success: "saved" })}>
            {labels.assign}
          </Button>
        </div>
      )}

      {status === "in_progress" && (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            go("completed", cost ? Number(cost) : undefined);
          }}
        >
          <input
            type="number"
            min={0}
            inputMode="decimal"
            value={cost}
            onChange={(e) => setCost(e.target.value)}
            placeholder={labels.cost}
            className="h-9 w-32 rounded-lg border bg-background px-3 text-sm"
          />
          <Button type="submit" disabled={pending}>
            {labels.complete}
          </Button>
        </form>
      )}

      <div className="flex flex-wrap gap-2">
        {next
          .filter((to) => to !== "assigned" && to !== "completed")
          .map((to) => (
            <Button key={to} variant={to === "cancelled" ? "ghost" : to === "closed" || to === "in_progress" ? "default" : "outline"} disabled={pending} onClick={() => go(to)}>
              {label[to] ?? to}
            </Button>
          ))}
      </div>
    </div>
  );
}
