import { useState, type ReactNode } from "react";
import { Check, Copy, ExternalLink, FileCode2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useT } from "./env";

// Building blocks for the Foundations pages. They mirror the Figma page
// template (Kicker · Title · Description, then sections) and use only the
// app's semantic utilities, so the docs themselves follow theme, locale
// and screen width like the product does.

export const FIGMA_FILE = "https://www.figma.com/design/MxGb4AJrLqp2iw87yhY3Yt";

type L = { ar: string; en: string };

export function Page({
  kicker,
  title,
  description,
  collection,
  sources = [],
  children,
}: {
  kicker: L;
  title: L;
  description: L;
  /** Figma variables collection this page mirrors, with its modes. */
  collection?: { name: string; modes: string[] };
  sources?: string[];
  children: ReactNode;
}) {
  const t = useT();
  return (
    <div className="min-h-screen bg-page text-default">
      <div className="mx-auto max-w-6xl px-4 pt-10 pb-20 tablet:px-8 laptop:px-12">
        <header className="relative border-b border-default pb-8">
          <div className="flex items-center gap-2 text-label text-brand">
            <span aria-hidden className="size-2 rounded-xs bg-brand-solid" />
            {t(kicker)}
          </div>
          <h1 className="mt-3 text-heading text-balance tablet:text-display">{t(title)}</h1>
          <p className="mt-3 max-w-2xl text-body-large text-pretty text-secondary">
            <Rich s={t(description)} />
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-2 text-caption">
            {collection && (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-default bg-surface px-2 py-1">
                <span className="text-tertiary">{t({ ar: "مجموعة Figma", en: "Figma collection" })}</span>
                <span className="text-label">{collection.name}</span>
                <span className="text-tertiary">· {collection.modes.join(" · ")}</span>
              </span>
            )}
            {sources.map((s) => (
              <span key={s} className="inline-flex items-center gap-1.5 rounded-md border border-default bg-surface px-2 py-1 text-secondary">
                <FileCode2 className="icon-size-sm icon-tertiary" />
                <Mono>{s}</Mono>
              </span>
            ))}
            <a
              href={FIGMA_FILE}
              target="_blank"
              rel="noreferrer"
 className="inline-flex items-center gap-1.5 rounded-md border border-default bg-surface px-2 py-1 text-label text-brand outline-none hover:border-strong focus-visible:focus-ring"
            >
              {t({ ar: "افتح في Figma", en: "Open in Figma" })}
              <ExternalLink className="icon-size-sm rtl:-scale-x-100" />
            </a>
          </div>
        </header>
        <div className="mt-10 space-y-12">{children}</div>
      </div>
    </div>
  );
}

/** count: a number shown next to the title (how many tokens or icons the section holds). */
export function Section({ n, title, count, description, aside, children }: { n: string; title: L; count?: number; description?: L; aside?: ReactNode; children: ReactNode }) {
  const t = useT();
  return (
    <section>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="max-w-3xl">
          <h2 className="flex items-baseline gap-3 text-title">
            <span className="font-mono text-label text-tertiary tabular-nums">{n}</span>
            {/* dir=auto: a Latin title such as "9 tokens" keeps its order in RTL. */}
            <span dir="auto">
              <Rich s={t(title)} />
            </span>
            {count != null && <span className="rounded-full bg-neutral-subtle px-2 py-0.5 font-mono text-label text-secondary tabular-nums">{count}</span>}
          </h2>
          {description && (
            <p className="mt-1.5 text-body text-pretty text-tertiary">
              <Rich s={t(description)} />
            </p>
          )}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** Text with `code` in backticks: each code part is drawn as Mono, so a token
 *  name inside Arabic copy stays whole and left to right. */
export function Rich({ s }: { s: string }) {
  return <>{s.split(/`([^`]+)`/).map((x, i) => (i % 2 ? <Mono key={i}>{x}</Mono> : x))}</>;
}

/** Token names, hex and code: always LTR, isolated from the RTL text around it. */
export function Mono({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <code dir="ltr" className={cn("font-mono text-[0.92em] [text-align:match-parent] [unicode-bidi:isolate]", className)}>
      {children}
    </code>
  );
}

/** A token name you can click to copy. */
export function TokenName({ name, className }: { name: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      title="Copy"
      onClick={() => {
        void navigator.clipboard?.writeText(name).catch(() => {});
        setDone(true);
        setTimeout(() => setDone(false), 1200);
      }}
      className={cn(
 "group/token inline-flex max-w-full items-center gap-1 rounded-xs text-start font-medium text-default outline-none hover:text-brand focus-visible:focus-ring",
        className
      )}
    >
      <Mono className="truncate">{name}</Mono>
      {done ? <Check className="icon-size-xs shrink-0 icon-success" /> : <Copy className="icon-size-xs shrink-0 opacity-0 transition-opacity group-hover/token:opacity-60" />}
    </button>
  );
}

/** "Used for": the comment after the token in its CSS file, the same words as
 *  the doc. English in both locales, so the two never drift apart. */
export function UsedFor({ text }: { text?: string | null }) {
  const t = useT();
  if (!text) return <>{t({ ar: "مش مستخدم لسه", en: "Not used yet" })}</>;
  return <Rich s={text[0].toUpperCase() + text.slice(1)} />;
}

/** Section title for a token list: "9 tokens". */
export const tokensTitle = (n: number, word = "tokens") => ({ ar: `${n} ${word}`, en: `${n} ${word}` });

/** The one table head style every token table uses. */
export const TABLE_HEAD = "bg-neutral-subtle text-label text-tertiary";

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("overflow-hidden rounded-xl border border-default bg-surface", className)}>{children}</div>;
}

/** Readable ink for a swatch label, from the color's relative luminance. */
export const inkFor = (luminance: number | null | undefined) => (luminance != null && luminance > 0.36 ? "#13161b" : "#ffffff");

export function ContrastBadge({ ratio, min, advisory }: { ratio: number; min: number; advisory?: boolean }) {
  const t = useT();
  const pass = ratio >= min;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-label whitespace-nowrap tabular-nums",
        pass ? "bg-success-subtle text-success" : advisory ? "bg-neutral-subtle text-neutral" : "bg-danger-subtle text-danger"
      )}
    >
      <Mono>{ratio.toFixed(2)}</Mono>
      <span>{pass ? "AA" : advisory ? t({ ar: "إرشادي", en: "advisory" }) : t({ ar: "يفشل", en: "fails" })}</span>
    </span>
  );
}

export function Callout({ tone = "info", title, children }: { tone?: "info" | "warning"; title: ReactNode; children: ReactNode }) {
  return (
    <div
      className={cn(
        "rounded-xl border px-4 py-3 text-body",
        tone === "warning" ? "border-transparent bg-warning-subtle text-warning" : "border-transparent bg-info-subtle text-info"
      )}
    >
      <div className="text-body-strong">{typeof title === "string" ? <Rich s={title} /> : title}</div>
      <div className="mt-1 text-pretty opacity-90">{typeof children === "string" ? <Rich s={children} /> : children}</div>
    </div>
  );
}
