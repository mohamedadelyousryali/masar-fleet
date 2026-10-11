"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRightLeft, Check, MessageSquare, Phone, Sparkles, Wrench, Zap } from "lucide-react";
import { addIncidentNote, incidentAction } from "@/server/actions";
import type { CloseReason } from "@/db/schema";
import { CLOSE_REASONS } from "@/domain/incident/lifecycle";
import type { HandOffTarget } from "@/domain/incident/next-step";
import { Button } from "@/components/ui/button";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";

type Need = "nothing" | "quick_fix" | "hand_off";

export type HandleLabels = {
  suggestedTitle: string;
  confirm: string;
  editFirst: string;
  needTitle: string;
  nothing: string;
  quickFix: string;
  handOff: string;
  quickFixHint: string;
  handOffHint: string;
  noHandOff: string;
  close: string;
  reasonLabel: string;
  closeReasons: Record<CloseReason, string>;
  quickFixPlaceholder: string;
  nothingPlaceholder: string;
  targets: Record<HandOffTarget, string>;
  note: string;
  notePlaceholder: string;
  // SOS / accident only: the Najm report number, saved in the closing note.
  najm?: string;
  najmPlaceholder?: string;
};

// What the server already worked out (domain/incident/next-step.ts,
// authority.ts); the server checks everything again when a button is pressed.
export type HandleProps = {
  id: string;
  active: boolean;
  canClose: boolean;
  // Why this person can't close it (shown instead of the choices).
  closeBlocked: string | null;
  // `confirmable`: this person may close it and act in the target module.
  suggestion:
    | { kind: "hand_off"; target: HandOffTarget; why: string; action: string; editHref: string | null; confirmable: boolean }
    | { kind: "contact_driver"; why: string; action: string; confirmable: boolean }
    | null;
  handOffs: HandOffTarget[];
  driver: { call: string; phone: string; messageHref: string; message: string } | null;
  labels: HandleLabels;
};

const ICON: Record<HandOffTarget, React.ComponentType<{ className?: string }>> = {
  work_order: Wrench,
  fuel_check: Zap,
  trip_cover: ArrowRightLeft,
};

// Flow 2 (docs/ux/incidents.md): the suggested next step (taking it and
// assigning it are in assign-incident.tsx, Flow 4),
// one click to confirm → "What does it need?": nothing (a reason), a quick
// fix (a note) or work in another module (hand-off). Each one closes it.
export function IncidentActions(p: HandleProps) {
  const { pending, run: act, t } = useAction();
  const [need, setNeed] = useState<Need | null>(null);
  const [reason, setReason] = useState<CloseReason | null>(null);
  const [text, setText] = useState("");
  const [najm, setNajm] = useState("");
  const L = p.labels;
  // SOS / accident: the Najm report number goes in the closing note.
  const withNajm = (note: string) => (L.najm && najm.trim() ? `${L.najm}: ${najm.trim()}\n${note}` : note);
  const najmField = L.najm ? (
    <label className="flex flex-col gap-1 text-sm">
      <span className="text-muted-foreground">{L.najm}</span>
      <input
        value={najm}
        onChange={(e) => setNajm(e.target.value)}
        placeholder={L.najmPlaceholder}
        dir="ltr"
        className="h-8 rounded-lg border bg-background px-3 text-sm"
      />
    </label>
  ) : null;
  const run = (fn: () => ReturnType<typeof incidentAction>) =>
    act(fn, {
      success: "saved",
      failure: (r) => (r.code === "not_allowed" || r.code === "not_available" ? t.incident[r.code] : undefined),
      onDone: () => {
        setNeed(null);
        setText("");
        setNajm("");
        setReason(null);
      },
    });

  if (!p.active) return <NoteForm id={p.id} labels={L} />;

  return (
    <div className="flex flex-col gap-4">
      {p.suggestion && (
        <div className="rounded-lg border border-primary/30 bg-brand-subtle p-3">
          <p className="flex items-center gap-1.5 text-xs font-medium text-brand-text">
            <Sparkles className="size-3.5" />
            {L.suggestedTitle}
          </p>
          <p className="mt-1 text-sm">{p.suggestion.why}</p>
          {p.suggestion.confirmable && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                disabled={pending}
                data-testid="confirm-suggestion"
                onClick={() => {
                  const s = p.suggestion!;
                  if (s.kind === "hand_off") run(() => incidentAction(p.id, { op: "hand_off", target: s.target }));
                  else setNeed("quick_fix");
                }}
              >
                <Check />
                {p.suggestion.action}
              </Button>
              {p.suggestion.kind === "hand_off" && p.suggestion.editHref && (
                <Link prefetch={false} href={p.suggestion.editHref} className="text-xs text-muted-foreground underline-offset-2 hover:underline">
                  {L.editFirst}
                </Link>
              )}
            </div>
          )}
        </div>
      )}

      {p.closeBlocked ? (
        <p className="rounded-md bg-muted px-2 py-1.5 text-xs text-muted-foreground">{p.closeBlocked}</p>
      ) : (
        p.canClose && (
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium">{L.needTitle}</p>
            <div role="radiogroup" className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1 text-xs">
              {(["nothing", "quick_fix", "hand_off"] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={need === n}
                  onClick={() => setNeed(need === n ? null : n)}
                  className={cn("rounded-md px-2 py-1.5 font-medium", need === n ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground")}
                >
                  {n === "nothing" ? L.nothing : n === "quick_fix" ? L.quickFix : L.handOff}
                </button>
              ))}
            </div>

            {need === "nothing" && (
              <form
                className="flex flex-col gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (reason) run(() => incidentAction(p.id, { op: "no_action", reason, note: withNajm(text) }));
                }}
              >
                <fieldset className="flex flex-col gap-1 text-sm">
                  <legend className="mb-1 text-xs text-muted-foreground">{L.reasonLabel}</legend>
                  {CLOSE_REASONS.map((r) => (
                    <label key={r} className={cn("flex cursor-pointer items-center gap-2 rounded-md border px-2 py-1.5", reason === r && "border-primary bg-brand-subtle")}>
                      <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} className="accent-primary" />
                      {L.closeReasons[r]}
                    </label>
                  ))}
                </fieldset>
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  rows={2}
                  placeholder={L.nothingPlaceholder}
                  className="rounded-lg border bg-background px-3 py-2 text-sm"
                />
                <Button type="submit" size="sm" disabled={pending || !reason} className="self-start">
                  {L.close}
                </Button>
              </form>
            )}

            {need === "quick_fix" && (
              <form
                className="flex flex-col gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (text.trim()) run(() => incidentAction(p.id, { op: "quick_fix", note: withNajm(text) }));
                }}
              >
                <p className="text-xs text-muted-foreground">{L.quickFixHint}</p>
                {p.driver && (
                  <div className="flex flex-wrap gap-2">
                    <a href={`tel:${p.driver.phone}`} className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium hover:bg-muted">
                      <Phone className="size-3.5" />
                      {p.driver.call}
                    </a>
                    <Link prefetch={false} href={p.driver.messageHref} className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium hover:bg-muted">
                      <MessageSquare className="size-3.5" />
                      {p.driver.message}
                    </Link>
                  </div>
                )}
                {najmField}
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  required
                  rows={2}
                  placeholder={L.quickFixPlaceholder}
                  className="rounded-lg border bg-background px-3 py-2 text-sm"
                />
                <Button type="submit" size="sm" disabled={pending || !text.trim()} className="self-start">
                  {L.close}
                </Button>
              </form>
            )}

            {need === "hand_off" && (
              <div className="flex flex-col gap-2">
                <p className="text-xs text-muted-foreground">{p.handOffs.length ? L.handOffHint : L.noHandOff}</p>
                {p.handOffs.map((target) => {
                  const Icon = ICON[target];
                  return (
                    <Button
                      key={target}
                      variant="outline"
                      disabled={pending}
                      className="justify-start"
                      onClick={() => run(() => incidentAction(p.id, { op: "hand_off", target }))}
                    >
                      <Icon />
                      {L.targets[target]}
                    </Button>
                  );
                })}
              </div>
            )}
          </div>
        )
      )}

      <NoteForm id={p.id} labels={L} />
    </div>
  );
}

function NoteForm({ id, labels }: { id: string; labels: Pick<HandleLabels, "note" | "notePlaceholder"> }) {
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
