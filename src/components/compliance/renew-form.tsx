"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fahasWorkOrderAction, renewDocumentAction, startRenewalAction } from "@/server/actions";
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
  uploadFailed: string;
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

// Step 2 of the renewal workflow: record the new number and expiry date,
// then keep the scan (optional) with the document.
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
  const [file, setFile] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const router = useRouter();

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
        if (file) {
          const body = new FormData();
          body.set("file", file);
          const up = await fetch(`/api/documents/${encodeURIComponent(docId)}/files`, { method: "POST", body });
          if (!up.ok) setError(labels.uploadFailed);
          setFile(null);
          setFileKey((k) => k + 1);
          router.refresh();
        }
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
        <Input
          key={fileKey}
          type="file"
          accept="image/*,application/pdf"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          data-testid="renew-file"
        />
        <span className="text-xs text-muted-foreground">{labels.uploadHint}</span>
      </label>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      {saved && (
        <p role="status" className="flex items-center gap-2 text-sm text-success">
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

// Fahas → Maintenance: book the inspection as a work order (or open the
// one already booked for this truck).
export function FahasWorkOrderButton({ docId, locale, label }: { docId: string; locale: "ar" | "en"; label: string }) {
  const { pending, run: act } = useAction();
  const router = useRouter();
  return (
    <Button
      variant="outline"
      disabled={pending}
      data-testid="fahas-wo"
      onClick={() =>
        act(async () => {
          const r = await fahasWorkOrderAction(docId);
          router.push(`/${locale}/maintenance?wo=${encodeURIComponent(r.id)}`);
        })
      }
    >
      {label}
    </Button>
  );
}
