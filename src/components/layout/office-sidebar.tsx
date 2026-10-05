"use client";

import { LogoMark } from "@/components/brand/logo";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  CalendarClock,
  Fuel,
  Gauge,
  House,
  Languages,
  LogOut,
  Map,
  MessageSquare,
  Route,
  Settings,
  ShieldCheck,
  Siren,
  Truck,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import type { Dictionary } from "@/i18n/dictionary";
import type { Locale } from "@/i18n/config";
import type { Module } from "@/lib/auth/permissions";
import { LinkPending } from "./link-pending";

type NavKey = keyof Dictionary["nav"];
type NavItem = { key: Module; href: string; icon: LucideIcon };

// Grouped by what the user is doing, not by database table (IA, D3).
// One fixed order for everyone (MODULES in lib/auth/permissions.ts): a role
// only hides the items it can't open, never reorders them. Arabic mirrors it
// (sidebar on the right, RTL page).
const NAV: { group: NavKey; items: NavItem[] }[] = [
  {
    group: "monitor",
    items: [
      { key: "overview", href: "overview", icon: Gauge },
      { key: "map", href: "map", icon: Map },
      { key: "incidents", href: "incidents", icon: Siren },
    ],
  },
  {
    group: "operate",
    items: [
      { key: "dispatch", href: "dispatch", icon: CalendarClock },
      { key: "trips", href: "trips", icon: Route },
      { key: "messages", href: "messages", icon: MessageSquare },
    ],
  },
  {
    group: "fleet",
    items: [
      { key: "vehicles", href: "vehicles", icon: Truck },
      { key: "drivers", href: "drivers", icon: Users },
    ],
  },
  {
    group: "maintain",
    items: [
      { key: "maintenance", href: "maintenance", icon: Wrench },
      { key: "fuel", href: "fuel", icon: Fuel },
      { key: "compliance", href: "compliance", icon: ShieldCheck },
    ],
  },
  {
    group: "analyze",
    items: [
      { key: "reports", href: "reports", icon: BarChart3 },
      { key: "settings", href: "settings", icon: Settings },
    ],
  },
];

export function OfficeSidebar({
  locale,
  labels,
  appName,
  userName,
  roleLabel,
  home,
  modules,
  counts,
  onLogout,
}: {
  locale: Locale;
  labels: Dictionary["nav"];
  appName: string;
  userName: string;
  roleLabel: string;
  // The role's landing page, and the modules it may open (from the server-side table).
  home: string;
  modules: Module[];
  // Open work per section: "what needs me" visible from anywhere.
  counts: { incidents: number; dispatch: number; maintenance: number; compliance: number };
  onLogout: () => Promise<void>;
}) {
  const pathname = usePathname();
  const otherLocale = locale === "ar" ? "en" : "ar";
  // Same page, other language: swap only the first path segment.
  const switchHref = pathname.replace(/^\/(ar|en)/, `/${otherLocale}`);
  const isAt = (href: string) => pathname === `/${locale}/${href}` || pathname.startsWith(`/${locale}/${href}/`);
  const groups = NAV.map(({ group, items }) => ({ group, items: items.filter((i) => modules.includes(i.key)) })).filter((g) => g.items.length);

  return (
    <Sidebar side={locale === "ar" ? "right" : "left"} collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center gap-2 px-2 py-1.5 font-semibold">
          <LogoMark className="size-7" />
          <span className="truncate group-data-[collapsible=icon]:hidden">{appName}</span>
        </div>
      </SidebarHeader>

      <SidebarContent>
        {/* Home first, for everyone: the role's own landing page. When Home is
            also a module in the list (Overview), that item lights up instead. */}
        <SidebarGroup className="pb-0">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                isActive={isAt(home) && !modules.includes(home as Module)}
                tooltip={labels.home}
                render={<Link href={`/${locale}/${home}`} />}
              >
                <House />
                <span>{labels.home}</span>
                <LinkPending className="group-data-[collapsible=icon]:hidden" />
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
        {groups.map(({ group, items }) => (
          <SidebarGroup key={group}>
            <SidebarGroupLabel>{labels[group]}</SidebarGroupLabel>
            <SidebarMenu>
              {items.map(({ key, href, icon: Icon }) => {
                const full = `/${locale}/${href}`;
                return (
                  <SidebarMenuItem key={key}>
                    <SidebarMenuButton
                      isActive={isAt(href)}
                      tooltip={labels[key]}
                      render={<Link href={full} />}
                    >
                      <Icon />
                      <span>{labels[key]}</span>
                      <LinkPending className="group-data-[collapsible=icon]:hidden" />
                      {key in counts && counts[key as keyof typeof counts] > 0 && (
                        <span className="ms-auto rounded-full bg-status-danger px-1.5 text-[11px] leading-5 font-medium text-white tabular-nums group-data-[collapsible=icon]:hidden">
                          {new Intl.NumberFormat(locale === "ar" ? "ar-SA" : "en").format(counts[key as keyof typeof counts])}
                        </span>
                      )}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip={labels.language}
              render={
                <Link
                  href={switchHref}
                  onClick={() => {
                    document.cookie = `NEXT_LOCALE=${otherLocale}; path=/; max-age=31536000`;
                  }}
                />
              }
            >
              <Languages />
              <span>{labels.language}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <form action={onLogout}>
              <SidebarMenuButton type="submit" tooltip={labels.logout} className="h-auto py-2">
                <LogOut />
                <span className="flex min-w-0 flex-col text-start">
                  <span className="truncate text-sm">{userName}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {roleLabel} · {labels.logout}
                  </span>
                </span>
              </SidebarMenuButton>
            </form>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
