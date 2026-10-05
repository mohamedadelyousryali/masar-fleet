"use client";

import { useState } from "react";
import { addIncidentNote, incidentAction } from "@/server/actions";
import type { CloseReason, IncidentStatus } from "@/db/schema";
import { CLOSE_REASONS } from "@/domain/incident/lifecycle";
import { Button } from "@/components/ui/button";
import { useAction } from "@/lib/use-action";

type Labels = {
  acknowledge: string;
  resolve: string;
  dismiss: string;
  resolutionPlaceholder: string;
  dismissPlaceholder: string;
  reasonLabel: string;
  closeReasons: Record<CloseReason, string>;
  note: string;
  notePlaceholder: string;
  // SOS / accident only: the Najm report number, saved in the closing note.
  najm?: string;
  najmPlaceholder?: string;
};

// Only the buttons the lifecycle allows are shown; the server checks again.
// Open → take it; open or assigned → close as a quick fix (note required) or
// as nothing needed (reason required). Hand-off happens from the linked work.
export function IncidentActions({ id, status, labels }: { id: string; status: IncidentStatus; labels: Labels }) {
  const { pending, run: act } = useAction();
  const [text, setText] = useState("");
  const [najm, setNajm] = useState("");
  const [reason, setReason] = useState<CloseReason>(CLOSE_REASONS[0]);
  const [mode, setMode] = useState<"resolve" | "dismiss" | null>(null);
  const run = (fn: () => Promise<unknown>) => act(fn, { success: "saved" });
  if (status === "closed") return <NoteForm id={id} labels={labels} />;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {status === "open" && (
          <Button disabled={pending} onClick={() => run(() => incidentAction(id, { op: "take" }))}>
            {labels.acknowledge}
          </Button>
        )}
        <Button variant="outline" disabled={pending} onClick={() => setMode(mode === "resolve" ? null : "resolve")}>
          {labels.resolve}
        </Button>
        <Button variant="ghost" disabled={pending} onClick={() => setMode(mode === "dismiss" ? null : "dismiss")}>
          {labels.dismiss}
        </Button>
      </div>

      {mode && (
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            // A quick fix must say what was done.
            if (mode === "resolve" && !text.trim()) return;
            const note = labels.najm && najm.trim() ? `${labels.najm}: ${najm.trim()}\n${text}` : text;
            run(() =>
              incidentAction(id, mode === "resolve" ? { op: "quick_fix", note } : { op: "no_action", reason, note })
            );
            setMode(null);
            setText("");
            setNajm("");
          }}
        >
          {mode === "dismiss" && (
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-muted-foreground">{labels.reasonLabel}</span>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value as CloseReason)}
                className="h-8 rounded-lg border bg-background px-2"
              >
                {CLOSE_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {labels.closeReasons[r]}
                  </option>
                ))}
              </select>
            </label>
          )}
          {labels.najm && mode === "resolve" && (
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-muted-foreground">{labels.najm}</span>
              <input
                value={najm}
                onChange={(e) => setNajm(e.target.value)}
                placeholder={labels.najmPlaceholder}
                dir="ltr"
                className="h-8 rounded-lg border bg-background px-3 text-sm"
              />
            </label>
          )}
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            required={mode === "resolve"}
            rows={2}
            placeholder={mode === "resolve" ? labels.resolutionPlaceholder : labels.dismissPlaceholder}
            className="rounded-lg border bg-background px-3 py-2 text-sm"
          />
          <Button type="submit" size="sm" disabled={pending} className="self-start">
            {mode === "resolve" ? labels.resolve : labels.dismiss}
          </Button>
        </form>
      )}

      <NoteForm id={id} labels={labels} />
    </div>
  );
}

function NoteForm({ id, labels }: { id: string; labels: Labels }) {
  const [note, setNote] = useState("");
  const { pending, run: act } = useAction();
  return (
    <form
      className="flex gap-2 border-t pt-3"
      onSubmit={(e) => {
        e.preventDefault();
        act(() => addIncidentNote(id, note), { success: "saved", onDone: () => setNote("") });
      }}
    >
      <input
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder={labels.notePlaceholder}
        className="h-8 min-w-0 flex-1 rounded-lg border bg-background px-3 text-sm"
      />
      <Button type="submit" size="sm" variant="outline" disabled={pending || !note.trim()}>
        {labels.note}
      </Button>
    </form>
  );
}
