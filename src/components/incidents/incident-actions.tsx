"use client";

import { useState } from "react";
import { addIncidentNote, incidentAction } from "@/server/actions";
import type { IncidentStatus } from "@/db/schema";
import { Button } from "@/components/ui/button";
import { useAction } from "@/lib/use-action";

type Labels = {
  acknowledge: string;
  resolve: string;
  close: string;
  dismiss: string;
  reopen: string;
  resolutionPlaceholder: string;
  dismissPlaceholder: string;
  note: string;
  notePlaceholder: string;
};

// Only the buttons the lifecycle allows (D7) are shown; the server checks again.
export function IncidentActions({ id, status, labels }: { id: string; status: IncidentStatus; labels: Labels }) {
  const { pending, run: act } = useAction();
  const [text, setText] = useState("");
  const [mode, setMode] = useState<"resolve" | "dismiss" | null>(null);
  const run = (fn: () => Promise<unknown>) => act(fn, { success: "saved" });

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {(status === "open" || status === "escalated") && (
          <Button disabled={pending} onClick={() => run(() => incidentAction(id, "acknowledged"))}>
            {labels.acknowledge}
          </Button>
        )}
        {(status === "acknowledged" || status === "in_progress") && (
          <Button variant="outline" disabled={pending} onClick={() => setMode(mode === "resolve" ? null : "resolve")}>
            {labels.resolve}
          </Button>
        )}
        {(status === "open" || status === "escalated" || status === "acknowledged") && (
          <Button variant="ghost" disabled={pending} onClick={() => setMode(mode === "dismiss" ? null : "dismiss")}>
            {labels.dismiss}
          </Button>
        )}
        {status === "resolved" && (
          <>
            <Button disabled={pending} onClick={() => run(() => incidentAction(id, "closed"))}>
              {labels.close}
            </Button>
            <Button variant="outline" disabled={pending} onClick={() => run(() => incidentAction(id, "in_progress"))}>
              {labels.reopen}
            </Button>
          </>
        )}
      </div>

      {mode && (
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            // A dismissal must say why: it's how false-alarm rules get tuned later.
            if (mode === "dismiss" && !text.trim()) return;
            run(() => incidentAction(id, mode === "resolve" ? "resolved" : "dismissed", text));
            setMode(null);
            setText("");
          }}
        >
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            required={mode === "dismiss"}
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
