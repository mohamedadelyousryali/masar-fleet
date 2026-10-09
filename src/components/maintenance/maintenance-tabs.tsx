import Link from "next/link";
import type { MaintenanceDictionary } from "@/i18n/maintenance-dictionary";
import { cn } from "@/lib/utils";

export type MaintenanceTab = "active" | "history" | "schedule";

// Active (the board) · History · Service schedule.
export function MaintenanceTabs({ current, locale, mt, children }: { current: MaintenanceTab; locale: string; mt: MaintenanceDictionary; children?: React.ReactNode }) {
  const base = `/${locale}/maintenance`;
  const tabs: { key: MaintenanceTab; href: string }[] = [
    { key: "active", href: base },
    { key: "history", href: `${base}?tab=history` },
    { key: "schedule", href: `${base}/schedule` },
  ];
  return (
    <div className="mb-4 flex shrink-0 items-end gap-4 border-b">
    <nav className="flex gap-1" aria-label={mt.board.tabs.active}>
      {tabs.map((tab) => (
        <Link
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
        </Link>
      ))}
    </nav>
    {children}
    </div>
  );
}
