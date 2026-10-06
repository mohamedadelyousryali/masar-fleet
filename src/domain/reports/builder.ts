// Custom reports (docs/ux/reports.md, "Report builder"). Pure: the query
// layer (db/queries/report-data.ts) turns each source into flat rows with
// their dimensions already labelled; this file filters, groups, ranks and
// adds them up. The Fuel…Incidents tabs run the same engine with fixed
// configs, so "Customize" opens exactly the chart that was on screen.

export const SOURCES = ["fuel", "checks", "work_orders", "shipments", "incidents"] as const;
export type SourceKey = (typeof SOURCES)[number];

export const CHARTS = ["bar", "hbar", "line", "donut", "table"] as const;
export type ChartKind = (typeof CHARTS)[number];

export const SORTS = ["desc", "asc", "name"] as const;
export type SortKind = (typeof SORTS)[number];

export const TOPS = [5, 10, 20, 0] as const; // 0 = all

export const TIME_DIMS = ["week", "month"] as const;
export const isTimeDim = (d: string) => (TIME_DIMS as readonly string[]).includes(d);

export type Unit = "count" | "sar" | "liters" | "pct" | "min" | "h" | "t" | "sarPerL" | "l100";

type Agg =
  | { kind: "count" }
  | { kind: "sum"; field: string }
  | { kind: "avg"; field: string }
  | { kind: "ratio"; num: string; den: string; scale: number };

export type MeasureDef = { unit: Unit; agg: Agg };

export type SourceDef = {
  dims: readonly string[];
  measures: Readonly<Record<string, MeasureDef>>;
  // What a new report from this source starts with.
  start: { group: string; measures: string[] };
};

const count: MeasureDef = { unit: "count", agg: { kind: "count" } };
const sum = (field: string, unit: Unit): MeasureDef => ({ unit, agg: { kind: "sum", field } });
const avg = (field: string, unit: Unit): MeasureDef => ({ unit, agg: { kind: "avg", field } });

export const SOURCE_DEFS: Record<SourceKey, SourceDef> = {
  fuel: {
    dims: ["vehicle", "vehicleType", "driver", "branch", "station", "week", "month"],
    measures: {
      fills: count,
      liters: sum("liters", "liters"),
      sar: sum("sar", "sar"),
      sarPerL: { unit: "sarPerL", agg: { kind: "ratio", num: "sar", den: "liters", scale: 1 } },
      // Only fills with a previous fill of the same vehicle have a distance.
      l100: { unit: "l100", agg: { kind: "ratio", num: "litersKm", den: "km", scale: 100 } },
    },
    start: { group: "week", measures: ["sar"] },
  },
  checks: {
    dims: ["verdict", "vehicle", "driver", "branch", "week", "month"],
    measures: { checks: count, fraud: sum("fraud", "count"), waiting: sum("waiting", "count") },
    start: { group: "verdict", measures: ["checks"] },
  },
  work_orders: {
    dims: ["vehicle", "vehicleType", "branch", "workshop", "status", "kind", "week", "month"],
    measures: {
      orders: count,
      completed: sum("completed", "count"),
      cost: sum("cost", "sar"),
      avgCost: avg("cost", "sar"),
      downtime: sum("downtimeH", "h"),
    },
    start: { group: "week", measures: ["orders"] },
  },
  shipments: {
    dims: ["customer", "branch", "driver", "vehicle", "status", "week", "month"],
    measures: {
      shipments: count,
      delivered: sum("delivered", "count"),
      failed: sum("failed", "count"),
      onTime: avg("onTime", "pct"),
      weight: sum("weightT", "t"),
    },
    start: { group: "week", measures: ["shipments"] },
  },
  incidents: {
    dims: ["type", "severity", "outcome", "branch", "vehicle", "week", "month"],
    measures: {
      incidents: count,
      mttr: avg("mttr", "min"),
      slaMet: avg("slaMet", "pct"),
      escalated: sum("escalated", "count"),
    },
    start: { group: "week", measures: ["incidents"] },
  },
};

export const additive = (m: MeasureDef) => m.agg.kind === "count" || m.agg.kind === "sum";

// One dimension value: a stable key, its label in the UI language, and, for
// fixed lists (status, severity…), its place in that list so colours and
// order never depend on this period's numbers.
export type DimValue = { k: string; l: string; o?: number };
export type ReportRow = { d: Record<string, DimValue>; v: Record<string, number | null> };
export type ReportData = { rows: ReportRow[]; buckets: Record<(typeof TIME_DIMS)[number], DimValue[]> };

export type ReportConfig = {
  source: SourceKey;
  group: string;
  measures: string[];
  split: string | null;
  chart: ChartKind;
  filters: { dim: string; value: string }[];
  sort: SortKind;
  top: number;
};

export const MAX_MEASURES = 3;
export const MAX_SERIES = 6;
export const OTHER = "__other";

type Params = Record<string, string | string[] | undefined>;
const one = (sp: Params, k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : Array.isArray(sp[k]) ? sp[k]![0] : "");
const many = (sp: Params, k: string) => (typeof sp[k] === "string" ? [sp[k] as string] : Array.isArray(sp[k]) ? (sp[k] as string[]) : []);

// Anything missing or wrong in the URL falls back to a working report.
export function parseConfig(sp: Params): ReportConfig {
  const source = (SOURCES as readonly string[]).includes(one(sp, "src")) ? (one(sp, "src") as SourceKey) : "shipments";
  const def = SOURCE_DEFS[source];
  const group = def.dims.includes(one(sp, "by")) ? one(sp, "by") : def.start.group;
  const measures = [...new Set(one(sp, "m").split(",").filter((m) => m in def.measures))].slice(0, MAX_MEASURES);
  const split = def.dims.includes(one(sp, "split")) && one(sp, "split") !== group ? one(sp, "split") : null;
  const chartAsked = one(sp, "chart");
  let chart: ChartKind = (CHARTS as readonly string[]).includes(chartAsked) ? (chartAsked as ChartKind) : isTimeDim(group) ? "line" : "bar";
  const ms = measures.length ? measures : def.start.measures;
  if (chart === "donut" && !canDonut({ source, measures: ms, split })) chart = "bar";
  const filters = many(sp, "f")
    .map((f) => {
      const i = f.indexOf(":");
      return { dim: f.slice(0, i), value: f.slice(i + 1) };
    })
    .filter((f) => def.dims.includes(f.dim) && f.value);
  const sort = (SORTS as readonly string[]).includes(one(sp, "sort")) ? (one(sp, "sort") as SortKind) : "desc";
  const topN = Number(one(sp, "top"));
  const top = (TOPS as readonly number[]).includes(topN) && one(sp, "top") !== "" ? topN : 10;
  return { source, group, measures: ms, split, chart, filters, sort, top };
}

export function configToParams(c: ReportConfig) {
  const p = new URLSearchParams({ src: c.source, by: c.group, m: c.measures.join(","), chart: c.chart });
  if (c.split) p.set("split", c.split);
  for (const f of c.filters) p.append("f", `${f.dim}:${f.value}`);
  if (c.sort !== "desc") p.set("sort", c.sort);
  if (c.top !== 10) p.set("top", String(c.top));
  return p;
}

export function canDonut(c: Pick<ReportConfig, "source" | "measures" | "split">) {
  return c.measures.length === 1 && !c.split && additive(SOURCE_DEFS[c.source].measures[c.measures[0]]);
}

function aggregate(rows: ReportRow[], m: MeasureDef): number | null {
  const a = m.agg;
  if (a.kind === "count") return rows.length;
  if (a.kind === "sum") return rows.reduce((s, r) => s + (r.v[a.field] ?? 0), 0);
  if (a.kind === "avg") {
    const xs = rows.map((r) => r.v[a.field]).filter((x): x is number => x != null);
    return xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null;
  }
  let num = 0;
  let den = 0;
  for (const r of rows) {
    if (r.v[a.num] == null || r.v[a.den] == null) continue;
    num += r.v[a.num]!;
    den += r.v[a.den]!;
  }
  return den > 0 ? (num / den) * a.scale : null;
}

export type ResultRow = {
  k: string;
  l: string;
  values: Record<string, number | null>;
  series: Record<string, number | null>; // split only: series key → value of the first measure
};
export type ReportResult = {
  rows: ResultRow[];
  series: DimValue[] | null;
  totals: Record<string, number | null>;
  matched: number; // input rows after filters
};

export function runReport(c: ReportConfig, data: ReportData, otherLabel: string): ReportResult {
  const def = SOURCE_DEFS[c.source];
  const rows = data.rows.filter((r) => c.filters.every((f) => r.d[f.dim]?.k === f.value));
  const measureDefs = c.measures.map((m) => [m, def.measures[m]] as const);
  const first = measureDefs[0][1];
  const values = (rs: ReportRow[]) => Object.fromEntries(measureDefs.map(([k, m]) => [k, aggregate(rs, m)]));

  // Group.
  const groups = new Map<string, { v: DimValue; rows: ReportRow[] }>();
  if (isTimeDim(c.group)) for (const b of data.buckets[c.group as "week" | "month"]) groups.set(b.k, { v: b, rows: [] });
  for (const r of rows) {
    const v = r.d[c.group];
    if (!v) continue;
    const g = groups.get(v.k) ?? groups.set(v.k, { v, rows: [] }).get(v.k)!;
    g.rows.push(r);
  }

  // Split: the biggest MAX_SERIES values become series, the rest is "Other".
  // Fixed lists keep their own order, so a series keeps its colour.
  let series: DimValue[] | null = null;
  let seriesOf: (r: ReportRow) => string = () => "";
  if (c.split) {
    const by = new Map<string, { v: DimValue; rows: ReportRow[] }>();
    for (const r of rows) {
      const v = r.d[c.split];
      if (!v) continue;
      (by.get(v.k) ?? by.set(v.k, { v, rows: [] }).get(v.k)!).rows.push(r);
    }
    const ranked = [...by.values()].sort((a, b) => (aggregate(b.rows, first) ?? -1) - (aggregate(a.rows, first) ?? -1));
    const kept = ranked.slice(0, MAX_SERIES);
    const fixed = kept.every((s) => s.v.o !== undefined);
    if (fixed) kept.sort((a, b) => a.v.o! - b.v.o!);
    series = kept.map((s) => s.v);
    if (ranked.length > MAX_SERIES) series.push({ k: OTHER, l: otherLabel });
    const keep = new Set(kept.map((s) => s.v.k));
    const split = c.split;
    seriesOf = (r) => (keep.has(r.d[split]?.k) ? r.d[split].k : OTHER);
  }

  const toRow = (k: string, l: string, rs: ReportRow[]): ResultRow => {
    const out: ResultRow = { k, l, values: values(rs), series: {} };
    if (series) for (const s of series) out.series[s.k] = aggregate(rs.filter((r) => seriesOf(r) === s.k), first);
    return out;
  };

  const all = [...groups.values()];
  let result: ResultRow[];
  if (isTimeDim(c.group)) {
    result = all.sort((a, b) => a.v.k.localeCompare(b.v.k)).map((g) => toRow(g.v.k, g.v.l, g.rows));
  } else {
    const mk = c.measures[0];
    const scored = all.map((g) => ({ g, row: toRow(g.v.k, g.v.l, g.rows) }));
    scored.sort((a, b) => (b.row.values[mk] ?? -Infinity) - (a.row.values[mk] ?? -Infinity));
    let kept = scored;
    let other: ResultRow | null = null;
    if (c.top > 0 && scored.length > c.top) {
      kept = scored.slice(0, c.top);
      other = toRow(OTHER, otherLabel, scored.slice(c.top).flatMap((s) => s.g.rows));
    }
    result = kept.map((s) => s.row);
    if (c.sort === "asc") result.reverse();
    if (c.sort === "name") {
      const fixed = kept.every((s) => s.g.v.o !== undefined);
      result = fixed
        ? kept.sort((a, b) => a.g.v.o! - b.g.v.o!).map((s) => s.row)
        : result.sort((a, b) => a.l.localeCompare(b.l));
    }
    if (other) result.push(other);
  }

  return { rows: result, series, totals: values(rows), matched: rows.length };
}

// The values a filter can take, from the data itself (most rows first).
export function dimOptions(data: ReportData, dim: string): DimValue[] {
  const seen = new Map<string, { v: DimValue; n: number }>();
  for (const r of data.rows) {
    const v = r.d[dim];
    if (!v) continue;
    const e = seen.get(v.k) ?? seen.set(v.k, { v, n: 0 }).get(v.k)!;
    e.n++;
  }
  const xs = [...seen.values()];
  if (isTimeDim(dim)) return xs.map((x) => x.v).sort((a, b) => a.k.localeCompare(b.k));
  if (xs.every((x) => x.v.o !== undefined)) return xs.map((x) => x.v).sort((a, b) => a.o! - b.o!);
  return xs.sort((a, b) => b.n - a.n).map((x) => x.v);
}
