// Values in custom reports, formatted by unit (docs/ux/reports.md). Shared by
// the server (Excel/CSV sheets) and the chart component (axes, tooltips).
import type { Locale } from "@/i18n/config";
import type { ReportResult, Unit } from "@/domain/reports/builder";
import type { Cell } from "./xlsx";
import { formatDecimal, formatPct, formatSar } from "./money";

const intl = (l: Locale) => (l === "ar" ? "ar-SA" : "en-SA");

export type MeasureInfo = { key: string; label: string; unit: Unit; additive: boolean };

export function formatUnit(v: number | null | undefined, unit: Unit, l: Locale) {
  if (v == null || !Number.isFinite(v)) return "—";
  switch (unit) {
    case "sar":
      return formatSar(v, l);
    case "sarPerL":
      return formatSar(v, l, 2);
    case "pct":
      return formatPct(v, l);
    case "l100":
    case "t":
      return formatDecimal(v, l);
    case "h":
      return formatDecimal(v, l, v >= 100 ? 0 : 1);
    default:
      return new Intl.NumberFormat(intl(l), { maximumFractionDigits: 0 }).format(v);
  }
}

// Axis ticks: short ("12K", "35%"), no currency sign — the title names the unit.
export function formatTick(v: number, unit: Unit, l: Locale) {
  if (unit === "pct") return formatPct(v, l);
  return new Intl.NumberFormat(intl(l), { notation: "compact", maximumFractionDigits: unit === "sarPerL" ? 2 : 1 }).format(v);
}

// Raw numbers for files: rounded, never formatted, so Excel can add them up.
const raw = (v: number | null | undefined): Cell => (v == null || !Number.isFinite(v) ? null : Math.round(v * 100) / 100);

// The table behind a chart: what "Show data" shows and what Excel/CSV get.
// Without a split, one column per measure; with a split, one column per
// series (first measure) plus the row total.
export function resultTable(
  result: ReportResult,
  measures: MeasureInfo[],
  groupLabel: string,
  totalLabel: string,
): { head: string[]; rows: { label: string; cells: (number | null)[]; units: Unit[] }[]; total: (number | null)[] | null } {
  if (result.series) {
    const m = measures[0];
    const cols = result.series;
    const rows = result.rows.map((r) => ({
      label: r.l,
      cells: [...cols.map((s) => r.series[s.k] ?? null), r.values[m.key] ?? null],
      units: [...cols.map(() => m.unit), m.unit],
    }));
    const total = m.additive
      ? [...cols.map((_, i) => rows.reduce((a, r) => a + (r.cells[i] ?? 0), 0)), result.totals[m.key] ?? null]
      : [...cols.map(() => null), result.totals[m.key] ?? null];
    return { head: [groupLabel, ...cols.map((s) => s.l), `${totalLabel} · ${m.label}`], rows, total };
  }
  return {
    head: [groupLabel, ...measures.map((m) => m.label)],
    rows: result.rows.map((r) => ({ label: r.l, cells: measures.map((m) => r.values[m.key] ?? null), units: measures.map((m) => m.unit) })),
    total: measures.map((m) => result.totals[m.key] ?? null),
  };
}

export function resultSheet(
  name: string,
  result: ReportResult,
  measures: MeasureInfo[],
  groupLabel: string,
  totalLabel: string,
): { name: string; rows: Cell[][] } {
  const t = resultTable(result, measures, groupLabel, totalLabel);
  return {
    name,
    rows: [t.head, ...t.rows.map((r) => [r.label, ...r.cells.map(raw)]), ...(t.total ? [[totalLabel, ...t.total.map(raw)]] : [])],
  };
}
