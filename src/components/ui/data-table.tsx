"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Pagination, type PaginationLabels } from "@/components/ui/pagination";
import { control, SelectMenu } from "@/components/ui/select-menu";
import { PAGE_SIZES } from "@/domain/list/query";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/utils";

// `emptyLabel` names the no-choice option when it isn't "all" (e.g. a day filter defaulting to today).
// A `toggle` filter is an on/off switch beside the dropdowns (?key=1 when on).
export type DataTableFilter =
  | { key: string; label: string; options: { value: string; label: string }[]; emptyLabel?: string; toggle?: never }
  | { key: string; label: string; toggle: true };

// The scrolling box around a list table (also used by lists that keep their
// state locally, like the Live map): only it scrolls, the header row sticks.
export const tableBox =
  "group/box relative min-h-0 shrink overflow-auto rounded-xl border border-border bg-card shadow-xs dark:shadow-none [&_thead]:sticky [&_thead]:top-0 [&_thead]:z-10 [&_thead]:bg-muted";

type Labels = PaginationLabels & {
  search: string;
  all: string;
  clear: string;
  noResults: string;
};

// The one layout for list tables:
//   toolbar   search · filters · tools · clear ······ actions (view switch, buttons)
//   table     as tall as its rows, up to the space left; then only the rows
//             scroll and the header stays
//   footer    <Pagination>: Rows [20] ······ 1–20 of 114  ‹ 1 2 … 6 ›
// Its parent must give it a height (a flex column with h-full). Everything
// lives in the URL (?q=&<filter>=&page=&size=). While the next page loads,
// the current rows stay and dim, so the table doesn't jump.
export function DataTable({
  filters,
  tools,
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
  // Extra controls beside the filters (e.g. chips).
  tools?: React.ReactNode;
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

  // Marks the box when it's scrolled sideways, so pinned columns can cast a
  // shadow only while something is hiding under them. scrollLeft is negative
  // in RTL, hence the abs.
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const mark = () => {
      const x = Math.abs(el.scrollLeft);
      el.toggleAttribute("data-scrolled", x > 0);
      el.toggleAttribute("data-more", x < el.scrollWidth - el.clientWidth - 1);
    };
    mark();
    el.addEventListener("scroll", mark, { passive: true });
    const ro = new ResizeObserver(mark);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => {
      el.removeEventListener("scroll", mark);
      ro.disconnect();
    };
  }, [empty]);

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
            className={cn(control, "w-full ps-8 pe-3 placeholder:text-muted-foreground")}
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
              className="group inline-flex h-7 items-center gap-1.5 rounded-lg px-1.5 text-xs font-medium text-foreground outline-none hover:text-foreground/80 focus-visible:ring-3 focus-visible:ring-ring/30 aria-checked:text-brand-text"
            >
              <span className="relative h-4 w-7 shrink-0 rounded-full bg-muted-foreground/45 transition-colors group-aria-checked:bg-primary">
                <span className="absolute start-0.5 top-0.5 size-3 rounded-full bg-white shadow-sm transition-transform group-aria-checked:translate-x-3 rtl:group-aria-checked:-translate-x-3" />
              </span>
              {f.label}
            </button>
          ) : (
            <SelectMenu
              key={f.key}
              label={f.label}
              value={params.get(f.key) ?? ""}
              active={!!params.get(f.key)}
              options={[{ value: "", label: f.emptyLabel ?? labels.all }, ...f.options]}
              onChange={(v) => go({ [f.key]: v || null })}
            />
          ),
        )}
        {tools}
        {active && (
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-foreground"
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
        ref={box}
        className={cn(
          tableBox,
          "transition-opacity",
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

      <Pagination
        page={page}
        pages={pages}
        size={size}
        sizes={PAGE_SIZES}
        summary={summary}
        locale={lang}
        labels={labels}
        disabled={pending}
        onPage={(p) => go({ page: p === 1 ? null : String(p) }, { keepPage: true })}
        onSize={(s) => go({ size: s === 20 ? null : String(s) })}
        className={cn("mt-3", classNames?.footer)}
      />
    </div>
  );
}

