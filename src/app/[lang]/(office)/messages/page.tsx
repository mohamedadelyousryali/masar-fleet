import { MessagesSquare } from "lucide-react";
import { PageHeader } from "@/components/organisms/page-header";
import { Inbox } from "@/components/messages/inbox";
import { ThreadList } from "@/components/messages/thread-list";
import { listThreads } from "@/db/queries/ops";
import { getDictionary, getLocale } from "@/i18n/dictionary";
import { NoAccess } from "@/components/molecules/no-access";
import { pageAccess } from "@/lib/auth/guard";

export default async function MessagesPage() {
  const gate = await pageAccess("messages", await getLocale());
  if (!gate) return <NoAccess />;
  const [t, locale, threads] = await Promise.all([getDictionary(), getLocale(), listThreads()]);
  return (
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader title={t.messages.title} />
      <Inbox open={false} list={<ThreadList threads={threads} locale={locale} t={t} />}>
        <div className="grid flex-1 place-items-center p-6 text-center">
          <div className="flex flex-col items-center gap-3 text-body text-tertiary">
            <span className="grid size-12 place-items-center rounded-full bg-neutral-subtle">
              <MessagesSquare className="icon-size-lg" />
            </span>
            <p className="max-w-56">{t.messages.pickHint}</p>
          </div>
        </div>
      </Inbox>
    </div>
  );
}
