import Link from "next/link";
import type { MaintenanceDictionary } from "@/i18n/maintenance-dictionary";
import type { Locale } from "@/i18n/config";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

export type MaintenanceTab = "active" | "history" | "schedule";

// Active (the board) · Preventive (with how many services wait to be booked) · History.
export function MaintenanceTabs({ current, locale, mt, due }: { current: MaintenanceTab; locale: Locale; mt: MaintenanceDictionary; due: number }) {
  const base = `/${locale}/maintenance`;
  const tabs: { key: MaintenanceTab; href: string }[] = [
    { key: "active", href: base },
    { key: "schedule", href: `${base}/schedule` },
    { key: "history", href: `${base}?tab=history` },
  ];
  return (
    <div className="mb-4 flex shrink-0 items-end gap-4 border-b">
    <nav className="flex gap-1" aria-label={mt.board.tabs.active}>
      {tabs.map((tab) => (
        <Link prefetch={false}
          key={tab.key}
          href={tab.href}
          scroll={false}
          aria-current={current === tab.key ? "page" : undefined}
          className={cn(
            "-mb-px border-b-2 px-3 py-2 text-sm transition-colors",
            current === tab.key ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
          )}
          data-testid={`tab-${tab.key}`}
        >
          {mt.board.tabs[tab.key]}
          {tab.key === "schedule" && due > 0 && (
            <span className="ms-1.5 rounded-full bg-warning/20 px-1.5 text-xs font-medium text-warning-text tabular-nums">{formatNumber(due, locale)}</span>
          )}
        </Link>
      ))}
    </nav>
    </div>
  );
}
