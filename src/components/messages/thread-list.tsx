import Link from "next/link";
import type { Dictionary } from "@/i18n/dictionary";
import type { Locale } from "@/i18n/config";
import type { listThreads } from "@/db/queries/ops";
import { formatAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

export function ThreadList({
  threads,
  activeId,
  locale,
  t,
}: {
  threads: Awaited<ReturnType<typeof listThreads>>;
  activeId?: string;
  locale: Locale;
  t: Dictionary;
}) {
  return (
    <ul className="divide-y overflow-y-auto rounded-xl border bg-card lg:max-h-[calc(100svh-12rem)]">
      {threads.map(({ driver: d, last, pendingAck }) => (
        <li key={d.id}>
          <Link prefetch={false}
            href={`/${locale}/messages/${d.id}`}
            className={cn("flex items-center gap-3 px-3 py-2.5 text-sm hover:bg-muted/50", d.id === activeId && "bg-muted")}
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{locale === "ar" ? d.nameAr : d.nameEn}</span>
              <span className="text-xs text-muted-foreground">
                {t.languages[d.language]}
                {last && ` · ${formatAgo(last.createdAt, locale)}`}
              </span>
            </span>
            {pendingAck > 0 && <span className="size-2 rounded-full bg-warning" aria-label={t.messages.awaitingAck} />}
          </Link>
        </li>
      ))}
    </ul>
  );
}
