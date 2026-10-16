"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

type Item = { href: string; label: string };

// Settings' left sub-nav: Account for everyone, Workspace for Admins only
// (the server decides which groups are passed in). On a phone it becomes a
// row of tabs above the page.
export function SettingsNav({ locale, groups }: { locale: string; groups: { label: string; items: Item[] }[] }) {
  const pathname = usePathname();
  return (
    <nav className="flex gap-6 overflow-x-auto tablet:flex-col tablet:gap-5 tablet:overflow-visible">
      {groups.map((g) => (
        <div key={g.label} className="flex shrink-0 flex-col gap-1">
          <p className="px-2 text-xs font-medium text-tertiary">{g.label}</p>
          <ul className="flex gap-1 tablet:flex-col">
            {g.items.map((i) => {
              const href = `/${locale}/settings/${i.href}`;
              const active = pathname === href;
              return (
                <li key={i.href}>
                  <Link prefetch={false}
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "block rounded-md px-2 py-1.5 text-sm whitespace-nowrap hover:bg-neutral-subtle",
                      active && "bg-neutral-subtle font-medium text-default"
                    )}
                  >
                    {i.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
