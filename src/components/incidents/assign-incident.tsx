"use client";

import { useState } from "react";
import { toast } from "sonner";
import { UserPlus } from "lucide-react";
import { assignIncidentAction, type AssignActionResult } from "@/server/actions";
import { Button } from "@/components/ui/button";
import { fill } from "@/i18n/fill";
import { useAction } from "@/lib/use-action";

type Labels = {
  assignToMe: string;
  assign: string;
  who: string;
  me: string;
  hasIt: string;
  fresh: string;
  confirm: string;
  cancel: string;
  done: string;
  taken: string;
  closed: string;
  notAllowed: string;
  notAssignable: string;
  onlyThem: string;
};

export type AssignGroup = { role: string; label: string; people: { id: string; name: string }[] };

// Flow 4: Assign an incident. "Assign to me", or "Assign" → a person by name
// (the incident's own team first; Finance is never listed). The page decides
// what to offer from domain/incident/assign.ts; the server checks again and
// refuses anything else. Every call says who the page showed on the incident,
// so if two people press at once the second learns who got it first.
export function AssignIncident({
  id,
  meId,
  assigneeUserId,
  canTake,
  canReassign,
  groups,
  labels,
  locale,
}: {
  id: string;
  meId: string;
  assigneeUserId: string | null;
  canTake: boolean;
  canReassign: boolean;
  groups: AssignGroup[];
  labels: Labels;
  locale: "ar" | "en";
}) {
  const { pending, run } = useAction();
  const [open, setOpen] = useState(false);
  const [to, setTo] = useState("");
  // "Me" is its own first choice, so it isn't repeated in a team group.
  const others = groups
    .map((g) => ({ ...g, people: g.people.filter((p) => p.id !== meId) }))
    .filter((g) => g.people.length > 0);

  const assign = (userId: string) =>
    run(() => assignIncidentAction(id, userId, assigneeUserId), {
      failure: (r) => {
        const f = r as Extract<AssignActionResult, { ok: false }>;
        if (f.code === "taken") return fill(labels.taken, { name: locale === "ar" ? f.nameAr : f.nameEn });
        if (f.code === "closed") return labels.closed;
        if (f.code === "not_allowed") return labels.notAllowed;
        if (f.code === "not_assignable") return labels.notAssignable;
      },
      onDone: () => {
        toast.success(labels.done);
        setOpen(false);
        setTo("");
      },
    });

  if (!canTake && !canReassign) {
    return assigneeUserId ? <p className="text-xs text-muted-foreground">{labels.onlyThem}</p> : null;
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {canTake && (
          <Button disabled={pending} onClick={() => assign(meId)} data-testid="assign-to-me">
            {labels.assignToMe}
          </Button>
        )}
        {canReassign && (
          <Button variant="outline" disabled={pending} onClick={() => setOpen(!open)} aria-expanded={open}>
            <UserPlus />
            {labels.assign}
          </Button>
        )}
      </div>

      {open && (
        <form
          className="flex flex-col gap-2 rounded-lg border p-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (to) assign(to);
          }}
        >
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-muted-foreground">{labels.who}</span>
            <select
              name="assignee"
              value={to}
              required
              onChange={(e) => setTo(e.target.value)}
              className="h-8 rounded-lg border bg-background px-2"
            >
              <option value="" disabled>
                …
              </option>
              {meId !== assigneeUserId && <option value={meId}>{labels.me}</option>}
              {others.map((g) => (
                <optgroup key={g.role} label={g.label}>
                  {g.people.map((p) => (
                    <option key={p.id} value={p.id} disabled={p.id === assigneeUserId}>
                      {p.id === assigneeUserId ? `${p.name} (${labels.hasIt})` : p.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          {to && to !== meId && <p className="text-xs text-muted-foreground">{labels.fresh}</p>}
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={pending || !to}>
              {labels.confirm}
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>
              {labels.cancel}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
