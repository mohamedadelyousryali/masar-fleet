"use client";

import { useState } from "react";
import { toast } from "sonner";
import { UserPlus } from "lucide-react";
import { assignIncidentAction, type AssignActionResult } from "@/server/actions";
import { Button } from "@/components/atoms/button";
import { SelectMenu } from "@/components/molecules/select-menu";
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
  // "Me" is its own first choice, so it isn't repeated in a team group; the
  // person who has it already isn't offered. Each name carries its team.
  const choices = [
    ...(meId !== assigneeUserId ? [{ value: meId, label: labels.me }] : []),
    ...groups.flatMap((g) =>
      g.people.filter((p) => p.id !== meId && p.id !== assigneeUserId).map((p) => ({ value: p.id, label: `${p.name} · ${g.label}` }))
    ),
  ];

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
    return assigneeUserId ? <p className="text-caption text-tertiary">{labels.onlyThem}</p> : null;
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
          <Button variant="secondary" disabled={pending} onClick={() => setOpen(!open)} aria-expanded={open} leadingIcon={<UserPlus />}>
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
          <div className="flex flex-col gap-1 text-body">
            <span className="text-tertiary">{labels.who}</span>
            <SelectMenu
              value={to}
              options={[{ value: "", label: "…" }, ...choices]}
              onChange={setTo}
              ariaLabel={labels.who}
              testId="assignee-pick"
              className="h-8 w-full justify-between text-body"
            />
          </div>
          {to && to !== meId && <p className="text-caption text-tertiary">{labels.fresh}</p>}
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
