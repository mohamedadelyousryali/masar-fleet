"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronsUpDown, Languages, LogOut, Monitor, Moon, Settings, Sun } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenuButton } from "@/components/ui/sidebar";
import type { Dictionary } from "@/i18n/dictionary";
import { LOCALE_COOKIE, type Locale } from "@/i18n/config";
import { applyTheme, isTheme, type Theme } from "@/lib/theme";
import { DemoMenu } from "./demo-controls";

const THEME_ICON = { light: Sun, dark: Moon, system: Monitor } as const;
const LANGUAGE_NAME: Record<Locale, string> = { ar: "العربية", en: "English" };

// The user's name at the bottom of the sidebar opens this menu: Language,
// Theme, Settings, Demo controls, Log out. Everyone has it; Arabic mirrors it.
export function NameMenu({
  locale,
  userName,
  roleLabel,
  labels,
  demoLabels,
  theme: initialTheme,
  onLogout,
}: {
  locale: Locale;
  userName: string;
  roleLabel: string;
  labels: Dictionary["nameMenu"];
  // Only when the demo controls are allowed (demo mode, admin).
  demoLabels?: Dictionary["demo"];
  // From the cookie, read on the server, so the first render already matches.
  theme: Theme;
  onLogout: () => Promise<void>;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [, start] = useTransition();

  const switchLanguage = (to: string) => {
    if (to === locale) return;
    document.cookie = `${LOCALE_COOKIE}=${to}; path=/; max-age=31536000`;
    // Same page, other language: swap only the first path segment.
    router.push(pathname.replace(/^\/(ar|en)/, `/${to}`) + window.location.search);
  };

  const ThemeIcon = THEME_ICON[theme];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<SidebarMenuButton size="lg" tooltip={userName} className="data-popup-open:bg-sidebar-accent" />}
        aria-label={labels.open}
      >
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-sidebar-primary text-sm font-medium text-sidebar-primary-foreground">
          {userName.trim().charAt(0)}
        </span>
        <span className="flex min-w-0 flex-col text-start">
          <span className="truncate text-sm font-medium">{userName}</span>
          <span className="truncate text-xs text-muted-foreground">{roleLabel}</span>
        </span>
        <ChevronsUpDown className="ms-auto size-4 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="truncate">{userName}</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <Languages />
            {labels.language}
            <span className="ms-auto text-xs text-muted-foreground">{LANGUAGE_NAME[locale]}</span>
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuRadioGroup value={locale} onValueChange={(v) => switchLanguage(String(v))}>
              {(["ar", "en"] as const).map((l) => (
                <DropdownMenuRadioItem key={l} value={l} lang={l} closeOnClick>
                  {LANGUAGE_NAME[l]}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <ThemeIcon />
            {labels.theme}
            <span className="ms-auto text-xs text-muted-foreground">{labels[theme]}</span>
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuRadioGroup
              value={theme}
              onValueChange={(v) => {
                if (!isTheme(v)) return;
                applyTheme(v);
                setTheme(v);
              }}
            >
              {(["light", "dark", "system"] as const).map((t) => {
                const Icon = THEME_ICON[t];
                return (
                  <DropdownMenuRadioItem key={t} value={t} closeOnClick>
                    <Icon />
                    {labels[t]}
                  </DropdownMenuRadioItem>
                );
              })}
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuItem render={<Link prefetch={false} href={`/${locale}/settings`} />}>
          <Settings />
          {labels.settings}
        </DropdownMenuItem>
        {demoLabels && <DemoMenu locale={locale} labels={demoLabels} />}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => start(() => onLogout())}>
          <LogOut />
          {labels.logout}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
