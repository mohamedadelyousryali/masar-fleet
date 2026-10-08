"use client";

import { useEffect, useState, useTransition } from "react";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PAGE_SIZES } from "@/domain/list/query";
import type { Locale } from "@/i18n/config";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

// `emptyLabel` names the no-choice option when it isn't "all" (e.g. a day filter defaulting to today).
// A `toggle` filter is an on/off switch beside the dropdowns (?key=1 when on).
export type DataTableFilter =
  | { key: string; label: string; options: { value: string; label: string }[]; emptyLabel?: string; toggle?: never }
  | { key: string; label: string; toggle: true };

type Labels = {
  search: string;
  all: string;
  prev: string;
  next: string;
  clear: string;
  noResults: string;
  rows: string;
};

// The one layout for list tables:
//   toolbar   search · filters · clear ······ actions (view switch, buttons)
//   table     as tall as its rows, up to the space left; then only the rows
//             scroll and the header stays
//   footer    "1–20 of 114" ······ rows per page [20] | ‹ 1 2 3 ›
// Its parent must give it a height (a flex column with h-full). Everything
// lives in the URL (?q=&<filter>=&page=&size=). While the next page loads,
// the current rows stay and dim, so the table doesn't jump.
export function DataTable({
  filters,
  actions,
  summary,
  page,
  pages,
  size,
  empty,
  labels,
  classNames,
  children,
}: {
  filters: DataTableFilter[];
  actions?: React.ReactNode;
  summary: string;
  page: number;
  pages: number;
  size: number;
  empty: boolean;
  labels: Labels;
  // Optional per-page tweaks; the defaults above stay the shared look.
  classNames?: { toolbar?: string; box?: string; footer?: string };
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { lang } = useParams<{ lang: Locale }>();
  const n = (x: number) => formatNumber(x, lang);
  const [pending, start] = useTransition();
  const urlQ = params.get("q") ?? "";
  const [q, setQ] = useState(urlQ);
  // If the URL changes from outside (Back, a shared link), the box follows it.
  const [seenUrlQ, setSeenUrlQ] = useState(urlQ);
  if (urlQ !== seenUrlQ) {
    setSeenUrlQ(urlQ);
    if (q.trim() !== urlQ) setQ(urlQ);
  }

  // Filters and pages add a history entry, so Back steps through them; typing
  // in the search box replaces it, so Back isn't one step per letter.
  const go = (
    changes: Record<string, string | null>,
    { keepPage = false, replace = false } = {},
  ) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    if (!keepPage) next.delete("page");
    const qs = next.toString();
    const href = qs ? `${pathname}?${qs}` : pathname;
    start(() =>
      replace
        ? router.replace(href, { scroll: false })
        : router.push(href, { scroll: false }),
    );
  };

  // Search as you type, 300 ms after the last key.
  useEffect(() => {
    if (q.trim() === urlQ) return;
    const id = setTimeout(
      () => go({ q: q.trim() || null }, { replace: true }),
      300,
    );
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, urlQ]);

  const active = !!params.get("q") || filters.some((f) => params.get(f.key));
  const select = "h-8 rounded-md border bg-card px-2 text-[13px] shadow-xs dark:bg-muted/60 dark:shadow-none";

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className={cn("mb-3 flex flex-wrap items-center gap-2", classNames?.toolbar)}>
        <label className="relative min-w-0 flex-1 basis-56 sm:max-w-xs">
          <span className="sr-only">{labels.search}</span>
          <Search className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={labels.search}
            className="h-8 w-full rounded-md border border-transparent bg-card ps-8 pe-3 text-[13px] shadow-xs dark:bg-muted/60 dark:shadow-none"
          />
        </label>
        {filters.map((f) =>
          f.toggle ? (
            <button
              key={f.key}
              type="button"
              role="switch"
              aria-checked={params.get(f.key) === "1"}
              onClick={() => go({ [f.key]: params.get(f.key) === "1" ? null : "1" })}
              className={cn(
                select,
                "group inline-flex items-center gap-2 px-2.5",
                params.get(f.key) === "1" ? "border-primary text-brand-text" : "border-transparent",
              )}
            >
              <span className="relative h-4 w-7 rounded-full bg-muted-foreground/30 transition-colors group-aria-checked:bg-primary">
                <span className="absolute start-0.5 top-0.5 size-3 rounded-full bg-background shadow-xs transition-transform group-aria-checked:translate-x-3 rtl:group-aria-checked:-translate-x-3" />
              </span>
              {f.label}
            </button>
          ) : (
            <label key={f.key} className="flex items-center">
              <span className="sr-only">{f.label}</span>
              <select
                value={params.get(f.key) ?? ""}
                onChange={(e) => go({ [f.key]: e.target.value || null })}
                className={cn(select, params.get(f.key) ? "border-primary text-brand-text" : "border-transparent")}
              >
                <option value="">
                  {f.label}: {f.emptyLabel ?? labels.all}
                </option>
                {f.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          ),
        )}
        {active && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setQ("");
              go(
                Object.fromEntries([
                  ["q", null],
                  ...filters.map((f) => [f.key, null]),
                ]),
              );
            }}
          >
            <X className="size-4" />
            {labels.clear}
          </Button>
        )}
        {actions && (
          <div className="ms-auto flex flex-wrap items-center gap-2">
            {actions}
          </div>
        )}
      </div>

      {/* Only this box scrolls; the header row sticks to its top. */}
      <div
        className={cn(
          "relative min-h-0 shrink overflow-auto rounded-xl border border-transparent bg-card shadow-xs dark:border-border/60 dark:shadow-none transition-opacity",
          "[&_thead]:sticky [&_thead]:top-0 [&_thead]:z-10 [&_thead]:bg-muted",
          pending && "opacity-60",
          classNames?.box,
        )}
      >
        {pending && (
          <div className="absolute inset-x-0 top-0 z-20 h-0.5 animate-pulse bg-primary" />
        )}
        {empty ? (
          <div className="py-16 text-center text-sm text-muted-foreground">
            {labels.noResults}
          </div>
        ) : (
          children
        )}
      </div>

      <nav className={cn("mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm", classNames?.footer)}>
        <span className="text-muted-foreground tabular-nums" aria-live="polite">
          {summary}
        </span>
        {/* Rows per page sits right beside the pages it changes. */}
        <div className="ms-auto flex items-center gap-4">
          <label className="flex items-center gap-2 text-muted-foreground">
            {labels.rows}
            <select
              value={size}
              onChange={(e) =>
                go({ size: e.target.value === "20" ? null : e.target.value })
              }
              className={cn(select, "h-8 tabular-nums")}
            >
              {PAGE_SIZES.map((s) => (
                <option key={s} value={s}>
                  {n(s)}
                </option>
              ))}
            </select>
          </label>
          {pages > 1 && (
            <span className="flex items-center gap-1 border-s ps-4">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={labels.prev}
                disabled={page <= 1 || pending}
                onClick={() => go({ page: String(page - 1) }, { keepPage: true })}
              >
                <ChevronLeft className="size-4 rtl:rotate-180" />
              </Button>
              {pageList(page, pages).map((p, i) =>
                p === null ? (
                  <span key={`gap${i}`} className="px-1 text-muted-foreground">
                    …
                  </span>
                ) : (
                  <Button
                    key={p}
                    variant={p === page ? "outline" : "ghost"}
                    size="icon-sm"
                    aria-current={p === page ? "page" : undefined}
                    disabled={pending}
                    onClick={() =>
                      go({ page: p === 1 ? null : String(p) }, { keepPage: true })
                    }
                    className="tabular-nums"
                  >
                    {n(p)}
                  </Button>
                ),
              )}
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={labels.next}
                disabled={page >= pages || pending}
                onClick={() => go({ page: String(page + 1) }, { keepPage: true })}
              >
                <ChevronRight className="size-4 rtl:rotate-180" />
              </Button>
            </span>
          )}
        </div>
      </nav>
    </div>
  );
}

// 1 … 4 5 6 … 12: the first, the last and the pages around the current one.
function pageList(page: number, pages: number): (number | null)[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const around = [page - 1, page, page + 1].filter((p) => p > 1 && p < pages);
  const out: (number | null)[] = [1];
  if (around[0] > 2) out.push(null);
  out.push(...around);
  if (around[around.length - 1] < pages - 1) out.push(null);
  out.push(pages);
  return out;
}
