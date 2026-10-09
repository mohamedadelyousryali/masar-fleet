"use client";

import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fill } from "@/i18n/fill";
import type { Locale } from "@/i18n/config";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

export type PaginationLabels = {
  rows: string;
  prev: string;
  next: string;
  // "Page {page}", read out for each page button.
  page: string;
  pagination: string;
};

// The one pagination bar for every list:
//   Rows [20 ⌄] ··············· 1–20 of 147  ‹ 1 2 … 8 ›
// It only shows state and reports clicks, so a page can keep its paging in
// the URL (<DataTable>) or in local state. On a phone the Rows label and the
// page numbers drop out; the size picker, the range and ‹ › stay.
export function Pagination({
  page,
  pages,
  size,
  sizes,
  summary,
  locale,
  labels,
  disabled,
  onPage,
  onSize,
  className,
}: {
  page: number;
  pages: number;
  size: number;
  sizes: readonly number[];
  // Already-formatted range text, e.g. "1–20 of 147".
  summary: string;
  locale: Locale;
  labels: PaginationLabels;
  disabled?: boolean;
  onPage: (page: number) => void;
  onSize: (size: number) => void;
  className?: string;
}) {
  const n = (x: number) => formatNumber(x, locale);

  return (
    <nav
      aria-label={labels.pagination}
      className={cn("flex items-center justify-between gap-3 text-[13px]", className)}
    >
      <label className="flex shrink-0 items-center gap-2 text-muted-foreground">
        <span className="hidden sm:inline">{labels.rows}</span>
        <span className="relative flex items-center">
          <select
            value={size}
            aria-label={labels.rows}
            onChange={(e) => onSize(Number(e.target.value))}
            className="h-8 appearance-none rounded-md border bg-transparent ps-2.5 pe-7 text-foreground tabular-nums hover:bg-muted/60 dark:bg-transparent"
          >
            {sizes.map((s) => (
              <option key={s} value={s}>
                {n(s)}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute end-2 size-3.5 text-muted-foreground" />
        </span>
      </label>

      <div className="flex min-w-0 items-center gap-1">
        <span className="me-2 truncate text-muted-foreground tabular-nums" aria-live="polite">
          {summary}
        </span>
        {pages > 1 && (
          <>
            <Button
              variant="ghost"
              size="icon"
              aria-label={labels.prev}
              disabled={page <= 1 || disabled}
              onClick={() => onPage(page - 1)}
              className="text-muted-foreground"
            >
              <ChevronLeft className="size-4 rtl:rotate-180" />
            </Button>
            <span className="hidden items-center gap-1 sm:flex">
              {pageList(page, pages).map((p, i) =>
                p === null ? (
                  <span key={`gap${i}`} aria-hidden className="w-6 text-center text-muted-foreground">
                    …
                  </span>
                ) : (
                  <button
                    key={p}
                    type="button"
                    aria-label={fill(labels.page, { page: n(p) })}
                    aria-current={p === page ? "page" : undefined}
                    disabled={disabled}
                    onClick={() => p !== page && onPage(p)}
                    className={cn(
                      "h-8 min-w-8 rounded-md border px-1.5 tabular-nums transition-colors disabled:pointer-events-none",
                      p === page
                        ? "border-border font-semibold text-foreground"
                        : "border-transparent text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    {n(p)}
                  </button>
                ),
              )}
            </span>
            <Button
              variant="ghost"
              size="icon"
              aria-label={labels.next}
              disabled={page >= pages || disabled}
              onClick={() => onPage(page + 1)}
              className="text-muted-foreground"
            >
              <ChevronRight className="size-4 rtl:rotate-180" />
            </Button>
          </>
        )}
      </div>
    </nav>
  );
}

// 1 2 … 8 · 1 … 4 5 6 … 12: the first and last pages, the current one ±1,
// and "…" for a gap. A gap of a single page shows that page instead, so the
// bar never holds more than seven items.
function pageList(page: number, pages: number): (number | null)[] {
  const keep = [...new Set([1, page - 1, page, page + 1, pages])]
    .filter((p) => p >= 1 && p <= pages)
    .sort((a, b) => a - b);
  const out: (number | null)[] = [];
  keep.forEach((p, i) => {
    const prev = keep[i - 1];
    if (prev !== undefined && p - prev === 2) out.push(prev + 1);
    else if (prev !== undefined && p - prev > 2) out.push(null);
    out.push(p);
  });
  return out;
}
