"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FileText, Paperclip, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Field, inputClass } from "@/components/settings/field";
import { PlateNumber } from "@/components/fleet/plate-number";
import { StatusBadge, type Tone } from "@/components/fleet/status-badge";
import { fileSize } from "@/lib/wo-upload";
import { cn } from "@/lib/utils";
import type { DocumentType } from "@/db/schema";
import type { ComplianceDictionary } from "@/i18n/compliance-dictionary";
import { fill } from "@/i18n/fill";

// Renew a document, or file a missing one, in a side sheet: number, expiry,
// cost and the PDF are all required and saved together (api/documents/record).
export type RecordTarget = { docId: string } | { type: DocumentType; vehicleId: string } | { type: DocumentType; driverId: string };
type Labels = ComplianceDictionary["renew"];
type ErrorCode = keyof Labels["errors"];
// Whose document: a vehicle shows its plate, a driver their name.
export type RecordOwner = { plate: { letters: string; number: string } } | { name: string };
type Status = { tone: Tone; label: string };

const MAX_BYTES = 4 * 1024 * 1024;

export function RenewSheetButton({
  target,
  title,
  owner,
  current,
  status,
  defaultExpiry,
  labels,
  locale,
  className,
  testId,
  children,
}: {
  target: RecordTarget;
  title: string; // the document's name, e.g. "Insurance"
  owner: RecordOwner;
  current: { number: string; expires: string } | null; // null = missing, so this adds it
  status?: Status;
  defaultExpiry: string; // YYYY-MM-DD
  labels: Labels;
  locale: "ar" | "en";
  className?: string;
  testId?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} data-testid={testId} onClick={() => setOpen(true)}>
        {children}
      </button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side={locale === "ar" ? "left" : "right"}
          className="w-full gap-0 data-[side=left]:sm:max-w-md data-[side=right]:sm:max-w-md"
          data-testid="renew-sheet"
        >
          {open && (
            <RenewForm
              target={target}
              title={title}
              owner={owner}
              current={current}
              status={status}
              defaultExpiry={defaultExpiry}
              labels={labels}
              locale={locale}
              onClose={() => setOpen(false)}
            />
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}

function RenewForm({
  target,
  title,
  owner,
  current,
  status,
  defaultExpiry,
  labels: t,
  locale,
  onClose,
}: {
  target: RecordTarget;
  title: string;
  owner: RecordOwner;
  current: { number: string; expires: string } | null;
  status?: Status;
  defaultExpiry: string;
  labels: Labels;
  locale: "ar" | "en";
  onClose: () => void;
}) {
  const adding = !current;
  const router = useRouter();
  const [pending, start] = useTransition();
  const [v, setV] = useState({ number: current?.number ?? "", expiresAt: defaultExpiry, cost: "" });
  const [file, setFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<ErrorCode | null>(null);
  const err = (...codes: ErrorCode[]) => (error && codes.includes(error) ? t.errors[error] : null);
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    setV((x) => ({ ...x, [k]: e.target.value }));
  };

  const submit = () => {
    // The same checks the server makes, so most mistakes show before sending.
    if (!v.number.trim()) return setError("number_required");
    if (v.cost.trim() === "" || !(Number(v.cost) >= 0)) return setError("cost_invalid");
    if (!file) return setError("file_required");
    if (file.type && file.type !== "application/pdf") return setError("not_pdf");
    if (file.size > MAX_BYTES) return setError("too_big");
    const body = new FormData();
    for (const [k, val] of Object.entries(target)) body.set(k, val);
    body.set("number", v.number);
    body.set("expiresAt", v.expiresAt);
    body.set("costSar", v.cost);
    body.set("file", file);
    start(async () => {
      try {
        const res = await fetch("/api/documents/record", { method: "POST", body });
        const r = (await res.json().catch(() => ({ ok: false }))) as { ok: boolean; code?: string };
        if (!r.ok) return setError(r.code && r.code in t.errors ? (r.code as ErrorCode) : "failed");
        const date = new Intl.DateTimeFormat(locale === "ar" ? "ar-SA" : "en-SA", {
          day: "numeric",
          month: "short",
          year: "numeric",
          calendar: "gregory",
          timeZone: "UTC",
        }).format(new Date(`${v.expiresAt}T00:00:00Z`));
        toast.success(fill(t.saved, { date }));
        onClose();
        router.refresh();
      } catch {
        setError("failed");
      }
    });
  };

  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <SheetHeader className="border-b pe-12">
        <SheetTitle className="text-base">
          {adding ? t.addTitle : t.title}: {title}
        </SheetTitle>
      </SheetHeader>

      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        {/* Whose document and where it stands now. The number isn't repeated
            here: it sits in the field below, ready to keep or change. */}
        <div className="flex items-center gap-3 rounded-xl border bg-muted/40 p-3" data-testid="renew-summary">
          {"plate" in owner ? (
            <PlateNumber letters={owner.plate.letters} number={owner.plate.number} className="shrink-0 text-sm" />
          ) : (
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-subtle text-sm font-semibold text-brand-text">
              {owner.name.trim().charAt(0)}
            </span>
          )}
          <div className="min-w-0 flex-1 space-y-1">
            {"name" in owner && <p className="truncate text-sm font-medium">{owner.name}</p>}
            <p className="text-sm text-muted-foreground">{current ? fill(t.expires, { date: current.expires }) : t.notOnFile}</p>
            {status && <StatusBadge tone={status.tone}>{status.label}</StatusBadge>}
          </div>
        </div>

        <Field label={t.number} hint={adding ? undefined : t.numberHint} error={err("number_required", "duplicate_number")}>
          <input
            dir="ltr"
            value={v.number}
            onChange={set("number")}
            autoComplete="off"
            aria-invalid={!!err("number_required", "duplicate_number")}
            className={`${inputClass} text-start`}
            data-testid="renew-number"
          />
        </Field>
        <Field label={adding ? t.addExpiry : t.expiry} error={err("date_not_future")}>
          <input type="date" value={v.expiresAt} onChange={set("expiresAt")} aria-invalid={!!err("date_not_future")} className={inputClass} data-testid="renew-expiry" />
        </Field>
        <Field label={t.cost} hint={t.costHint} error={err("cost_invalid")}>
          <input
            type="number"
            min={0}
            step="0.01"
            inputMode="decimal"
            dir="ltr"
            value={v.cost}
            onChange={set("cost")}
            aria-invalid={!!err("cost_invalid")}
            className={`${inputClass} text-start`}
            data-testid="renew-cost"
          />
        </Field>
        <Field label={t.file} hint={t.fileHint} error={err("file_required", "not_pdf", "too_big", "duplicate_file")}>
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => {
              setError(null);
              setFile(e.target.files?.[0] ?? null);
              e.target.value = "";
            }}
            data-testid="renew-file"
          />
          {file ? (
            <div
              className={cn(
                "flex items-center gap-2.5 rounded-lg border bg-muted/50 px-3 py-2",
                err("file_required", "not_pdf", "too_big", "duplicate_file") && "border-danger/50",
              )}
              data-testid="renew-file-chip"
            >
              <FileText className="size-5 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1 text-xs leading-tight">
                <span className="block truncate font-medium" dir="auto" title={file.name}>
                  {file.name.replace(/\.pdf$/i, "")}
                </span>
                <span className="block text-muted-foreground" dir="ltr">
                  PDF · {fileSize(file.size)}
                </span>
              </span>
              <button
                type="button"
                aria-label={`${t.remove} ${file.name}`}
                onClick={() => {
                  setError(null);
                  setFile(null);
                }}
                className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                data-testid="renew-file-remove"
              >
                <X className="size-4" />
              </button>
            </div>
          ) : (
            <Button
              type="button"
              variant="outline"
              onClick={() => fileRef.current?.click()}
              aria-invalid={!!err("file_required", "not_pdf", "too_big", "duplicate_file")}
              className="w-full border-dashed text-muted-foreground"
              data-testid="renew-attach"
            >
              <Paperclip className="size-4" />
              {t.attach}
            </Button>
          )}
        </Field>
        {(error === "exists" || error === "failed") && (
          <p role="alert" className="text-sm text-danger">
            {t.errors[error]}
          </p>
        )}
      </div>

      <SheetFooter className="flex-row border-t">
        <Button type="submit" disabled={pending} data-testid="renew-save">
          {pending ? t.saving : adding ? t.addSave : t.save}
        </Button>
        <Button type="button" variant="ghost" onClick={onClose}>
          {t.cancel}
        </Button>
      </SheetFooter>
    </form>
  );
}
