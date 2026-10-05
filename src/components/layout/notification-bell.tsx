"use client";

import { useState } from "react";
import { Bell, X } from "lucide-react";
import { openNotificationAction } from "@/server/actions";
import { Button } from "@/components/ui/button";
import { useAction } from "@/lib/use-action";

export type BellItem = { id: string; text: string; ago: string };

// In-app notifications (the bell in the header). Opening one marks it read
// and goes to the incident it is about.
export function NotificationBell({
  locale,
  items,
  labels,
}: {
  locale: string;
  items: BellItem[];
  labels: { title: string; empty: string };
}) {
  const [open, setOpen] = useState(false);
  const { pending, run } = useAction();
  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={labels.title}
        data-testid="bell"
        className="relative"
      >
        <Bell className="size-4" />
        {items.length > 0 && (
          <span className="absolute -end-0.5 -top-0.5 min-w-4 rounded-full bg-status-danger px-1 text-[10px] leading-4 font-medium text-white">
            {items.length}
          </span>
        )}
      </Button>
      {open && (
        <div className="absolute end-0 top-10 z-50 w-80 rounded-xl border bg-popover p-2 shadow-xl">
          <div className="flex items-center justify-between px-2 py-1">
            <p className="text-sm font-medium">{labels.title}</p>
            <button onClick={() => setOpen(false)} className="rounded p-0.5 hover:bg-muted" aria-label="close">
              <X className="size-4" />
            </button>
          </div>
          {items.length === 0 ? (
            <p className="px-2 py-3 text-sm text-muted-foreground">{labels.empty}</p>
          ) : (
            <ul className="flex flex-col" data-testid="bell-list">
              {items.map((n) => (
                <li key={n.id}>
                  <button
                    disabled={pending}
                    onClick={() => {
                      setOpen(false);
                      run(() => openNotificationAction(n.id, locale));
                    }}
                    className="w-full rounded-lg px-2 py-2 text-start text-sm hover:bg-muted"
                  >
                    <span className="block">{n.text}</span>
                    <span className="text-xs text-muted-foreground">{n.ago}</span>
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
