import Link from "next/link";
import type { Dictionary } from "@/i18n/dictionary";
import type { Locale } from "@/i18n/config";
import type { listThreads } from "@/db/queries/ops";
import { renderTemplate, type TemplateKey } from "@/domain/messages/templates";
import { formatAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

// The driver's initials on a soft brand circle; the list and the thread header share it.
export function DriverAvatar({ name, className }: { name: string; className?: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("");
  return (
    <span
      className={cn("grid size-9 shrink-0 place-items-center rounded-full bg-brand-subtle text-body-strong text-brand", className)}
      aria-hidden
    >
      {initials}
    </span>
  );
}

// One row per driver, latest conversation first: name and when, then the last
// message so the office sees what each thread is about without opening it.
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
    <ul className="min-h-0 flex-1 overflow-y-auto">
      {threads.map(({ driver: d, last, pendingAck }) => {
        const name = locale === "ar" ? d.nameAr : d.nameEn;
        const preview = last
          ? last.templateKey
            ? renderTemplate(last.templateKey as TemplateKey, locale, last.params)
            : last.body
          : t.languages[d.language];
        const active = d.id === activeId;
        return (
          <li key={d.id}>
            <Link
              prefetch={false}
              href={`/${locale}/messages/${d.id}`}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 border-b border-default/60 px-3 py-3 text-body transition-colors hover:bg-neutral-subtle/50",
                active && "bg-neutral-subtle hover:bg-neutral-subtle",
              )}
            >
              <DriverAvatar name={name} />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline gap-2">
                  <span className="min-w-0 flex-1 truncate font-medium">{name}</span>
                  {last && (
                    <span className="shrink-0 text-caption text-tertiary">{formatAgo(last.createdAt, locale)}</span>
                  )}
                </span>
                <span className="flex items-center gap-2">
                  <span className={cn("min-w-0 flex-1 truncate text-caption", last ? "text-tertiary" : "text-disabled")}>
                    {last?.fromDriver === false && `${t.messages.you}: `}
                    {preview}
                  </span>
                  {pendingAck > 0 && (
                    <span className="size-2 shrink-0 rounded-full bg-warning-solid" title={t.messages.awaitingAck} aria-label={t.messages.awaitingAck} />
                  )}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
