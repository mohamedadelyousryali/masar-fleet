"use client";

import { useState } from "react";
import { Bell, Smartphone, X } from "lucide-react";
import { markAllReadAction, openNotificationAction } from "@/server/actions";
import { Button } from "@/components/ui/button";
import { formatNumber } from "@/lib/format";
import { useAction } from "@/lib/use-action";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/utils";

export type BellItem = {
  id: string;
  incidentId: string;
  title: string; // "INC-1009 · Fuel anomaly"
  kind: string; // "Assigned to you"
  critical: boolean;
  push: boolean;
  ago: string;
  read: boolean;
};

// The in-app bell (docs/ux/incidents.md, "Notifications"). Opening one reads
// it and goes to the incident.
export function NotificationBell({
  locale,
  items,
  unread,
  labels,
}: {
  locale: string;
  items: BellItem[];
  unread: number;
  labels: { title: string; empty: string; markAll: string; push: string };
}) {
  const [open, setOpen] = useState(false);
  const { pending, run } = useAction();
  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={labels.title}
        data-testid="bell"
        className="relative"
      >
        <Bell />
        {unread > 0 && (
          <span className="absolute -end-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] leading-none font-semibold text-danger-foreground tabular-nums ring-2 ring-canvas">
            {unread > 99 ? `${formatNumber(99, locale as Locale)}+` : formatNumber(unread, locale as Locale)}
          </span>
        )}
      </Button>
      {open && (
        <div className="absolute end-0 top-10 z-50 w-80 max-w-[calc(100vw-2rem)] rounded-xl border bg-popover shadow-xl">
          <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
            <p className="text-sm font-medium">{labels.title}</p>
            <div className="flex items-center gap-1">
              {unread > 0 && (
                <Button variant="ghost" size="xs" disabled={pending} onClick={() => run(() => markAllReadAction())}>
                  {labels.markAll}
                </Button>
              )}
              <button onClick={() => setOpen(false)} className="rounded p-0.5 hover:bg-muted" aria-label="close">
                <X className="size-4" />
              </button>
            </div>
          </div>
          {items.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">{labels.empty}</p>
          ) : (
            <ul className="max-h-96 divide-y overflow-y-auto">
              {items.map((n) => (
                <li key={n.id}>
                  <button
                    disabled={pending}
                    onClick={() => run(() => openNotificationAction(n.incidentId, locale), { onDone: () => setOpen(false) })}
                    className={cn("flex w-full flex-col gap-0.5 px-3 py-2 text-start text-sm hover:bg-muted/60", !n.read && "bg-brand-subtle")}
                  >
                    <span className="flex items-center gap-1.5">
                      {!n.read && <span className="size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />}
                      <span className={cn("text-xs font-medium", n.critical ? "text-danger" : "text-muted-foreground")}>{n.kind}</span>
                      {n.push && <Smartphone className="size-3 text-muted-foreground" aria-label={labels.push} />}
                      <span className="ms-auto text-xs text-muted-foreground">{n.ago}</span>
                    </span>
                    <span>{n.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
