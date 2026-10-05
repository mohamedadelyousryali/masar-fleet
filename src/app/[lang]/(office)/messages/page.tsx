import { PageHeader } from "@/components/fleet/page-header";
import { ThreadList } from "@/components/messages/thread-list";
import { listThreads } from "@/db/queries/ops";
import { getDictionary, getLocale } from "@/i18n/dictionary";
import { NoAccess } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";

export default async function MessagesPage() {
  const gate = await pageAccess("messages", await getLocale());
  if (!gate) return <NoAccess />;
  const [t, locale, threads] = await Promise.all([getDictionary(), getLocale(), listThreads()]);
  return (
    <>
      <PageHeader title={t.messages.title} description={t.messages.subtitle} />
      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <ThreadList threads={threads} locale={locale} t={t} />
        <div className="hidden place-items-center rounded-xl border border-dashed text-sm text-muted-foreground lg:grid">
          {t.messages.pickDriver}
        </div>
      </div>
    </>
  );
}
