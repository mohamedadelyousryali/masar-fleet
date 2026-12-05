import Link from "next/link";
import { buttonVariants } from "@/components/atoms/button";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import { CheckCheck, Fuel } from "lucide-react";
import { PageHeader } from "@/components/organisms/page-header";
import { Composer } from "@/components/messages/composer";
import { Inbox } from "@/components/messages/inbox";
import { DriverAvatar, ThreadList } from "@/components/messages/thread-list";
import { getThread, listThreads } from "@/db/queries/ops";
import { MANUAL_TEMPLATES, isRtl, renderTemplate, type TemplateKey } from "@/domain/messages/templates";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { formatDate, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { NoAccess } from "@/components/molecules/no-access";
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

  // Oldest first, with a date line wherever the day changes.
  const dayKey = (d: Date) => formatDate(d, locale);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader title={driverName} parent={{ label: tm.title, href: `/${locale}/messages` }} />
      <Inbox open list={<ThreadList threads={threads} activeId={d.id} locale={locale} t={t} />}>
        <header className="flex items-center gap-3 border-b px-4 py-3">
          <DriverAvatar name={driverName} />
          <div className="min-w-0">
            <p className="truncate text-body-strong">{driverName}</p>
            <p className="text-caption text-tertiary">{t.languages[d.language]}</p>
          </div>
        </header>
        {/* column-reverse keeps the newest message in view without any script. */}
        <div className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto bg-neutral-subtle/30 px-4 py-4">
          <ol className="flex flex-col gap-2">
            {messages.length === 0 && <li className="py-10 text-center text-body text-tertiary">{tm.empty}</li>}
            {messages.map((m, i) => {
              const mine = !m.fromDriver;
              const office = m.templateKey ? renderTemplate(m.templateKey as TemplateKey, locale, m.params) : m.body;
              const theirs = m.templateKey ? renderTemplate(m.templateKey as TemplateKey, d.language, m.params) : null;
              const day = dayKey(m.createdAt);
              const newDay = i === 0 || dayKey(messages[i - 1].createdAt) !== day;
              return (
                <Fragment key={m.id}>
                  {newDay && (
                    <li className="my-2 self-center rounded-full bg-surface px-2.5 py-0.5 text-caption text-tertiary shadow-surface">{day}</li>
                  )}
                  <li
                    className={cn(
                      "max-w-[min(85%,32rem)] rounded-2xl px-3 py-2 text-body shadow-surface",
                      mine ? "self-end rounded-se-xs bg-brand-subtle" : "self-start rounded-ss-xs bg-surface",
                    )}
                  >
                    {/* A message about a fill links back to it on the Fuel page. */}
                    {m.params.txId && (
                      <Link prefetch={false}
                        href={`/${locale}/fuel?days=90&fill=${m.params.txId}`}
                        className={buttonVariants({ variant: "link", className: "mb-1 text-caption" })}
                      >
                        <Fuel className="icon-size-xs" />
                        {fill(tm.aboutFill, { date: formatDate(new Date(m.params.fillAt), locale) })}
                      </Link>
                    )}
                    <p className="leading-relaxed">{office}</p>
                    {/* Show the office exactly what the driver sees */}
                    {theirs && d.language !== locale && (
                      <p dir={isRtl(d.language) ? "rtl" : "ltr"} className="mt-1 border-t border-(--color-text-default)/10 pt-1 text-tertiary">
                        {theirs}
                      </p>
                    )}
                    <p className="mt-1 flex items-center justify-end gap-1 text-caption text-tertiary">
                      {!m.templateKey && m.body && <span>{tm.notTranslated} ·</span>}
                      {m.requiresAck &&
                        (m.acknowledgedAt ? (
                          <span className="inline-flex items-center gap-0.5 text-success">
                            <CheckCheck className="icon-size-sm" />
                            {tm.acked} ·
                          </span>
                        ) : (
                          <span className="text-warning">{tm.awaitingAck} ·</span>
                        ))}
                      <span className="tabular-nums">{formatTime(m.createdAt, locale)}</span>
                    </p>
                  </li>
                </Fragment>
              );
            })}
          </ol>
        </div>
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
      </Inbox>
    </div>
  );
}
