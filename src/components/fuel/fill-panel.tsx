// The Fuel side panel (docs/ux/fuel.md, Panel): a flagged fill opened from
// the table. Two views, both in the URL: the details (why, the vehicle's
// record, what to do) and the conversation with the driver about this fill.
import Link from "next/link";
import { ArrowLeft, ExternalLink, X } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { StatusBadge } from "@/components/fleet/status-badge";
import { describeFlag } from "@/components/incidents/describe";
import type { FuelRow, fuelFillExtras } from "@/db/queries/ops";
import { fillQuestion } from "@/domain/fuel/ask";
import {
  isRtl,
  renderTemplate,
  type TemplateKey,
} from "@/domain/messages/templates";
import type { Locale } from "@/i18n/config";
import { fill, type Dictionary } from "@/i18n/dictionary";
import { formatDate, formatNumber, formatTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ExportButton, FillActions, FillComposer } from "./fill-panel-client";

type Extras = Awaited<ReturnType<typeof fuelFillExtras>>;
type Props = {
  row: FuelRow;
  extras: Extras;
  rows: FuelRow[];
  view: "details" | "chat";
  hrefs: { close: string; details: string; chat: string };
  canAct: boolean;
  t: Dictionary;
  locale: Locale;
};

// Fuel cost per km over a vehicle's fills: the distance between the first
// and last reading, and what was paid after the first (as the cards do).
function perKm(fills: { odometerKm: number; amountSar: number }[]) {
  if (fills.length < 2) return null;
  const sorted = fills.toSorted((a, b) => a.odometerKm - b.odometerKm);
  const km = sorted.at(-1)!.odometerKm - sorted[0].odometerKm;
  if (km <= 0) return null;
  return sorted.slice(1).reduce((a, r) => a + r.amountSar, 0) / km;
}

export function FillPanel(props: Props) {
  const { row, hrefs, t, locale } = props;
  const tp = t.fuel.panel;
  const name = row.driver
    ? locale === "ar"
      ? row.driver.nameAr
      : row.driver.nameEn
    : null;
  return (
    // The wrapper grows from 0 to the panel's width so the table eases aside;
    // the panel itself fades and slides in from its edge.
    <div className="contents lg:block lg:shrink-0 lg:overflow-hidden lg:ps-4 lg:motion-safe:animate-[panel-open_320ms_cubic-bezier(0.22,1,0.36,1)]">
      <aside
        aria-label={tp.reason}
        className="fixed inset-0 z-40 flex flex-col overflow-y-auto bg-background motion-safe:animate-[panel-in_320ms_cubic-bezier(0.22,1,0.36,1)] lg:static lg:z-auto lg:h-full lg:w-[420px] lg:rounded-xl lg:border"
      >
        {props.view === "chat" && name ? (
          <Chat {...props} name={name} />
        ) : (
          <Details {...props} name={name} />
        )}
        <Link
          href={hrefs.close}
          scroll={false}
          aria-label={tp.close}
          className={cn(
            buttonVariants({ size: "icon-sm", variant: "ghost" }),
            "absolute end-3 top-3 lg:hidden",
          )}
        >
          <X className="size-4" />
        </Link>
      </aside>
    </div>
  );
}

function Header({
  row,
  t,
  locale,
  name,
  hrefs,
}: Props & { name: string | null }) {
  const n = (x: number) => formatNumber(x, locale);
  const tp = t.fuel.panel;
  return (
    <header className="flex items-start justify-between gap-3 border-b p-4">
      <div className="min-w-0">
        <p className="font-semibold">
          <span dir="ltr" className="tabular-nums">
            {row.vehicle.plateNumber} {row.vehicle.plateLetters}
          </span>
          {name && <span className="text-muted-foreground"> · {name}</span>}
        </p>
        <p className="mt-1 text-sm text-muted-foreground tabular-nums">
          {formatDate(row.at, locale)} {formatTime(row.at, locale)} ·{" "}
          {fill(t.fuel.cards.liters, { n: n(Math.round(row.liters)) })} ·{" "}
          {fill(t.fuel.cards.sar, { n: n(Math.round(row.amountSar)) })}
        </p>
        <p className="mt-0.5 truncate text-sm text-muted-foreground">
          {locale === "ar" ? row.stationNameAr : row.stationNameEn}
        </p>
      </div>
      <Link
        href={hrefs.close}
        scroll={false}
        aria-label={tp.close}
        className={cn(
          buttonVariants({ size: "icon-sm", variant: "ghost" }),
          "hidden shrink-0 lg:inline-flex",
        )}
      >
        <X className="size-4" />
      </Link>
    </header>
  );
}

function StateBadge({ row, t }: { row: FuelRow; t: Dictionary }) {
  if (row.waiting)
    return <StatusBadge tone="info">{t.fuel.state.waitingReply}</StatusBadge>;
  if (row.attention)
    return <StatusBadge tone="warn">{t.fuel.state.attention}</StatusBadge>;
  return <StatusBadge tone="neutral">{t.fuel.state.reviewed}</StatusBadge>;
}

const section = "border-b p-4";
const heading = "mb-2 text-xs font-medium text-muted-foreground";

function Details(props: Props & { name: string | null }) {
  const { row, extras, rows, hrefs, canAct, t, locale, name } = props;
  const tp = t.fuel.panel;
  const n = (x: number) => formatNumber(x, locale);
  const money = (x: number) => formatNumber(Math.round(x * 100) / 100, locale);

  // The vehicle in the period, and its usual from the 90 days before.
  const mine = rows
    .filter((r) => r.vehicleId === row.vehicleId && r.inPeriod)
    .toSorted((a, b) => b.at.getTime() - a.at.getTime());
  const now = perKm(mine);
  const usual = perKm(extras.before);
  const pct =
    now !== null && usual ? Math.round(((now - usual) / usual) * 100) : null;
  const versus =
    now === null
      ? null
      : usual === null
        ? tp.noUsual
        : pct === 0
          ? tp.same
          : fill(pct! > 0 ? tp.above : tp.below, {
              pct: n(Math.abs(pct!)),
              n: money(usual),
            });

  const reasonText = (r: FuelRow) =>
    r.flags.map((f) => t.fuel.rules[f.kind]).join("، ");
  const stateText = (r: FuelRow) =>
    r.waiting
      ? t.fuel.state.waitingReply
      : r.attention
        ? t.fuel.state.attention
        : r.flags.length
          ? t.fuel.state.reviewed
          : "";
  const c = tp.exportCols;
  const sheet = [
    [
      c.date,
      c.time,
      c.station,
      c.liters,
      c.sar,
      c.odometer,
      c.reason,
      c.status,
    ],
    ...mine.map((r) => [
      formatDate(r.at, locale),
      formatTime(r.at, locale),
      locale === "ar" ? r.stationNameAr : r.stationNameEn,
      Math.round(r.liters),
      Math.round(r.amountSar * 100) / 100,
      r.odometerKm,
      reasonText(r),
      stateText(r),
    ]),
  ];

  const closed = !row.attention;
  const closedText =
    row.closeKind === "hand_off"
      ? tp.closedWo
      : row.closeReason
        ? fill(tp.closedAs, {
            reason: t.incidents.closeReasons[row.closeReason],
          })
        : tp.closed;
  const highUse = row.flags.some((f) => f.kind === "high_consumption");
  const woTitle = highUse
    ? tp.woHigh
    : fill(tp.woOther, {
        reason: row.flags[0] ? t.fuel.rules[row.flags[0].kind] : "",
      });

  return (
    <>
      <Header {...props} name={name} />

      <section className={section}>
        <div className="mb-2 flex items-center justify-between gap-2">
          <h3 className="text-xs font-medium text-muted-foreground">
            {tp.reason}
          </h3>
          <StateBadge row={row} t={t} />
        </div>
        <ul className="flex flex-col gap-1.5 text-sm">
          {row.flags.map((f) => (
            <li key={f.kind} className="flex gap-2">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-warning" />
              {describeFlag(f, t, locale)}
            </li>
          ))}
        </ul>
        {row.reply && (
          <p className="mt-3 rounded-lg bg-muted px-3 py-2 text-sm">
            {fill(tp.driverReply, { text: row.reply })}
          </p>
        )}
        {closed && (
          <p className="mt-3 text-sm text-muted-foreground">{closedText}</p>
        )}
        {row.check && (
          <Link
            href={`/${locale}/fuel/${row.check.incidentId}`}
            className="mt-3 inline-flex items-center gap-1 text-sm text-brand-text hover:underline"
          >
            {tp.openCheck}
            <ExternalLink className="size-3.5" />
          </Link>
        )}
      </section>

      {canAct && (
        <section className={section}>
          <FillActions
            txId={row.id}
            locale={locale}
            chatHref={hrefs.chat}
            canContact={!!row.driver}
            canClose={!closed && !!row.incidentId}
            woTitle={woTitle}
            labels={{
              contact: tp.contact,
              workOrder: tp.workOrder,
              notProblem: tp.notProblem,
              note: tp.note,
              notePlaceholder: tp.notePlaceholder,
              saveNote: tp.saveNote,
              whyNot: tp.whyNot,
              noteOptional: tp.noteOptional,
              closeIt: tp.closeIt,
              woTitle: tp.woTitle,
              woOpen: tp.woOpen,
              cancel: tp.cancel,
              reasons: t.incidents.closeReasons,
            }}
          />
          {!row.driver && (
            <p className="mt-2 text-xs text-muted-foreground">{tp.noDriver}</p>
          )}
        </section>
      )}

      {extras.notes.length > 0 && (
        <section className={section}>
          <h3 className={heading}>{tp.notes}</h3>
          <ul className="flex flex-col gap-2 text-sm">
            {extras.notes.map((x) => (
              <li key={x.id}>
                <p className="whitespace-pre-wrap">{x.note}</p>
                <p className="text-xs text-muted-foreground">
                  {(locale === "ar" ? x.nameAr : x.nameEn) ?? ""} ·{" "}
                  {formatDate(x.at, locale)} {formatTime(x.at, locale)}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="p-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h3 className="text-xs font-medium text-muted-foreground">
            {tp.record} · {fill(tp.fills, { n: n(mine.length) })}
          </h3>
          <ExportButton
            rows={sheet}
            rtl={locale === "ar"}
            fileName={`${tp.exportName}-${row.vehicle.plateNumber}`}
            label={tp.export}
          />
        </div>
        <p className="text-sm">
          {now === null ? tp.noKm : fill(tp.perKm, { n: money(now) })}
        </p>
        {versus && (
          <p
            className={cn(
              "text-xs",
              pct !== null && pct > 0
                ? "text-warning-text"
                : "text-muted-foreground",
            )}
          >
            {versus}
          </p>
        )}
        <ul className="mt-3 divide-y divide-border/50 text-sm">
          {mine.map((r) => (
            <li
              key={r.id}
              className={cn(
                "flex items-center gap-3 px-2 py-2",
                r.id === row.id && "rounded-md bg-muted",
              )}
            >
              <span className="w-24 shrink-0 tabular-nums">
                {formatDate(r.at, locale)}
              </span>
              <span className="w-14 shrink-0 text-end tabular-nums">
                {n(Math.round(r.liters))}
              </span>
              <span className="w-16 shrink-0 text-end tabular-nums">
                {n(Math.round(r.amountSar))}
              </span>
              <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
                {r.id === row.id ? tp.thisFill : reasonText(r)}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function Chat(props: Props & { name: string }) {
  const { row, extras, hrefs, canAct, t, locale, name } = props;
  const tp = t.fuel.panel;
  const tm = t.messages;
  const n = (x: number) => formatNumber(x, locale);
  const lang = extras.language ?? locale;
  // The draft is the reason's question, until the office has written once.
  const asked = extras.messages.some((m) => !m.fromDriver);
  const q = asked ? null : fillQuestion(row, row.flags);
  const draft = q ? renderTemplate(q.key, locale, q.params) : null;
  const preview =
    q && lang !== locale
      ? { text: renderTemplate(q.key, lang, q.params), rtl: isRtl(lang) }
      : null;

  return (
    <>
      <header className="flex items-center gap-2 border-b p-3">
        <Link
          href={hrefs.details}
          scroll={false}
          aria-label={tp.back}
          className={buttonVariants({ size: "icon-sm", variant: "ghost" })}
        >
          <ArrowLeft className="size-4 rtl:-scale-x-100" />
        </Link>
        <p className="min-w-0 flex-1 truncate font-medium">
          {fill(tp.chatTitle, { name })}
        </p>
        {row.driver && (
          <Link
            href={`/${locale}/messages/${row.driver.id}`}
            className="me-8 inline-flex shrink-0 items-center gap-1 text-xs text-brand-text hover:underline lg:me-0"
          >
            {tp.openInMessages}
            <ExternalLink className="size-3.5" />
          </Link>
        )}
      </header>

      {/* The fill this conversation is about, pinned on top. */}
      <div className="m-3 rounded-lg border bg-muted/40 p-3 text-sm">
        <p className="tabular-nums">
          <span dir="ltr">
            {row.vehicle.plateNumber} {row.vehicle.plateLetters}
          </span>{" "}
          · {formatDate(row.at, locale)} {formatTime(row.at, locale)}
        </p>
        <p className="text-muted-foreground tabular-nums">
          {locale === "ar" ? row.stationNameAr : row.stationNameEn} ·{" "}
          {fill(t.fuel.cards.liters, { n: n(Math.round(row.liters)) })} ·{" "}
          {fill(t.fuel.cards.sar, { n: n(Math.round(row.amountSar)) })}
        </p>
        <span className="mt-2 flex flex-wrap gap-1">
          {row.flags.map((f) => (
            <StatusBadge key={f.kind} tone="warn">
              {t.fuel.rules[f.kind]}
            </StatusBadge>
          ))}
        </span>
      </div>

      <ol className="flex flex-1 flex-col gap-3 px-3 pb-3">
        {extras.messages.length === 0 && (
          <li className="text-sm text-muted-foreground">{tp.chatEmpty}</li>
        )}
        {extras.messages.map((m) => {
          const office = m.templateKey
            ? renderTemplate(m.templateKey as TemplateKey, locale, m.params)
            : m.body;
          const theirs = m.templateKey
            ? renderTemplate(m.templateKey as TemplateKey, lang, m.params)
            : null;
          return (
            <li
              key={m.id}
              className={cn(
                "max-w-[85%] rounded-2xl px-3 py-2 text-sm",
                m.fromDriver
                  ? "self-start bg-muted"
                  : "self-end bg-brand-subtle",
              )}
            >
              <p className="whitespace-pre-wrap">{office}</p>
              {theirs && lang !== locale && (
                <p
                  dir={isRtl(lang) ? "rtl" : "ltr"}
                  className="mt-1 border-t pt-1 text-muted-foreground"
                >
                  {theirs}
                </p>
              )}
              <p className="mt-1 text-[11px] text-muted-foreground">
                {formatTime(m.createdAt, locale)}
                {!m.fromDriver &&
                  !m.templateKey &&
                  m.body &&
                  ` · ${tm.notTranslated}`}
              </p>
            </li>
          );
        })}
      </ol>

      {canAct && (
        <div className="sticky bottom-0 bg-background px-3 pb-3">
          <FillComposer
            key={draft ?? "free"}
            txId={row.id}
            draft={draft}
            preview={preview}
            labels={{
              placeholder: tm.freePlaceholder,
              send: tp.send,
              theyRead: fill(tp.theyRead, { name, lang: t.languages[lang] }),
              edited: tp.edited,
            }}
          />
        </div>
      )}
    </>
  );
}
