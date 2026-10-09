"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Download, FileText, TriangleAlert, Upload } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { inputClass } from "@/components/settings/field";
import type { Dictionary } from "@/i18n/dictionary";
import { fill } from "@/i18n/fill";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { importFuelAction } from "@/server/actions";
import {
  FUEL_FIELDS,
  FUEL_REQUIRED,
  checkFuelRows,
  fuelRowsFrom,
  fuelTemplateCsv,
  matchFuelColumns,
  parseCsv,
  toCsv,
  type FuelField,
  type FuelImportContext,
  type FuelMapping,
  type FuelRowError,
  type FuelRowValues,
} from "@/domain/fuel/import";

type T = Dictionary["fuel"]["import"];
type Row = { rowNumber: number; values: FuelRowValues };
type SerialContext = Omit<FuelImportContext, "now">;

// Each card company exports its own layout. The columns someone matched by
// hand are kept on this browser per header row, by name, so the next file
// from the same company matches itself.
const MEMORY_KEY = "fuel-import-columns";
const layoutOf = (headers: string[]) => headers.map((h) => h.trim().toLowerCase()).join("|");
function recall(headers: string[]): FuelMapping | null {
  try {
    const saved = JSON.parse(localStorage.getItem(MEMORY_KEY) ?? "{}")[layoutOf(headers)] as Record<FuelField, string> | undefined;
    if (!saved) return null;
    return Object.fromEntries(FUEL_FIELDS.map((f) => [f, saved[f] ? headers.indexOf(saved[f]) : -1])) as FuelMapping;
  } catch {
    return null;
  }
}
function remember(headers: string[], m: FuelMapping) {
  try {
    const all = JSON.parse(localStorage.getItem(MEMORY_KEY) ?? "{}");
    all[layoutOf(headers)] = Object.fromEntries(FUEL_FIELDS.map((f) => [f, m[f] >= 0 ? headers[m[f]] : ""]));
    localStorage.setItem(MEMORY_KEY, JSON.stringify(all));
  } catch {}
}

const saveFile = (name: string, text: string) => {
  const blob = new Blob(["﻿" + text], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
};

export function FuelTemplateLink({ today, label }: { today: string; label: string }) {
  return (
    <button
      type="button"
      onClick={() => saveFile("fill-ups-template.csv", fuelTemplateCsv(today))}
      className="inline-flex items-center gap-1.5 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
    >
      <Download className="size-4" />
      {label}
    </button>
  );
}

// Import fill-ups from the card company's CSV (docs/ux/fuel.md, Flow 1). The
// same steps as the shipments import: drop a file → columns match themselves
// (asked only when unsure) → fix the rows with problems → import. Already
// imported fill-ups are skipped, never doubled.
export function FuelImportWizard({ ctx, locale, t }: { ctx: SerialContext; locale: string; t: T }) {
  const router = useRouter();
  const [file, setFile] = useState<{ name: string; table: string[][] } | null>(null);
  const [mapping, setMapping] = useState<FuelMapping | null>(null);
  const [match, setMatch] = useState<ReturnType<typeof matchFuelColumns> | null>(null);
  const [showMapping, setShowMapping] = useState(false);
  const [remembered, setRemembered] = useState(false);
  const [edited, setEdited] = useState(false);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [over, setOver] = useState(false);
  const [result, setResult] = useState<{ imported: number; skipped: number; failed: number; flagged: number; rows: { row: Row; errors: FuelRowError[] }[] } | null>(null);
  const { pending: busy, run } = useAction();

  const context = useMemo(() => ({ ...ctx, now: new Date() }), [ctx]);
  const checked = useMemo(() => (rows ? checkFuelRows(rows.map((r) => r.values), context) : []), [rows, context]);
  const ready = checked.filter((r) => r.parsed).length;
  const duplicates = checked.filter((r) => r.duplicate).length;
  const problems = checked.map((r, i) => ({ ...r, i })).filter((r) => !r.parsed && !r.duplicate);
  // Plates we couldn't match, listed once each (Flow 1: "listed; fix or skip").
  const unknownPlates = [...new Set(problems.filter((p) => p.errors.some((e) => e.code === "unknown_plate")).map((p) => p.values.plate))];
  const message = (e: FuelRowError) => fill(t.errors[e.code], { field: t.fields[e.field] });

  const load = (table: string[][], m: FuelMapping) => setRows(fuelRowsFrom(table, m).map((values, i) => ({ rowNumber: i + 2, values })));
  const onFile = async (f: File) => {
    const table = parseCsv(await f.text());
    setFile({ name: f.name, table });
    setResult(null);
    if (table.length < 2) {
      setMatch(null);
      setMapping(null);
      setRows(null);
      return;
    }
    const auto = matchFuelColumns(table[0]);
    const saved = recall(table[0]);
    const m = saved
      ? { mapping: saved, ambiguous: [], missing: FUEL_REQUIRED.filter((f) => saved[f] < 0), matched: FUEL_FIELDS.filter((f) => saved[f] >= 0).length }
      : auto;
    setMatch(m);
    setMapping(m.mapping);
    setRemembered(!!saved);
    setEdited(false);
    setShowMapping(false);
    load(table, m.mapping);
  };
  const remap = (field: FuelField, col: number) => {
    if (!file || !mapping) return;
    const m = { ...mapping, [field]: col };
    setMapping(m);
    setEdited(true);
    load(file.table, m);
  };
  const setCell = (i: number, field: FuelField, value: string) =>
    setRows((rs) => rs && rs.map((r, k) => (k === i ? { ...r, values: { ...r.values, [field]: value } } : r)));
  const downloadProblems = (list: { row: Row; errors: FuelRowError[] }[]) =>
    saveFile(
      "fill-ups-not-imported.csv",
      toCsv([
        ["row", ...FUEL_FIELDS, "problem"],
        ...list.map(({ row, errors }) => [String(row.rowNumber), ...FUEL_FIELDS.map((f) => row.values[f]), errors.map(message).join("; ")]),
      ])
    );

  if (result)
    return (
      <div className="flex flex-col items-start gap-3 rounded-xl border bg-card p-6">
        <p className="flex items-center gap-2 text-lg font-semibold" data-import-result>
          <CheckCircle2 className="size-5 text-success" />
          {fill(t.done, { imported: String(result.imported), skipped: String(result.skipped), failed: String(result.failed) })}
        </p>
        {result.flagged > 0 && (
          <p className="flex items-center gap-2 text-sm text-warning-text">
            <TriangleAlert className="size-4" />
            {fill(t.flagged, { n: String(result.flagged) })}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {result.failed > 0 && (
            <>
              <Button
                onClick={() => {
                  setFile(null);
                  setMatch(null);
                  setRows(result.rows.map((r) => r.row));
                  setResult(null);
                }}
              >
                {t.fixNow}
              </Button>
              <Button variant="outline" onClick={() => downloadProblems(result.rows)}>
                <Download className="size-4" />
                {t.downloadCsv}
              </Button>
            </>
          )}
          <Link prefetch={false} href={`/${locale}/fuel`} className={buttonVariants({ variant: result.failed ? "ghost" : "default" })}>
            {t.openList}
          </Link>
          {result.flagged > 0 && (
            <Link prefetch={false} href={`/${locale}/incidents`} className={buttonVariants({ variant: "outline" })}>
              {t.openIncidents}
            </Link>
          )}
        </div>
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      {file ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card px-4 py-3 text-sm">
          <FileText className="size-4 text-muted-foreground" />
          <span className="font-medium">{file.name}</span>
          <span className="text-muted-foreground">{file.table.length < 2 ? t.empty : fill(t.rows, { n: String(file.table.length - 1) })}</span>
          <label className="ms-auto cursor-pointer text-sm underline-offset-4 hover:underline">
            {t.replace}
            <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => e.target.files?.[0] && void onFile(e.target.files[0])} />
          </label>
        </div>
      ) : (
        !rows && (
          <label
            data-dropzone
            onDragOver={(e) => {
              e.preventDefault();
              setOver(true);
            }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setOver(false);
              const f = e.dataTransfer.files?.[0];
              if (f) void onFile(f);
            }}
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed bg-card px-6 py-16 text-center transition-colors hover:bg-muted/40",
              over && "border-primary bg-brand-subtle"
            )}
          >
            <Upload className="size-8 text-muted-foreground" />
            <span className="text-base font-medium">{t.dropTitle}</span>
            <span className="text-sm text-muted-foreground">{t.dropHint}</span>
            <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => e.target.files?.[0] && void onFile(e.target.files[0])} />
          </label>
        )
      )}

      {file && match && mapping && (
        <section className="rounded-xl border bg-card px-4 py-3 text-sm">
          {!(match.ambiguous.length || match.missing.length) ? (
            <p className="flex items-center gap-2">
              <CheckCircle2 className="size-4 text-success" />
              {remembered ? t.remembered : fill(t.allMatched, { n: String(match.matched) })} ·
              <button type="button" className="underline-offset-4 hover:underline" onClick={() => setShowMapping((x) => !x)}>
                {showMapping ? t.hide : t.show}
              </button>
            </p>
          ) : (
            <p className="font-medium">{t.needMatch}</p>
          )}
          {(showMapping || match.ambiguous.length > 0 || match.missing.length > 0) && (
            <div className="mt-3 grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {FUEL_FIELDS.filter((f) => showMapping || match.ambiguous.includes(f) || match.missing.includes(f)).map((f) => (
                <label key={f} className="flex flex-col gap-1">
                  <span className="font-medium">
                    {t.fields[f]}
                    {FUEL_REQUIRED.includes(f) && <span className="ms-1 text-xs text-muted-foreground">({t.required})</span>}
                  </span>
                  <select
                    data-field={f}
                    value={mapping[f]}
                    onChange={(e) => remap(f, Number(e.target.value))}
                    className={cn(
                      inputClass,
                      "px-2",
                      (mapping[f] < 0 && FUEL_REQUIRED.includes(f)) || match.ambiguous.includes(f) ? "border-warning" : ""
                    )}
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
          )}
        </section>
      )}

      {rows && rows.length > 0 && (
        <section className="rounded-xl border bg-card p-4">
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 font-medium">
            <span className="flex items-center gap-2" data-ready>
              <CheckCircle2 className="size-4 text-success" />
              {fill(t.ready, { n: String(ready) })}
            </span>
            {duplicates > 0 && <span className="text-sm font-normal text-muted-foreground">{fill(t.duplicates, { n: String(duplicates) })}</span>}
          </p>

          {unknownPlates.length > 0 && (
            <p className="mt-3 rounded-lg bg-warning/10 px-3 py-2 text-sm text-warning-text" data-unknown-plates>
              {t.unknownPlates}{" "}
              <span dir="ltr" className="font-medium">
                {unknownPlates.join(" · ")}
              </span>
            </p>
          )}

          {problems.length > 0 && (
            <>
              <h2 className="mt-4 font-semibold">{t.problemsTitle}</h2>
              <p className="text-xs text-muted-foreground">{t.fixHint}</p>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full min-w-[1000px] text-xs">
                  <thead className="border-b text-muted-foreground">
                    <tr className="[&>th]:px-1.5 [&>th]:py-1.5 [&>th]:text-start [&>th]:font-medium">
                      <th>{t.row}</th>
                      <th>{t.problem}</th>
                      {FUEL_FIELDS.map((f) => (
                        <th key={f}>{t.fields[f]}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {problems.map((r) => (
                      <tr key={rows[r.i].rowNumber} data-row={rows[r.i].rowNumber} className="bg-danger/5 align-top [&>td]:px-1.5 [&>td]:py-1">
                        <td className="tabular-nums">{rows[r.i].rowNumber}</td>
                        <td className="min-w-48">
                          <ul className="text-danger">
                            {r.errors.map((e, k) => (
                              <li key={k} className="flex gap-1">
                                <TriangleAlert className="mt-0.5 size-3 shrink-0" />
                                {message(e)}
                              </li>
                            ))}
                          </ul>
                        </td>
                        {FUEL_FIELDS.map((f) => {
                          const hasError = r.errors.some((e) => e.field === f);
                          return (
                            <td key={f}>
                              <input
                                data-field={f}
                                value={r.values[f]}
                                onChange={(e) => setCell(r.i, f, e.target.value)}
                                aria-invalid={hasError}
                                className={cn("h-7 w-full min-w-20 rounded border bg-background px-1.5", hasError && "border-danger")}
                              />
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          <div className="mt-4">
            <Button
              disabled={busy || ready === 0}
              onClick={() =>
                run(async () => {
                  const failedRows = problems.map((p) => ({ row: rows[p.i], errors: p.errors }));
                  const res = await importFuelAction(rows);
                  if (file && mapping && (edited || remembered)) remember(file.table[0], mapping);
                  setResult({ ...res, rows: failedRows });
                  router.refresh();
                })
              }
            >
              {busy ? t.importing : fill(t.importN, { n: String(ready) })}
            </Button>
            {problems.length > 0 && <p className="mt-1.5 text-sm text-muted-foreground">{fill(t.stillProblems, { n: String(problems.length) })}</p>}
          </div>
        </section>
      )}
    </div>
  );
}
