import { redirect } from "next/navigation";
import { OfficeSidebar } from "@/components/layout/office-sidebar";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { getDictionary, getLocale } from "@/i18n/dictionary";
import { getCurrentUser } from "@/lib/session";
import { logout } from "../actions";

export default async function OfficeLayout({ children }: LayoutProps<"/[lang]">) {
  const [t, locale, user] = await Promise.all([getDictionary(), getLocale(), getCurrentUser()]);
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
        onLogout={logout.bind(null, locale)}
      />
      <SidebarInset>
        <header className="flex h-12 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ms-1" />
          <span className="ms-auto rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">
            {t.app.simulated}
          </span>
        </header>
        <div className="flex-1 p-4 sm:p-6">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
