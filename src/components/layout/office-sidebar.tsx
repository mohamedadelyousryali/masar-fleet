"use client";

import { LogoMark } from "@/components/brand/logo";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Fuel,
  Gauge,
  House,
  Map,
  MessageSquare,
  Route,
  ShieldCheck,
  Siren,
  Truck,
  UserCog,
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
import type { Theme } from "@/lib/theme";
import { LinkPending } from "./link-pending";
import { NameMenu } from "./name-menu";

type NavKey = keyof Dictionary["nav"];
type NavItem = { key: Module; href: string; icon: LucideIcon };

// Grouped by what the user is doing, not by database table (IA, D3).
// One fixed order for everyone (MODULES in lib/auth/permissions.ts): a role
// only hides the items it can't open, never reorders them. Arabic mirrors it
// (sidebar on the right, RTL page).
// No prefetch: rendering every module up front used up the database pool
// (15 connections) and turned real clicks into 500s; each page has a skeleton.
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
      { key: "shipments", href: "shipments", icon: Route },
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
    ],
  },
  // Settings is no longer a sidebar item: it opens from the name menu.
  { group: "manage", items: [{ key: "users", href: "users", icon: UserCog }] },
];

export function OfficeSidebar({
  locale,
  labels,
  menuLabels,
  demoLabels,
  appName,
  userName,
  roleLabel,
  theme,
  home,
  modules,
  counts,
  onLogout,
}: {
  locale: Locale;
  labels: Dictionary["nav"];
  menuLabels: Dictionary["nameMenu"];
  demoLabels?: Dictionary["demo"];
  theme: Theme;
  appName: string;
  userName: string;
  roleLabel: string;
  // The role's landing page, and the modules it may open (from the server-side table).
  home: string;
  modules: Module[];
  // Open work per section: "what needs me" visible from anywhere.
  counts: { incidents: number; shipments: number; maintenance: number; compliance: number; fuel: number };
  onLogout: () => Promise<void>;
}) {
  const pathname = usePathname();
  const isAt = (href: string) => pathname === `/${locale}/${href}` || pathname.startsWith(`/${locale}/${href}/`);
  const groups = NAV.map(({ group, items }) => ({ group, items: items.filter((i) => modules.includes(i.key)) })).filter((g) => g.items.length);

  return (
    <Sidebar side={locale === "ar" ? "right" : "left"} collapsible="icon" variant="inset">
      {/* Inset shell: the sidebar sits on the backdrop, no lines; the page is the raised panel. */}
      <SidebarHeader className="h-11 shrink-0 justify-center py-0">
        <div className="flex items-center gap-2 px-2 text-sm font-semibold">
          <LogoMark className="size-6" />
          <span className="truncate group-data-[collapsible=icon]:hidden">{appName}</span>
        </div>
      </SidebarHeader>

      <SidebarContent>
        {/* Home first, for everyone: the role's own landing page. When Home is
            also a module in the list (Overview), that item lights up instead. */}
        <SidebarGroup className="pt-2 pb-0">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                className="h-7 text-[13px]"
                isActive={isAt(home) && !modules.includes(home as Module)}
                tooltip={labels.home}
                render={<Link href={`/${locale}/${home}`} prefetch={false} />}
              >
                <House />
                <span>{labels.home}</span>
                <LinkPending className="group-data-[collapsible=icon]:hidden" />
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
        {groups.map(({ group, items }) => (
          <SidebarGroup key={group} className="py-1">
            <SidebarGroupLabel className="h-7 text-[11px]">{labels[group]}</SidebarGroupLabel>
            <SidebarMenu>
              {items.map(({ key, href, icon: Icon }) => {
                const full = `/${locale}/${href}`;
                return (
                  <SidebarMenuItem key={key}>
                    <SidebarMenuButton
                      className="h-7 text-[13px]"
                      isActive={isAt(href)}
                      tooltip={labels[key]}
                      render={<Link href={full} prefetch={false} />}
                    >
                      <Icon />
                      <span>{labels[key]}</span>
                      <LinkPending className="group-data-[collapsible=icon]:hidden" />
                      {key in counts && counts[key as keyof typeof counts] > 0 && (
                        <span className="ms-auto min-w-4.5 rounded-full bg-danger px-1 text-center text-[10px] leading-4.5 font-medium text-danger-foreground tabular-nums group-data-[collapsible=icon]:hidden">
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
            <NameMenu locale={locale} userName={userName} roleLabel={roleLabel} labels={menuLabels} demoLabels={demoLabels} theme={theme} onLogout={onLogout} />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
