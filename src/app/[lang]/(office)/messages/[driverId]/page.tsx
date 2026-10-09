import Link from "next/link";
import { notFound } from "next/navigation";
import { Fuel } from "lucide-react";
import { PageHeader } from "@/components/fleet/page-header";
import { Composer } from "@/components/messages/composer";
import { ThreadList } from "@/components/messages/thread-list";
import { getThread, listThreads } from "@/db/queries/ops";
import { MANUAL_TEMPLATES, isRtl, renderTemplate, type TemplateKey } from "@/domain/messages/templates";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { formatDate, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { NoAccess } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";

export default async function ThreadPage({ params }: PageProps<"/[lang]/messages/[driverId]">) {
  const gate = await pageAccess("messages", await getLocale());
  if (!gate) return <NoAccess />;
  const { driverId } = await params;
  const [t, locale, threads, thread] = await Promise.all([getDictionary(), getLocale(), listThreads(), getThread(driverId)]);
  if (!thread) notFound();
  const { driver: d, messages } = thread;
  const tm = t.messages;
  const driverName = locale === "ar" ? d.nameAr : d.nameEn;

  return (
    <>
      <PageHeader title={driverName} parent={{ label: tm.title, href: `/${locale}/messages` }} />
      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <div className="hidden lg:block">
          <ThreadList threads={threads} activeId={d.id} locale={locale} t={t} />
        </div>
        <section className="flex flex-col rounded-xl border bg-card p-4">
          <header className="mb-4">
            <p className="font-medium">{driverName}</p>
            <p className="text-xs text-muted-foreground">{t.languages[d.language]}</p>
          </header>
          <ol className="flex flex-1 flex-col gap-3">
            {messages.length === 0 && <li className="text-sm text-muted-foreground">{tm.empty}</li>}
            {messages.map((m) => {
              const mine = !m.fromDriver;
              const office = m.templateKey ? renderTemplate(m.templateKey as TemplateKey, locale, m.params) : m.body;
              const theirs = m.templateKey ? renderTemplate(m.templateKey as TemplateKey, d.language, m.params) : null;
              return (
                <li key={m.id} className={cn("max-w-[80%] rounded-2xl px-3 py-2 text-sm", mine ? "self-end bg-brand-subtle" : "self-start bg-muted")}>
                  {/* A message about a fill links back to it on the Fuel page. */}
                  {m.params.txId && (
                    <Link prefetch={false}
                      href={`/${locale}/fuel?days=90&fill=${m.params.txId}`}
                      className="mb-1 inline-flex items-center gap-1 rounded bg-background/70 px-1.5 py-0.5 text-[11px] text-brand-text hover:underline"
                    >
                      <Fuel className="size-3" />
                      {fill(tm.aboutFill, { date: formatDate(new Date(m.params.fillAt), locale) })}
                    </Link>
                  )}
                  <p>{office}</p>
                  {/* Show the office exactly what the driver sees */}
                  {theirs && d.language !== locale && (
                    <p dir={isRtl(d.language) ? "rtl" : "ltr"} className="mt-1 border-t pt-1 text-muted-foreground">
                      {theirs}
                    </p>
                  )}
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {formatTime(m.createdAt, locale)}
                    {!m.templateKey && m.body && ` · ${tm.notTranslated}`}
                    {m.requiresAck && ` · ${m.acknowledgedAt ? `✓ ${tm.acked}` : tm.awaitingAck}`}
                  </p>
                </li>
              );
            })}
          </ol>
          <Composer
            driverId={d.id}
            templates={MANUAL_TEMPLATES.map((key) => ({
              key,
              label: t.templates[key],
              preview: renderTemplate(key, d.language, {}),
              rtl: isRtl(d.language),
            }))}
            labels={{
              templates: tm.templates,
              freeText: tm.freeText,
              placeholder: tm.freePlaceholder,
              send: tm.send,
              theyRead: fill(tm.theyRead, { name: driverName, lang: t.languages[d.language] }),
            }}
          />
        </section>
      </div>
    </>
  );
}
