"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/atoms/button";
import { inputClass } from "@/components/settings/field";
import type { MaintenanceDictionary } from "@/i18n/maintenance-dictionary";
import { useAction } from "@/lib/use-action";
import { addIssueToWorkOrderAction, dismissIssueAction } from "@/server/actions";

// A new report's two endings (docs/ux/maintenance.md, Flow 1): into a work
// order (a new one, or the vehicle's open one), or "No work needed" + note.
export function IssueActions({
  issueId,
  vehicleId,
  openWorkOrder,
  locale,
  mr,
  errors,
}: {
  issueId: string;
  vehicleId: string;
  openWorkOrder: { id: string; number: number } | null;
  locale: string;
  mr: MaintenanceDictionary["reports"];
  errors: MaintenanceDictionary["errors"];
}) {
  const { pending, run } = useAction();
  const [dismissing, setDismissing] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const failure = (r: { code?: string }) => errors[r.code as keyof typeof errors];

  if (dismissing)
    return (
      <form
        className="flex w-full flex-col gap-2 tablet:flex-row tablet:items-start"
        onSubmit={(e) => {
          e.preventDefault();
          if (!note.trim()) return setError(errors.reason_required);
          run(() => dismissIssueAction(issueId, note), { success: "done", failure });
        }}
      >
        <label className="min-w-0 flex-1">
          <span className="sr-only">{mr.noteLabel}</span>
          <input
            autoFocus
            value={note}
            maxLength={300}
            onChange={(e) => (setNote(e.target.value), setError(null))}
            placeholder={mr.notePlaceholder}
            className={inputClass}
            aria-invalid={!!error}
            data-testid="dismiss-note"
          />
          {error && <span className="mt-1 block text-caption text-danger">{error}</span>}
        </label>
        <div className="flex gap-2">
          <Button type="submit" size="sm" disabled={pending} data-testid="dismiss-submit">
            {mr.confirm}
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setDismissing(false)}>
            {mr.cancel}
          </Button>
        </div>
      </form>
    );

  return (
    <div className="flex flex-wrap gap-2">
      {openWorkOrder ? (
        <Button size="sm" disabled={pending} onClick={() => run(() => addIssueToWorkOrderAction(issueId, openWorkOrder.id), { success: "saved", failure })} data-testid="issue-add">
          {mr.addTo.replace("{n}", String(openWorkOrder.number))}
        </Button>
      ) : (
        <Link prefetch={false} href={`/${locale}/maintenance/new?vehicle=${vehicleId}&issue=${issueId}`} className={buttonVariants({ size: "sm" })} data-testid="issue-open">
          {mr.open}
        </Link>
      )}
      <Button size="sm" variant="outline" disabled={pending} onClick={() => setDismissing(true)} data-testid="issue-dismiss">
        {mr.dismiss}
      </Button>
    </div>
  );
}
