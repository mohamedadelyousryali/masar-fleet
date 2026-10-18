"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarCheck, MessageSquare, TriangleAlert, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { LinkPending } from "@/components/layout/link-pending";

// Thumb-reachable tabs. "Report" is always one tap away and always red; the
// active tab gets a filled pill so it still stands out when it's "Report".
export function BottomNav({ lang, labels }: { lang: string; labels: { today: string; report: string; messages: string; me: string } }) {
  const path = usePathname();
  const base = `/${lang}/driver`;
  const items = [
    { href: base, label: labels.today, icon: CalendarCheck },
    { href: `${base}/report`, label: labels.report, icon: TriangleAlert, danger: true },
    { href: `${base}/messages`, label: labels.messages, icon: MessageSquare },
    { href: `${base}/me`, label: labels.me, icon: User },
  ];
  return (
    <nav className="sticky bottom-0 grid grid-cols-4 border-t bg-surface">
      {items.map(({ href, label, icon: Icon, danger }) => {
        const active = path === href;
        return (
          <Link prefetch={false}
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex flex-col items-center gap-1 py-2 text-body",
              active ? "font-semibold text-brand" : "text-tertiary",
              danger && "text-danger"
            )}
          >
            <span className={cn("grid h-8 w-14 place-items-center rounded-full", active && (danger ? "bg-danger-subtle" : "bg-brand-subtle"))}>
              <Icon className={cn("icon-size-xl", danger && "fill-(--color-bg-danger-solid)/20")} />
            </span>
            <span className="flex items-center gap-1">
              {label}
              <LinkPending />
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
