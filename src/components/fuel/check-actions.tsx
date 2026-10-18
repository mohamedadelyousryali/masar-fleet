"use client";

import { useState } from "react";
import { Button } from "@/components/atoms/button";
import { askDriverFuelAction, confirmFuelWorkOrderAction, fuelAnswerAction } from "@/server/actions";
import { useAction } from "@/lib/use-action";

// "Ask the driver": sends the fuel question in the app.
export function AskDriverButton({ incidentId, label, variant = "default" }: { incidentId: string; label: string; variant?: "default" | "outline" }) {
  const { pending, run } = useAction();
  return (
    <Button variant={variant} size="sm" disabled={pending} onClick={() => run(() => askDriverFuelAction(incidentId), { success: "sent" })}>
      {label}
    </Button>
  );
}

// The driver answers by phone or in person for now; the Ops Manager writes it here.
export function DriverAnswerForm({
  incidentId,
  answer,
  labels,
}: {
  incidentId: string;
  answer: string | null;
  labels: { placeholder: string; save: string; edit: string; cancel: string };
}) {
  const [editing, setEditing] = useState(!answer);
  const [text, setText] = useState(answer ?? "");
  const { pending, run } = useAction();
  if (!editing) {
    return (
      <div className="flex flex-col gap-2">
        <p className="rounded-lg bg-neutral-subtle px-3 py-2 text-body whitespace-pre-wrap">{answer}</p>
        <Button variant="ghost" size="sm" className="self-start" onClick={() => setEditing(true)}>
          {labels.edit}
        </Button>
      </div>
    );
  }
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => fuelAnswerAction(incidentId, text), { success: "saved", onDone: () => setEditing(false) });
      }}
    >
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={2}
        placeholder={labels.placeholder}
        className="rounded-lg border bg-surface px-3 py-2 text-body"
      />
      <div className="flex gap-2">
        <Button type="submit" size="sm" variant="outline" disabled={pending || !text.trim()}>
          {labels.save}
        </Button>
        {answer && (
          <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(false)}>
            {labels.cancel}
          </Button>
        )}
      </div>
    </form>
  );
}

// Mechanical: one click turns the prepared work order into a real one.
// The check then links to it.
export function ConfirmWorkOrderButton({ incidentId, label }: { incidentId: string; label: string }) {
  const { pending, run } = useAction();
  return (
    <Button disabled={pending} onClick={() => run(() => confirmFuelWorkOrderAction(incidentId), { success: "done" })}>
      {label}
    </Button>
  );
}
