"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Download,
  FileText,
  TriangleAlert,
  Upload,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { inputClass } from "@/components/settings/field";
import type { Dictionary } from "@/i18n/dictionary";
import { fill } from "@/i18n/fill";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { importShipmentsAction } from "@/server/actions";
import {
  IMPORT_FIELDS,
  REQUIRED_FIELDS,
  checkRows,
  matchColumns,
  parseCsv,
  rowsFrom,
  templateCsv,
  toCsv,
  type ImportContext,
  type ImportField,
  type Mapping,
  type RowError,
  type RowValues,
} from "@/domain/dispatch/import";

type T = Dictionary["shipments"]["import"];
type SerialContext = Omit<ImportContext, "now">;
type Row = { rowNumber: number; values: RowValues };

const saveFile = (name: string, text: string) => {
  const blob = new Blob(["﻿" + text], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
};

// The template is a small link at the top of the page, not a step.
export function TemplateLink({
  today,
  label,
}: {
  today: string;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={() => saveFile("shipments-template.csv", templateCsv(today))}
      className="inline-flex items-center gap-1.5 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
    >
      <Download className="size-4" />
      {label}
    </button>
  );
}

// Import shipments from a CSV (docs/ux/shipments.md, Flow 6): drop a file →
// columns match themselves (asked only when unsure) → fix the rows with
// problems → import the ready ones. Rows still with problems stay saved for
// later ("N rows from the last import weren't imported").
export function ImportWizard({
  ctx,
  locale,
  t,
  pending,
}: {
  ctx: SerialContext;
  locale: string;
  t: T;
  pending: { fileName: string; rows: Row[] } | null;
}) {
  const router = useRouter();
  const [file, setFile] = useState<{ name: string; table: string[][] } | null>(
    null,
  );
  const [mapping, setMapping] = useState<Mapping | null>(null);
  const [match, setMatch] = useState<ReturnType<typeof matchColumns> | null>(
    null,
  );
  const [showMapping, setShowMapping] = useState(false);
  const [rows, setRows] = useState<Row[] | null>(pending?.rows ?? null);
  const [over, setOver] = useState(false);
  const [result, setResult] = useState<{
    imported: number;
    failed: number;
    rows: { row: Row; errors: RowError[] }[];
  } | null>(null);
  const { pending: busy, run } = useAction();

  const context = useMemo(() => ({ ...ctx, now: new Date() }), [ctx]);
  const checked = useMemo(
    () =>
      rows
        ? checkRows(
            rows.map((r) => r.values),
            context,
          )
        : [],
    [rows, context],
  );
  const ready = checked.filter((r) => r.parsed).length;
  const problems = checked
    .map((r, i) => ({ ...r, i }))
    .filter((r) => !r.parsed);
  const fileName = file?.name ?? pending?.fileName ?? "import.csv";
  const message = (e: RowError) =>
    fill(t.errors[e.code], { field: t.fields[e.field] });

  const onFile = async (f: File) => {
    const table = parseCsv(await f.text());
    setFile({ name: f.name, table });
    setResult(null);
    if (table.length < 2) {
      setMapping(null);
      setMatch(null);
      setRows(null);
      return;
    }
    const m = matchColumns(table[0]);
    setMatch(m);
    setMapping(m.mapping);
    setShowMapping(false);
    setRows(
      rowsFrom(table, m.mapping).map((values, i) => ({
        rowNumber: i + 2,
        values,
      })),
    );
  };
  const remap = (field: ImportField, col: number) => {
    if (!file || !mapping) return;
    const m = { ...mapping, [field]: col };
    setMapping(m);
    setRows(
      rowsFrom(file.table, m).map((values, i) => ({
        rowNumber: i + 2,
        values,
      })),
    );
  };
  const setCell = (i: number, field: ImportField, value: string) =>
    setRows(
      (rs) =>
        rs &&
        rs.map((r, k) =>
          k === i ? { ...r, values: { ...r.values, [field]: value } } : r,
        ),
    );
  const downloadProblems = (list: { row: Row; errors: RowError[] }[]) =>
    saveFile(
      "shipments-not-imported.csv",
      toCsv([
        ["row", ...IMPORT_FIELDS, "problem"],
        ...list.map(({ row, errors }) => [
          String(row.rowNumber),
          ...IMPORT_FIELDS.map((f) => row.values[f]),
          errors.map(message).join("; "),
        ]),
      ]),
    );

  if (result)
    return (
      <div className="flex flex-col items-start gap-3 rounded-xl border bg-card p-6">
        <p
          className="flex items-center gap-2 text-lg font-semibold"
          data-import-result
        >
          <CheckCircle2 className="size-5 text-status-ok" />
          {fill(t.done, {
            imported: String(result.imported),
            failed: String(result.failed),
          })}
        </p>
        <div className="flex flex-wrap gap-2">
          {result.failed > 0 && (
            <>
              <Button
                onClick={() => {
                  // Back to just the rows that weren't imported (saved on the server).
                  setFile(null);
                  setMatch(null);
                  setRows(result.rows.map((r) => r.row));
                  setResult(null);
                }}
              >
                {t.fixNow}
              </Button>
              <Button
                variant="outline"
                onClick={() => downloadProblems(result.rows)}
              >
                <Download className="size-4" />
                {t.downloadCsv}
              </Button>
            </>
          )}
          <Link
            href={`/${locale}/shipments?f=needs`}
            className={buttonVariants({
              variant: result.failed ? "ghost" : "default",
            })}
          >
            {t.openList}
          </Link>
        </div>
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      {/* Upload: a large drop zone; once a file is in, just its name and Replace. */}
      {file ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card px-4 py-3 text-sm">
          <FileText className="size-4 text-muted-foreground" />
          <span className="font-medium">{file.name}</span>
          <span className="text-muted-foreground">
            {file.table.length < 2
              ? t.empty
              : fill(t.rows, { n: String(file.table.length - 1) })}
          </span>
          <label className="ms-auto cursor-pointer text-sm underline-offset-4 hover:underline">
            {t.replace}
            <input
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              onChange={(e) =>
                e.target.files?.[0] && void onFile(e.target.files[0])
              }
            />
          </label>
        </div>
      ) : !rows ? (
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
            over && "border-primary bg-brand-subtle",
          )}
        >
          <Upload className="size-8 text-muted-foreground" />
          <span className="text-base font-medium">{t.dropTitle}</span>
          <span className="text-sm text-muted-foreground">{t.dropHint}</span>
          <input
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            onChange={(e) =>
              e.target.files?.[0] && void onFile(e.target.files[0])
            }
          />
        </label>
      ) : (
        pending && (
          <p className="text-sm text-muted-foreground">
            {fill(t.pendingFrom, { file: pending.fileName })}
          </p>
        )
      )}

      {/* Columns match themselves; a person is asked only when unsure. */}
      {file && match && mapping && (
        <section className="rounded-xl border bg-card px-4 py-3 text-sm">
          {!(match.ambiguous.length || match.missing.length) && (
            <p className="flex items-center gap-2">
              <CheckCircle2 className="size-4 text-status-ok" />
              {fill(t.allMatched, { n: String(match.matched) })} ·
              <button
                type="button"
                className="underline-offset-4 hover:underline"
                onClick={() => setShowMapping((x) => !x)}
              >
                {showMapping ? t.hide : t.show}
              </button>
            </p>
          )}
          {(match.ambiguous.length > 0 || match.missing.length > 0) && (
            <p className="font-medium">{t.needMatch}</p>
          )}
          {(showMapping ||
            match.ambiguous.length > 0 ||
            match.missing.length > 0) && (
            <div className="mt-3 grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {IMPORT_FIELDS.filter(
                (f) =>
                  showMapping ||
                  match.ambiguous.includes(f) ||
                  match.missing.includes(f),
              ).map((f) => (
                <label key={f} className="flex flex-col gap-1">
                  <span className="font-medium">
                    {t.fields[f]}
                    {REQUIRED_FIELDS.includes(f) && (
                      <span className="ms-1 text-xs text-muted-foreground">
                        ({t.required})
                      </span>
                    )}
                  </span>
                  <select
                    data-field={f}
                    value={mapping[f]}
                    onChange={(e) => remap(f, Number(e.target.value))}
                    className={cn(
                      inputClass,
                      "px-2",
                      (mapping[f] < 0 && REQUIRED_FIELDS.includes(f)) ||
                        match.ambiguous.includes(f)
                        ? "border-status-warn"
                        : "",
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
          <p className="flex items-center gap-2 font-medium" data-ready>
            <CheckCircle2 className="size-4 text-status-ok" />
            {fill(t.ready, { n: String(ready) })}
          </p>

          {/* Only the rows with problems, fixable in place. */}
          {problems.length > 0 && (
            <>
              <h2 className="mt-4 font-semibold">{t.problemsTitle}</h2>
              <p className="text-xs text-muted-foreground">{t.fixHint}</p>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full min-w-[1100px] text-xs">
                  <thead className="border-b text-muted-foreground">
                    <tr className="[&>th]:px-1.5 [&>th]:py-1.5 [&>th]:text-start [&>th]:font-medium">
                      <th>{t.row}</th>
                      <th>{t.problem}</th>
                      {IMPORT_FIELDS.map((f) => (
                        <th key={f}>{t.fields[f]}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {problems.map((r) => (
                      <tr
                        key={rows[r.i].rowNumber}
                        data-row={rows[r.i].rowNumber}
                        className="bg-status-danger/5 align-top [&>td]:px-1.5 [&>td]:py-1"
                      >
                        <td className="tabular-nums">{rows[r.i].rowNumber}</td>
                        <td className="min-w-48">
                          <ul className="text-status-danger">
                            {r.errors.map((e, k) => (
                              <li key={k} className="flex gap-1">
                                <TriangleAlert className="mt-0.5 size-3 shrink-0" />
                                {message(e)}
                              </li>
                            ))}
                          </ul>
                        </td>
                        {IMPORT_FIELDS.map((f) => {
                          const hasError = r.errors.some((e) => e.field === f);
                          return (
                            <td key={f}>
                              <input
                                data-field={f}
                                value={r.values[f]}
                                onChange={(e) =>
                                  setCell(r.i, f, e.target.value)
                                }
                                aria-invalid={hasError}
                                className={cn(
                                  "h-7 w-full min-w-20 rounded border bg-background px-1.5",
                                  hasError && "border-status-danger",
                                )}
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
                  const failedRows = problems.map((p) => ({
                    row: rows[p.i],
                    errors: p.errors,
                  }));
                  const res = await importShipmentsAction(rows, fileName);
                  setResult({
                    imported: res.imported,
                    failed: res.failed,
                    rows: failedRows,
                  });
                  router.refresh();
                })
              }
            >
              {busy ? t.importing : fill(t.importN, { n: String(ready) })}
            </Button>
            {problems.length > 0 && (
              <p className="mt-1.5 text-sm text-muted-foreground">
                {fill(t.stillProblems, { n: String(problems.length) })}
              </p>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
