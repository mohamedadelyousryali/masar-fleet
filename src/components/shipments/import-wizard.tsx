"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Download, TriangleAlert, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/settings/field";
import type { Dictionary } from "@/i18n/dictionary";
import { fill } from "@/i18n/fill";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { importShipmentsAction } from "@/server/actions";
import {
  IMPORT_FIELDS,
  REQUIRED_FIELDS,
  autoMap,
  checkRows,
  parseCsv,
  rowsFrom,
  templateCsv,
  type ImportContext,
  type ImportField,
  type Mapping,
  type RowError,
  type RowValues,
} from "@/domain/dispatch/import";

type T = Dictionary["shipments"]["import"];
type SerialContext = Omit<ImportContext, "now">;

// Import shipments from a CSV (docs/ux/shipments.md, Flow 6): template →
// upload → match columns → check every row (fix inline or skip) → import.
export function ImportWizard({ ctx, today, locale, t }: { ctx: SerialContext; today: string; locale: string; t: T }) {
  const [file, setFile] = useState<{ name: string; table: string[][] } | null>(null);
  const [mapping, setMapping] = useState<Mapping | null>(null);
  const [rows, setRows] = useState<RowValues[] | null>(null);
  const [skip, setSkip] = useState<Set<number>>(new Set());
  const [result, setResult] = useState<{ imported: number; skipped: number } | null>(null);
  const { pending, run } = useAction();

  const context = useMemo(() => ({ ...ctx, now: new Date() }), [ctx]);
  const checked = useMemo(() => (rows ? checkRows(rows, context, skip) : []), [rows, context, skip]);
  const valid = checked.filter((r, i) => r.parsed && !skip.has(i)).length;
  const invalid = checked.filter((r, i) => !r.parsed && !skip.has(i)).length;

  const message = (e: RowError) => fill(t.errors[e.code], { field: t.fields[e.field] });
  const download = () => {
    const blob = new Blob(["﻿" + templateCsv(today)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "shipments-template.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const onFile = async (f: File) => {
    const table = parseCsv(await f.text());
    setFile({ name: f.name, table });
    setResult(null);
    setSkip(new Set());
    if (table.length < 2) {
      setMapping(null);
      setRows(null);
      return;
    }
    const m = autoMap(table[0]);
    setMapping(m);
    setRows(rowsFrom(table, m));
  };
  const remap = (field: ImportField, col: number) => {
    if (!file || !mapping) return;
    const m = { ...mapping, [field]: col };
    setMapping(m);
    setRows(rowsFrom(file.table, m));
  };
  const setCell = (i: number, field: ImportField, value: string) => setRows((rs) => rs && rs.map((r, k) => (k === i ? { ...r, [field]: value } : r)));
  const toggleSkip = (i: number) =>
    setSkip((s) => {
      const n = new Set(s);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });

  if (result)
    return (
      <div className="flex flex-col items-start gap-3 rounded-xl border bg-card p-6">
        <p className="flex items-center gap-2 text-lg font-semibold">
          <CheckCircle2 className="size-5 text-status-ok" />
          {fill(t.done, { imported: String(result.imported), skipped: String(result.skipped) })}
        </p>
        <div className="flex gap-2">
          <Link href={`/${locale}/shipments?f=needs`} className="rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground">
            {t.openList}
          </Link>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setResult(null);
              setFile(null);
              setRows(null);
              setMapping(null);
            }}
          >
            {t.again}
          </Button>
        </div>
      </div>
    );

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-xl border bg-card p-4">
        <h2 className="font-semibold">{t.step1}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t.templateHint}</p>
        <Button variant="outline" size="sm" className="mt-3" onClick={download}>
          <Download className="size-4" />
          {t.template}
        </Button>
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-muted-foreground">{t.places}</summary>
          <ul className="mt-2 grid gap-1 sm:grid-cols-3">
            {ctx.branches.map((b) => (
              <li key={b.id}>
                <span className="font-medium" dir="ltr">
                  {b.id}
                </span>{" "}
                · {locale === "ar" ? b.nameAr : b.nameEn}
                <ul className="text-xs text-muted-foreground">
                  {ctx.places
                    .filter((p) => p.branchId === b.id)
                    .map((p) => (
                      <li key={p.id}>
                        {locale === "ar" ? p.nameAr : p.nameEn} <span dir="ltr">({p.id})</span>
                      </li>
                    ))}
                </ul>
              </li>
            ))}
          </ul>
        </details>
      </section>

      <section className="rounded-xl border bg-card p-4">
        <h2 className="font-semibold">{t.step2}</h2>
        <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-sm hover:bg-muted">
          <Upload className="size-4" />
          {t.choose}
          <input
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void onFile(f);
              e.target.value = "";
            }}
          />
        </label>
        {file && (
          <p className="mt-2 text-sm text-muted-foreground">
            {file.table.length < 2 ? t.empty : fill(t.read, { n: String(file.table.length - 1), file: file.name })}
          </p>
        )}
      </section>

      {file && mapping && rows && (
        <>
          <section className="rounded-xl border bg-card p-4">
            <h2 className="font-semibold">{t.step3}</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {IMPORT_FIELDS.map((f) => (
                <label key={f} className="flex flex-col gap-1 text-sm">
                  <span className="font-medium">
                    {t.fields[f]}
                    {REQUIRED_FIELDS.includes(f) && <span className="ms-1 text-xs text-muted-foreground">({t.required})</span>}
                  </span>
                  <select
                    data-field={f}
                    value={mapping[f]}
                    onChange={(e) => remap(f, Number(e.target.value))}
                    className={cn(inputClass, "px-2", mapping[f] < 0 && REQUIRED_FIELDS.includes(f) && "border-status-danger")}
                  >
                    <option value={-1}>{t.notInFile}</option>
                    {file.table[0].map((h, i) => (
                      <option key={i} value={i}>
                        {h}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          </section>

          <section className="rounded-xl border bg-card p-4">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="font-semibold">{t.step4}</h2>
              <span className="rounded-full bg-status-ok/10 px-2 text-sm text-status-ok">{fill(t.valid, { n: String(valid) })}</span>
              <span className="rounded-full bg-status-danger/10 px-2 text-sm text-status-danger">{fill(t.invalid, { n: String(invalid) })}</span>
              <span className="rounded-full bg-muted px-2 text-sm text-muted-foreground">{fill(t.skipped, { n: String(skip.size) })}</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{t.fixHint}</p>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[1100px] text-xs">
                <thead className="border-b text-muted-foreground">
                  <tr className="[&>th]:px-1.5 [&>th]:py-1.5 [&>th]:text-start [&>th]:font-medium">
                    <th>{t.row}</th>
                    <th>{t.skip}</th>
                    <th>{t.status}</th>
                    {IMPORT_FIELDS.map((f) => (
                      <th key={f}>{t.fields[f]}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {checked.map((r, i) => {
                    const skipped = skip.has(i);
                    const bad = !r.parsed && !skipped;
                    return (
                      <tr key={i} data-row={i + 1} className={cn("[&>td]:px-1.5 [&>td]:py-1 align-top", bad && "bg-status-danger/5", skipped && "opacity-50")}>
                        <td className="tabular-nums">{i + 2}</td>
                        <td>
                          <input type="checkbox" aria-label={t.skip} checked={skipped} onChange={() => toggleSkip(i)} />
                        </td>
                        <td className="min-w-48">
                          {skipped ? (
                            <span className="text-muted-foreground">{t.skip}</span>
                          ) : r.parsed ? (
                            <span className="flex items-center gap-1 text-status-ok">
                              <CheckCircle2 className="size-3.5" />
                              {t.ok}
                            </span>
                          ) : (
                            <ul className="text-status-danger">
                              {r.errors.map((e, k) => (
                                <li key={k} className="flex gap-1">
                                  <TriangleAlert className="mt-0.5 size-3 shrink-0" />
                                  {message(e)}
                                </li>
                              ))}
                            </ul>
                          )}
                        </td>
                        {IMPORT_FIELDS.map((f) => {
                          const hasError = r.errors.some((e) => e.field === f);
                          return (
                            <td key={f}>
                              {bad ? (
                                <input
                                  data-field={f}
                                  value={r.values[f]}
                                  onChange={(e) => setCell(i, f, e.target.value)}
                                  aria-invalid={hasError}
                                  className={cn("h-7 w-full min-w-20 rounded border bg-background px-1.5", hasError && "border-status-danger")}
                                />
                              ) : (
                                <span className="block max-w-40 truncate">{r.values[f]}</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button
                disabled={pending || valid === 0}
                onClick={() =>
                  run(async () => {
                    const toImport = checked.filter((r, i) => r.parsed && !skip.has(i)).map((r) => r.values);
                    const res = await importShipmentsAction(toImport);
                    setResult({ imported: res.imported, skipped: rows.length - res.imported });
                  })
                }
              >
                {pending ? t.importing : fill(t.importN, { n: String(valid) })}
              </Button>
              {valid === 0 && <span className="text-sm text-muted-foreground">{t.nothing}</span>}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
