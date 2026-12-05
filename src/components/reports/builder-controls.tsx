"use client";

import { segmentClass, segmentedClass } from "@/components/atoms/segmented";
import { useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChartColumn, ChartBar, ChartLine, ChartPie, RotateCcw, Table2, X } from "lucide-react";
import { Button } from "@/components/atoms/button";
import { Spinner } from "@/components/atoms/spinner";
import { SelectMenu, fieldSelect } from "@/components/molecules/select-menu";
import {
  CHARTS,
  MAX_MEASURES,
  SORTS,
  SOURCES,
  SOURCE_DEFS,
  TOPS,
  canDonut,
  configToParams,
  isTimeDim,
  type ChartKind,
  type DimValue,
  type ReportConfig,
  type SourceKey,
} from "@/domain/reports/builder";
import type { ReportBuilderDictionary } from "@/i18n/report-builder-dictionary";
import { cn } from "@/lib/utils";

const CHART_ICONS: Record<ChartKind, typeof ChartColumn> = { bar: ChartColumn, hbar: ChartBar, line: ChartLine, donut: ChartPie, table: Table2 };
// Params that aren't the report itself: period, branch, the saved report.
const KEEP = ["range", "from", "to", "branch", "saved"];

// The builder's left column (docs/ux/reports.md, Flow 3). Every change
// rewrites the URL; the server reruns the report, so what you see is what
// Save and Download get.
export function BuilderControls({
  config,
  options,
  rb,
}: {
  config: ReportConfig;
  options: Record<string, DimValue[]>; // filter values for each dimension of this source
  rb: ReportBuilderDictionary;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const current = useSearchParams();
  const [pending, start] = useTransition();
  const [filterDim, setFilterDim] = useState("");
  const b = rb.builder;
  const def = SOURCE_DEFS[config.source];
  const dimName = (d: string) => rb.dims[d as keyof typeof rb.dims] ?? d;
  const measureName = (m: string) => rb.measures[m as keyof typeof rb.measures] ?? m;

  const go = (next: Partial<ReportConfig>) => {
    const c = { ...config, ...next };
    if (c.split === c.group) c.split = null;
    if (c.chart === "donut" && !canDonut(c)) c.chart = "bar";
    const q = configToParams(c);
    for (const k of KEEP) if (current.get(k)) q.set(k, current.get(k)!);
    start(() => router.replace(`${pathname}?${q}`, { scroll: false }));
  };

  const changeSource = (source: SourceKey) => {
    const d = SOURCE_DEFS[source];
    go({ source, group: d.start.group, measures: d.start.measures, split: null, filters: [], sort: "desc", top: 10, chart: isTimeDim(d.start.group) ? "line" : "bar" });
    setFilterDim("");
  };

  const freeMeasures = Object.keys(def.measures).filter((m) => !config.measures.includes(m));
  const filterDims = def.dims.filter((d) => !isTimeDim(d) && (options[d]?.length ?? 0) > 0);
  const donutOk = canDonut(config);

  return (
    <div className="space-y-5 text-body" data-testid="builder-controls">
      <Section label={b.source} hint={rb.sourceHints[config.source]}>
        <SelectMenu
          value={config.source}
          options={SOURCES.map((s) => ({ value: s, label: rb.sources[s] }))}
          onChange={(v) => changeSource(v as SourceKey)}
          ariaLabel={b.source}
          testId="b-source"
          className={fieldSelect}
        />
      </Section>

      <Section label={b.group}>
        <SelectMenu
          value={config.group}
          options={def.dims.map((d) => ({ value: d, label: dimName(d) }))}
          onChange={(v) => go({ group: v })}
          ariaLabel={b.group}
          testId="b-group"
          className={fieldSelect}
        />
      </Section>

      <Section label={b.measures} hint={b.measuresHint}>
        <ul className="space-y-1.5">
          {config.measures.map((m) => (
            <li key={m} className="flex items-center justify-between gap-2 rounded-lg border bg-neutral-subtle/40 px-2.5 py-1">
              <span>{measureName(m)}</span>
              {config.measures.length > 1 && (
                <Button
                  variant="ghost"
                  size="xs"
                  iconOnly
                  onClick={() => go({ measures: config.measures.filter((x) => x !== m) })}
                  aria-label={`${b.remove} ${measureName(m)}`}
                  className="text-tertiary hover:text-default"
                >
                  <X />
                </Button>
              )}
            </li>
          ))}
        </ul>
        {config.measures.length < MAX_MEASURES && freeMeasures.length > 0 && (
          <SelectMenu
            value=""
            options={[{ value: "", label: `+ ${b.addMeasure}` }, ...freeMeasures.map((m) => ({ value: m, label: measureName(m) }))]}
            onChange={(v) => v && go({ measures: [...config.measures, v] })}
            ariaLabel={b.addMeasure}
            testId="b-add-measure"
            className={cn(fieldSelect, "mt-1.5 text-tertiary")}
          />
        )}
      </Section>

      <Section label={b.split} hint={b.splitHint}>
        <SelectMenu
          value={config.split ?? ""}
          options={[
            { value: "", label: b.noSplit },
            ...def.dims.filter((d) => d !== config.group && !isTimeDim(d)).map((d) => ({ value: d, label: dimName(d) })),
          ]}
          onChange={(v) => go({ split: v || null })}
          ariaLabel={b.split}
          testId="b-split"
          className={fieldSelect}
        />
      </Section>

      <Section label={b.chart} hint={!donutOk ? b.donutHint : undefined}>
        <div className={cn(segmentedClass, "grid grid-cols-5")} role="radiogroup" aria-label={b.chart}>
          {CHARTS.map((k) => {
            const Icon = CHART_ICONS[k];
            const disabled = k === "donut" && !donutOk;
            return (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={config.chart === k}
                disabled={disabled}
                onClick={() => go({ chart: k })}
                title={rb.charts[k]}
                data-testid={`b-chart-${k}`}
                className={cn(segmentClass(config.chart === k), "justify-center")}
              >
                <Icon className={cn(k === "hbar" && "rtl:-scale-x-100")} />
                <span className="sr-only">{rb.charts[k]}</span>
              </button>
            );
          })}
        </div>
      </Section>

      <Section label={b.filters}>
        {config.filters.length > 0 && (
          <ul className="mb-1.5 flex flex-wrap gap-1.5">
            {config.filters.map((f, i) => (
              <li key={`${f.dim}:${f.value}`} className="inline-flex items-center gap-1 rounded-full border bg-neutral-subtle/40 py-0.5 ps-2.5 pe-1 text-caption">
                <span className="text-tertiary">{dimName(f.dim)}:</span>
                <span>{options[f.dim]?.find((o) => o.k === f.value)?.l ?? f.value}</span>
                <Button
                  variant="ghost"
                  size="xs"
                  iconOnly
                  onClick={() => go({ filters: config.filters.filter((_, j) => j !== i) })}
                  aria-label={b.remove}
                  className="rounded-full text-tertiary hover:text-default"
                >
                  <X />
                </Button>
              </li>
            ))}
          </ul>
        )}
        <div className="grid grid-cols-2 gap-1.5">
          <SelectMenu
            value={filterDim}
            options={[{ value: "", label: `+ ${b.addFilter}` }, ...filterDims.map((d) => ({ value: d, label: dimName(d) }))]}
            onChange={setFilterDim}
            ariaLabel={b.addFilter}
            testId="b-filter-dim"
            className={cn(fieldSelect, !filterDim && "text-tertiary")}
          />
          <SelectMenu
            value=""
            options={[{ value: "", label: b.anyValue }, ...(options[filterDim] ?? []).map((o) => ({ value: o.k, label: o.l }))]}
            disabled={!filterDim}
            onChange={(v) => {
              if (!v) return;
              go({ filters: [...config.filters.filter((f) => !(f.dim === filterDim && f.value === v)), { dim: filterDim, value: v }] });
              setFilterDim("");
            }}
            ariaLabel={b.anyValue}
            testId="b-filter-value"
            className={fieldSelect}
          />
        </div>
      </Section>

      <div className="grid grid-cols-2 gap-3">
        <Section label={b.sort} hint={isTimeDim(config.group) ? b.timeSorted : undefined}>
          <SelectMenu
            value={config.sort}
            options={SORTS.map((s) => ({ value: s, label: rb.sorts[s] }))}
            disabled={isTimeDim(config.group)}
            onChange={(v) => go({ sort: v as ReportConfig["sort"] })}
            ariaLabel={b.sort}
            className={fieldSelect}
          />
        </Section>
        <Section label={b.show}>
          <SelectMenu
            value={String(config.top)}
            options={TOPS.map((n) => ({ value: String(n), label: rb.tops[String(n) as keyof typeof rb.tops] }))}
            disabled={isTimeDim(config.group)}
            onChange={(v) => go({ top: Number(v) })}
            ariaLabel={b.show}
            testId="b-top"
            className={fieldSelect}
          />
        </Section>
      </div>

      <div className="flex items-center justify-between border-t pt-3">
        <Button type="button" size="sm" variant="ghost" onClick={() => changeSource(config.source)} leadingIcon={<RotateCcw />}>
          {b.reset}
        </Button>
        {pending && <Spinner tone="neutral" decorative />}
      </div>
    </div>
  );
}

function Section({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 text-label text-tertiary">{label}</p>
      {children}
      {hint && <p className="mt-1 text-caption text-tertiary">{hint}</p>}
    </div>
  );
}

