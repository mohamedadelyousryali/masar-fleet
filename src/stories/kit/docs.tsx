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
  sources,
  children,
}: {
  kicker: L;
  title: L;
  description: L;
  /** Figma variables collection this page mirrors, with its modes. */
  collection?: { name: string; modes: string[] };
  sources: string[];
  children: ReactNode;
}) {
  const t = useT();
  return (
    <div className="min-h-screen bg-canvas text-foreground">
      <div className="mx-auto max-w-6xl px-4 pt-10 pb-20 sm:px-8 lg:px-12">
        <header className="relative border-b border-border pb-8">
          <div className="flex items-center gap-2 text-xs font-medium text-brand-text">
            <span aria-hidden className="size-2 rounded-2xs bg-primary" />
            {t(kicker)}
          </div>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-balance sm:text-4xl">{t(title)}</h1>
          <p className="mt-3 max-w-2xl text-base text-pretty text-foreground-secondary">{t(description)}</p>
          <div className="mt-6 flex flex-wrap items-center gap-2 text-xs">
            {collection && (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2 py-1">
                <span className="text-muted-foreground">{t({ ar: "مجموعة Figma", en: "Figma collection" })}</span>
                <span className="font-medium">{collection.name}</span>
                <span className="text-muted-foreground">· {collection.modes.join(" · ")}</span>
              </span>
            )}
            {sources.map((s) => (
              <span key={s} className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2 py-1 text-foreground-secondary">
                <FileCode2 className="size-3.5 text-muted-foreground" />
                <Mono>{s}</Mono>
              </span>
            ))}
            <a
              href={FIGMA_FILE}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2 py-1 font-medium text-brand-text outline-none hover:border-border-strong focus-visible:ring-3 focus-visible:ring-ring/40"
            >
              {t({ ar: "افتح في Figma", en: "Open in Figma" })}
              <ExternalLink className="size-3.5 rtl:-scale-x-100" />
            </a>
          </div>
        </header>
        <div className="mt-10 space-y-14">{children}</div>
      </div>
    </div>
  );
}

export function Section({ n, title, description, aside, children }: { n: string; title: L; description?: L; aside?: ReactNode; children: ReactNode }) {
  const t = useT();
  return (
    <section>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="max-w-3xl">
          <h2 className="flex items-baseline gap-3 text-xl font-semibold">
            <span className="font-mono text-xs font-medium text-muted-foreground tabular-nums">{n}</span>
            {t(title)}
          </h2>
          {description && <p className="mt-1.5 text-sm text-pretty text-muted-foreground">{t(description)}</p>}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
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
        "group/token inline-flex max-w-full items-center gap-1 rounded-sm text-start font-medium text-foreground outline-none hover:text-brand-text focus-visible:ring-3 focus-visible:ring-ring/40",
        className
      )}
    >
      <Mono className="truncate">{name}</Mono>
      {done ? <Check className="size-3 shrink-0 text-success" /> : <Copy className="size-3 shrink-0 opacity-0 transition-opacity group-hover/token:opacity-60" />}
    </button>
  );
}

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("overflow-hidden rounded-xl border border-border bg-card", className)}>{children}</div>;
}

/** Readable ink for a swatch label, from the color's relative luminance. */
export const inkFor = (luminance: number | null | undefined) => (luminance != null && luminance > 0.36 ? "#13161b" : "#ffffff");

export function ContrastBadge({ ratio, min, advisory }: { ratio: number; min: number; advisory?: boolean }) {
  const t = useT();
  const pass = ratio >= min;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium whitespace-nowrap tabular-nums",
        pass ? "bg-success-subtle text-success-subtle-foreground" : advisory ? "bg-neutral-subtle text-neutral-subtle-foreground" : "bg-danger-subtle text-danger-subtle-foreground"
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
        "rounded-xl border px-4 py-3 text-sm",
        tone === "warning" ? "border-transparent bg-warning-subtle text-warning-subtle-foreground" : "border-transparent bg-info-subtle text-info-subtle-foreground"
      )}
    >
      <div className="font-semibold">{title}</div>
      <div className="mt-1 text-pretty opacity-90">{children}</div>
    </div>
  );
}
