"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// `emptyLabel` names the no-choice option when it isn't "all" (e.g. a day filter defaulting to today).
export type ListFilter = { key: string; label: string; options: { value: string; label: string }[]; emptyLabel?: string };

type Labels = { search: string; all: string; prev: string; next: string; clear: string; noResults: string };

// Search box, filter dropdowns, a result count and pagination for a list page.
// Everything lives in the URL (?q=&status=&page=). While the next page of
// results loads, the current rows stay and dim, so the table doesn't jump.
export function ListShell({
  filters,
  summary,
  pageLabel,
  page,
  pages,
  empty,
  labels,
  actions,
  children,
}: {
  filters: ListFilter[];
  summary: string;
  pageLabel: string;
  page: number;
  pages: number;
  empty: boolean;
  labels: Labels;
  // Extra controls at the end of the same toolbar row (view toggle, buttons).
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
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
  const go = (changes: Record<string, string | null>, { keepPage = false, replace = false } = {}) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    // A new search or filter starts again from page 1.
    if (!keepPage) next.delete("page");
    const qs = next.toString();
    const href = qs ? `${pathname}?${qs}` : pathname;
    start(() => (replace ? router.replace(href, { scroll: false }) : router.push(href, { scroll: false })));
  };

  // Search as you type, 300 ms after the last key. Only when the text really
  // differs from the URL, so opening a link to page 3 doesn't reset to page 1.
  useEffect(() => {
    if (q.trim() === urlQ) return;
    const id = setTimeout(() => go({ q: q.trim() || null }, { replace: true }), 300);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, urlQ]);

  const active = !!params.get("q") || filters.some((f) => params.get(f.key));

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <label className="relative min-w-0 flex-1 basis-56 sm:max-w-xs">
          <span className="sr-only">{labels.search}</span>
          <Search className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={labels.search}
            className="h-9 w-full rounded-lg border bg-background ps-8 pe-3 text-sm"
          />
        </label>
        {filters.map((f) => (
          <label key={f.key} className="flex items-center">
            <span className="sr-only">{f.label}</span>
            <select
              value={params.get(f.key) ?? ""}
              onChange={(e) => go({ [f.key]: e.target.value || null })}
              className={cn("h-9 rounded-lg border bg-background px-2 text-sm", params.get(f.key) && "border-primary text-brand-text")}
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
        ))}
        {active && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setQ("");
              go(Object.fromEntries([["q", null], ...filters.map((f) => [f.key, null])]));
            }}
          >
            <X className="size-4" />
            {labels.clear}
          </Button>
        )}
        {actions ? (
          <>
            <p className="text-sm whitespace-nowrap text-muted-foreground tabular-nums" aria-live="polite">
              {summary}
            </p>
            <div className="ms-auto flex flex-wrap items-center gap-2">{actions}</div>
          </>
        ) : (
          <p className="ms-auto text-sm text-muted-foreground tabular-nums" aria-live="polite">
            {summary}
          </p>
        )}
      </div>

      {/* A thin bar and dimmed rows while the new results load. */}
      <div className={cn("relative transition-opacity", pending && "opacity-60")}>
        {pending && <div className="absolute inset-x-0 top-0 z-10 h-0.5 animate-pulse rounded-full bg-primary" />}
        {empty ? (
          <div className="rounded-xl border border-dashed py-16 text-center text-sm text-muted-foreground">{labels.noResults}</div>
        ) : (
          children
        )}
      </div>

      {pages > 1 && (
        <nav className="mt-3 flex items-center justify-end gap-2 text-sm">
          <span className="me-2 text-muted-foreground tabular-nums">{pageLabel}</span>
          <Button variant="outline" size="sm" disabled={page <= 1 || pending} onClick={() => go({ page: String(page - 1) }, { keepPage: true })}>
            <ChevronLeft className="size-4 rtl:rotate-180" />
            {labels.prev}
          </Button>
          <Button variant="outline" size="sm" disabled={page >= pages || pending} onClick={() => go({ page: String(page + 1) }, { keepPage: true })}>
            {labels.next}
            <ChevronRight className="size-4 rtl:rotate-180" />
          </Button>
        </nav>
      )}
    </div>
  );
}
