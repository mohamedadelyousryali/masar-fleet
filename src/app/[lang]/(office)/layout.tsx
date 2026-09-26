import { redirect } from "next/navigation";
import { OfficeSidebar } from "@/components/layout/office-sidebar";
import { DemoControls } from "@/components/layout/demo-controls";
import { LivePulse } from "@/components/layout/live-pulse";
import { SidebarAutoCollapse } from "@/components/layout/sidebar-auto-collapse";
import { AppToaster } from "@/components/layout/app-toaster";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { sidebarCounts } from "@/db/queries/ops";
import { getDictionary, getLocale } from "@/i18n/dictionary";
import { getCurrentUser } from "@/lib/session";
import { logout } from "../actions";

export default async function OfficeLayout({ children }: LayoutProps<"/[lang]">) {
  const [t, locale, user, counts] = await Promise.all([getDictionary(), getLocale(), getCurrentUser(), sidebarCounts()]);
  // No demo role picked yet → back to the landing page to pick one.
  if (!user) redirect(`/${locale}`);

  return (
    <SidebarProvider>
      <OfficeSidebar
        locale={locale}
        labels={t.nav}
        appName={t.app.name}
        userName={locale === "ar" ? user.nameAr : user.nameEn}
        roleLabel={t.roles[user.role]}
        counts={counts}
        onLogout={logout.bind(null, locale)}
      />
      {/* min-w-0: let wide tables scroll inside their card instead of stretching the page */}
      <SidebarInset className="min-w-0">
        <header className="flex h-12 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ms-1" />
          <span className="ms-auto hidden rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground sm:inline">
            {t.app.simulated}
          </span>
          <DemoControls locale={locale} labels={t.demo} />
        </header>
        <div className="flex-1 p-4 sm:p-6">{children}</div>
      </SidebarInset>
      <LivePulse />
      <SidebarAutoCollapse />
      <AppToaster rtl={locale === "ar"} />
    </SidebarProvider>
  );
}
