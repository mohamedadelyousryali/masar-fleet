import { fill, type Dictionary } from "@/i18n/dictionary";
import type { Locale } from "@/i18n/config";
import { formatNumber } from "@/lib/format";

// Server-side strings for <ListShell>: its labels, "1–50 of 110" and "Page 1 of 3".
export function listText(t: Dictionary, locale: Locale, p: { page: number; pages: number; total: number; from: number; to: number }, searchHint: string) {
  const n = (x: number) => formatNumber(x, locale);
  return {
    labels: { ...t.list, search: searchHint },
    summary: fill(t.list.showing, { from: n(p.from), to: n(p.to), total: n(p.total) }),
    pageLabel: fill(t.list.pageOf, { page: n(p.page), pages: n(p.pages) }),
    page: p.page,
    pages: p.pages,
    empty: p.total === 0,
  };
}
