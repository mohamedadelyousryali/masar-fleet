"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, CircleAlert, Download, ExternalLink, FileText, Loader2, Sparkles, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/settings/field";
import { fileSize } from "@/lib/wo-upload";
import { NO_PRINTED_EXPIRY, readDocument } from "@/lib/doc-reader";
import { cn } from "@/lib/utils";
import type { DocumentType } from "@/db/schema";
import type { ComplianceDictionary } from "@/i18n/compliance-dictionary";
import { fill } from "@/i18n/fill";

// The documents of one vehicle or driver, one tab each. A valid tab shows
// its current file and dates; one that's expired or missing also opens its
// upload form: drop the PDF, the number and expiry are read from it where
// possible, check them and save (api/documents/record), then the next one
// that needs work opens. Under both, every past filing with its PDF.
export type Slot = {
  type: DocumentType;
  label: string;
  ok: boolean;
  doc: { id: string; number: string; expires: string; hijri: string; days: number; fileId: string | null } | null;
  defaultExpiry: string; // YYYY-MM-DD
  renewAt: { site: string; url: string | null };
  holdsUp: string | null;
  history: { at: string; kind: "renewed" | "added"; by: string; to: string | null; number: string | null; cost: string | null; fileId: string | null }[];
};
type Labels = {
  entity: ComplianceDictionary["entity"];
  renew: ComplianceDictionary["renew"];
  history: ComplianceDictionary["history"];
  renewAt: string;
};
type ErrorCode = keyof Labels["renew"]["errors"];

const MAX_BYTES = 4 * 1024 * 1024;

export function EntityDocs({
  owner,
  slots,
  canEdit,
  labels,
  locale,
  next,
  initial,
}: {
  owner: { vehicleId: string } | { driverId: string };
  slots: Slot[];
  canEdit: boolean;
  labels: Labels;
  locale: "ar" | "en";
  next: { href: string; label: string };
  initial?: string;
}) {
  const [active, setActive] = useState<DocumentType>((slots.find((s) => s.type === initial) ?? slots.find((s) => !s.ok) ?? slots[0]).type);
  const slot = slots.find((s) => s.type === active) ?? slots[0];
  const allOk = slots.every((s) => s.ok);
  const te = labels.entity;
  const n = (x: number) => new Intl.NumberFormat(locale === "ar" ? "ar-SA" : "en").format(x);

  return (
    <div className="flex flex-col gap-4">
      {allOk && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-success/30 bg-success-subtle px-4 py-3" data-testid="all-done">
          <CheckCircle2 className="size-5 text-success" />
          <span className="flex-1 text-sm font-medium">{te.allDone}</span>
          <Link prefetch={false} href={next.href} className="text-sm font-medium text-primary hover:underline" data-testid="next-entity">
            {next.label} {locale === "ar" ? "←" : "→"}
          </Link>
        </div>
      )}

      <div role="tablist" className="flex gap-1 overflow-x-auto border-b" data-testid="doc-tabs">
        {slots.map((s) => (
          <button
            key={s.type}
            role="tab"
            type="button"
            aria-selected={s.type === active}
            onClick={() => setActive(s.type)}
            data-testid={`doc-tab-${s.type}`}
            data-ok={s.ok}
            className={cn(
              "-mb-px inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-sm whitespace-nowrap transition-colors",
              s.type === active ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {s.ok ? <CheckCircle2 className="size-4 text-success" /> : <CircleAlert className="size-4 text-danger" />}
            {s.label}
          </button>
        ))}
      </div>

      <section role="tabpanel" className="max-w-2xl" data-testid="doc-panel">
        <p className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm" data-testid="doc-state">
          {slot.doc ? (
            <>
              <span className={cn("font-medium", slot.doc.days < 0 ? "text-danger" : "text-success")}>
                {slot.doc.days < 0 ? fill(te.expired, { days: n(-slot.doc.days) }) : fill(te.left, { days: n(slot.doc.days) })}
              </span>
              <span className="text-muted-foreground">
                {fill(te.until, { date: slot.doc.expires })} <span className="text-xs">({slot.doc.hijri})</span>
              </span>
              <span className="text-muted-foreground" dir="auto">
                {fill(te.number, { number: slot.doc.number })}
              </span>
              {slot.doc.fileId && (
                <a href={`/api/doc-files/${slot.doc.fileId}`} className="inline-flex items-center gap-1 text-primary hover:underline" data-testid="doc-current-file">
                  <Download className="size-3.5" />
                  {te.file}
                </a>
              )}
            </>
          ) : (
            <span className="font-medium text-danger">{te.missing}</span>
          )}
        </p>
        {canEdit && !slot.ok && <DocForm key={`${slot.type}-${slot.doc?.id ?? "new"}-${slot.doc?.expires ?? ""}`} slot={slot} slots={slots} owner={owner} labels={labels} locale={locale} onSaved={setActive} />}
        <History rows={slot.history} labels={labels.history} />
      </section>
    </div>
  );
}

function DocForm({
  slot,
  slots,
  owner,
  labels,
  locale,
  onSaved,
}: {
  slot: Slot;
  slots: Slot[];
  owner: { vehicleId: string } | { driverId: string };
  labels: Labels;
  locale: "ar" | "en";
  onSaved: (next: DocumentType) => void;
}) {
  const { entity: te, renew: t } = labels;
  const router = useRouter();
  const [pending, start] = useTransition();
  const [v, setV] = useState({ number: slot.doc?.number ?? "", expiresAt: slot.defaultExpiry, cost: "" });
  const [read, setRead] = useState<{ number?: boolean; expiresAt?: boolean } | null>(null);
  const [reading, setReading] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [drag, setDrag] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<ErrorCode | null>(null);
  const err = (...codes: ErrorCode[]) => (error && codes.includes(error) ? t.errors[error] : null);
  const fileErr = err("file_required", "not_pdf", "too_big", "duplicate_file");
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    setV((x) => ({ ...x, [k]: e.target.value }));
    // An edited field is the user's, no longer "read from the file".
    setRead((r) => (r ? { ...r, [k]: false } : r));
  };

  const pick = async (f: File | undefined) => {
    if (!f) return;
    setError(null);
    setFile(f);
    setRead(null);
    if (f.type && f.type !== "application/pdf") return setError("not_pdf");
    if (f.size > MAX_BYTES) return setError("too_big");
    setReading(true);
    try {
      const r = await readDocument(f, slot.type);
      setV((x) => ({ ...x, number: r.number ?? x.number, expiresAt: r.expiresAt ?? x.expiresAt }));
      setRead({ number: !!r.number, expiresAt: !!r.expiresAt });
    } catch {
      setRead({});
    } finally {
      setReading(false);
    }
  };

  const submit = () => {
    if (!file) return setError("file_required");
    if (!v.number.trim()) return setError("number_required");
    if (v.cost.trim() === "" || !(Number(v.cost) >= 0)) return setError("cost_invalid");
    const body = new FormData();
    if (slot.doc) body.set("docId", slot.doc.id);
    else {
      body.set("type", slot.type);
      for (const [k, val] of Object.entries(owner)) body.set(k, val);
    }
    body.set("number", v.number);
    body.set("expiresAt", v.expiresAt);
    body.set("costSar", v.cost);
    body.set("file", file);
    start(async () => {
      try {
        const res = await fetch("/api/documents/record", { method: "POST", body });
        const r = (await res.json().catch(() => ({ ok: false }))) as { ok: boolean; code?: string };
        if (!r.ok) return setError(r.code && r.code in t.errors ? (r.code as ErrorCode) : "failed");
        const date = new Intl.DateTimeFormat(locale === "ar" ? "ar-SA" : "en-SA", { day: "numeric", month: "short", year: "numeric", calendar: "gregory", timeZone: "UTC" }).format(
          new Date(`${v.expiresAt}T00:00:00Z`),
        );
        toast.success(fill(t.saved, { date }));
        // Open the next document that still needs work (if any).
        const i = slots.findIndex((s) => s.type === slot.type);
        const after = [...slots.slice(i + 1), ...slots.slice(0, i)].find((s) => !s.ok);
        if (after) onSaved(after.type);
        router.refresh();
      } catch {
        setError("failed");
      }
    });
  };

  const readTag = (on?: boolean) =>
    on ? (
      <span className="ms-2 inline-flex items-center gap-1 rounded-full bg-info-subtle px-2 py-0.5 text-[11px] font-normal text-info-subtle-foreground" data-testid="read-tag">
        <Sparkles className="size-3" />
        {te.read}
      </span>
    ) : null;
  const noDate = NO_PRINTED_EXPIRY.includes(slot.type) ? te.noDate[slot.type as keyof typeof te.noDate] : undefined;

  return (
    <form
      className="flex flex-col gap-5 rounded-xl border bg-card p-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      data-testid="doc-form"
    >
      <div className="flex flex-col gap-1 text-sm" data-testid="doc-renew-at">
        <p>
          {labels.renewAt}{" "}
          {slot.renewAt.url ? (
            <a href={slot.renewAt.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
              {slot.renewAt.site}
              <ExternalLink className="size-3.5" />
            </a>
          ) : (
            <span className="font-medium">{slot.renewAt.site}</span>
          )}
        </p>
        {slot.holdsUp && <p className="text-xs text-muted-foreground">{slot.holdsUp}</p>}
      </div>
      <input ref={fileRef} type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => (pick(e.target.files?.[0]), (e.target.value = ""))} data-testid="doc-file" />
      {file ? (
        <div className={cn("flex items-center gap-3 rounded-lg border bg-muted/50 px-3 py-2.5", fileErr && "border-danger/50")} data-testid="doc-file-chip">
          <FileText className="size-5 shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1 text-xs leading-tight">
            <span className="block truncate font-medium" dir="auto" title={file.name}>
              {file.name.replace(/\.pdf$/i, "")}
            </span>
            <span className="block text-muted-foreground" dir="ltr">
              PDF · {fileSize(file.size)}
            </span>
          </span>
          {reading && <Loader2 className="size-4 animate-spin text-muted-foreground" aria-label={te.reading} />}
          <button
            type="button"
            aria-label={`${t.remove} ${file.name}`}
            onClick={() => (setFile(null), setRead(null), setError(null))}
            className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => (e.preventDefault(), setDrag(true))}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            pick(e.dataTransfer.files?.[0]);
          }}
          data-invalid={!!fileErr || undefined}
          className={cn(
            "flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-sm text-muted-foreground transition-colors hover:bg-muted/50 data-invalid:border-danger/60",
            drag && "border-primary bg-primary/5 text-primary",
          )}
          data-testid="doc-drop"
        >
          <Upload className="size-6" />
          {te.drop}
          <span className="text-xs">{t.fileHint}</span>
        </button>
      )}
      {fileErr && (
        <p role="alert" className="-mt-3 text-xs text-danger">
          {fileErr}
        </p>
      )}
      {reading ? (
        <p className="-mt-2 text-xs text-muted-foreground">{te.reading}</p>
      ) : (
        read && (
          <p className="-mt-2 text-xs text-muted-foreground" data-testid="read-result">
            {read.number || read.expiresAt ? te.readSome : te.readNone}
          </p>
        )
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t.number} error={err("number_required", "duplicate_number")}>
          <span className="contents">
            <input dir="ltr" value={v.number} onChange={set("number")} autoComplete="off" aria-invalid={!!err("number_required", "duplicate_number")} className={`${inputClass} text-start`} data-testid="doc-number" />
          </span>
        </Field>
        <Field label={slot.doc ? t.expiry : t.addExpiry} hint={noDate} error={err("date_not_future")}>
          <input type="date" value={v.expiresAt} onChange={set("expiresAt")} aria-invalid={!!err("date_not_future")} className={inputClass} data-testid="doc-expiry" />
        </Field>
        <Field label={t.cost} hint={t.costHint} error={err("cost_invalid")}>
          <input type="number" min={0} step="0.01" inputMode="decimal" dir="ltr" value={v.cost} onChange={set("cost")} aria-invalid={!!err("cost_invalid")} className={`${inputClass} text-start`} data-testid="doc-cost" />
        </Field>
      </div>
      {(read?.number || read?.expiresAt) && (
        <p className="-mt-2 flex flex-wrap gap-2 text-xs text-muted-foreground">
          {read.number && (
            <span>
              {t.number}
              {readTag(true)}
            </span>
          )}
          {read.expiresAt && (
            <span>
              {t.addExpiry}
              {readTag(true)}
            </span>
          )}
        </p>
      )}
      {(error === "exists" || error === "failed") && (
        <p role="alert" className="text-sm text-danger">
          {t.errors[error]}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending || reading} data-testid="doc-save">
          {pending ? t.saving : slot.doc ? t.save : t.addSave}
        </Button>
        <a href={`/api/documents/sample?type=${slot.type}`} className="ms-auto inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground hover:underline" data-testid="doc-sample">
          <Download className="size-3.5" />
          {te.sample}
        </a>
      </div>
    </form>
  );
}

// Every filing of this document, newest first, each with its own PDF.
function History({ rows, labels: t }: { rows: Slot["history"]; labels: Labels["history"] }) {
  return (
    <div className="mt-6" data-testid="doc-history">
      <h2 className="mb-2 text-sm font-semibold">{t.title}</h2>
      {rows.length ? (
        <ol className="divide-y rounded-xl border">
          {rows.map((r, i) => (
            <li key={i} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-sm" data-testid="history-row">
              <span className="font-medium">{r.kind === "added" ? t.added : t.renewed}</span>
              <span className="text-muted-foreground">{r.at}</span>
              <span className="text-muted-foreground">{fill(t.by, { name: r.by })}</span>
              <span className="basis-full" />
              {r.to && <span className="text-xs text-muted-foreground">{fill(t.until, { date: r.to })}</span>}
              {r.number && (
                <span className="text-xs text-muted-foreground" dir="auto">
                  {fill(t.number, { number: r.number })}
                </span>
              )}
              {r.cost && <span className="text-xs text-muted-foreground">{fill(t.cost, { amount: r.cost })}</span>}
              {r.fileId && (
                <a href={`/api/doc-files/${r.fileId}`} className="ms-auto inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline" data-testid="history-pdf">
                  <Download className="size-3.5" />
                  {t.pdf}
                </a>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-muted-foreground">{t.empty}</p>
      )}
    </div>
  );
}
