"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { renewDocumentAction, startRenewalAction } from "@/server/actions";
import { useAction } from "@/lib/use-action";

type Labels = {
  startRenewal: string;
  startRenewalHint: string;
  recordRenewal: string;
  newNumber: string;
  newExpiry: string;
  upload: string;
  uploadHint: string;
  save: string;
  saved: string;
  errors: { number_required: string; date_not_future: string };
};

export function StartRenewalButton({ docId, labels }: { docId: string; labels: Pick<Labels, "startRenewal" | "startRenewalHint"> }) {
  const { pending, run: act } = useAction();
  return (
    <div>
      <Button variant="outline" disabled={pending} onClick={() => act(() => startRenewalAction(docId), { success: "saved" })}>
        {labels.startRenewal}
      </Button>
      <p className="mt-1.5 text-xs text-muted-foreground">{labels.startRenewalHint}</p>
    </div>
  );
}

// Step 2 of the renewal workflow. In the demo the "upload" is simulated:
// we record the new number and expiry date; no file is stored.
export function RenewForm({
  docId,
  defaultExpiry,
  labels,
  locale,
}: {
  docId: string;
  defaultExpiry: string; // YYYY-MM-DD
  labels: Labels;
  locale: "ar" | "en";
}) {
  const { pending, run: act } = useAction();
  const [number, setNumber] = useState("");
  const [expiresAt, setExpiresAt] = useState(defaultExpiry);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    // The result is shown inline in the form; only an unexpected error toasts.
    act(async () => {
      const res = await renewDocumentAction(docId, { number, expiresAt });
      if (res.ok) {
        const date = new Intl.DateTimeFormat(locale === "ar" ? "ar-SA" : "en-SA", {
          day: "numeric",
          month: "short",
          year: "numeric",
          calendar: "gregory",
          timeZone: "UTC",
        }).format(new Date(`${expiresAt}T00:00:00Z`));
        setSaved(labels.saved.replace("{date}", date));
        setNumber("");
      } else setError(labels.errors[res.code]);
    });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm">
        {labels.newNumber}
        <Input dir="ltr" value={number} onChange={(e) => setNumber(e.target.value)} inputMode="numeric" autoComplete="off" />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        {labels.newExpiry}
        <Input type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        {labels.upload}
        <Input type="file" accept="image/*,application/pdf" />
        <span className="text-xs text-muted-foreground">{labels.uploadHint}</span>
      </label>
      {error && (
        <p role="alert" className="text-sm text-status-danger">
          {error}
        </p>
      )}
      {saved && (
        <p role="status" className="flex items-center gap-2 text-sm text-status-ok">
          <CheckCircle2 className="size-4" />
          {saved}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {labels.save}
      </Button>
    </form>
  );
}
