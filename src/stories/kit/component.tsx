import type { ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import { Input } from "@/components/atoms/input";
import { Switch } from "@/components/atoms/switch";
import { SelectMenu } from "@/components/molecules/select-menu";
import { cn } from "@/lib/utils";
import { FIGMA_FILE, Mono, Panel, Rich, TABLE_HEAD } from "./docs";
import { useT } from "./env";

// Building blocks for the component stories (docs/design-system/00-rules/components.md › 6).
// Every component story uses the same frame: ComponentPage (the header table
// Code · Doc · Figma · Status, then the story's sections), Stage (a surface
// to put specimens on) and Specimen (one example with its caption).

type L = { ar: string; en: string };
export type Level = "atoms" | "molecules" | "organisms";
/** beta: in code, not yet built or checked in Figma · stable: code, story, doc and Figma agree · deprecated: don't use in new screens. */
export type Status = "beta" | "stable" | "deprecated";

const REPO = "https://github.com/mohamedadelyousryali/masar-fleet/blob/main/";
const LEVEL_WORD: Record<Level, string> = { atoms: "Atoms", molecules: "Molecules", organisms: "Organisms" };
const STATUS: Record<Status, { label: L; className: string }> = {
  beta: { label: { ar: "Beta", en: "Beta" }, className: "bg-info-subtle text-info" },
  stable: { label: { ar: "Stable", en: "Stable" }, className: "bg-success-subtle text-success" },
  deprecated: { label: { ar: "Deprecated", en: "Deprecated" }, className: "bg-warning-subtle text-warning" },
};

function FileLink({ path }: { path: string }) {
  return (
    <a
      href={REPO + path}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1 rounded-xs text-brand outline-none hover:underline focus-visible:focus-ring"
    >
      <Mono>{path}</Mono>
      <ExternalLink className="icon-size-xs shrink-0 rtl:-scale-x-100" />
    </a>
  );
}

/**
 * The page frame of one component story: kicker, name, one sentence, then the
 * header table (Code · Doc · Figma · Status) from the component's doc.
 * figma: the component set's node URL, once it exists.
 */
export function ComponentPage({
  name,
  level,
  description,
  status,
  figma,
  children,
}: {
  name: string;
  level: Level;
  description: L;
  status: Status;
  figma?: string;
  children: ReactNode;
}) {
  const t = useT();
  const s = STATUS[status];
  return (
    <div className="min-h-screen bg-page text-default">
      <div className="mx-auto max-w-6xl px-4 pt-10 pb-20 tablet:px-8 laptop:px-12">
        <header className="border-b border-default pb-8">
          <div className="flex items-center gap-2 text-label text-brand">
            <span aria-hidden className="size-2 rounded-xs bg-brand-solid" />
            {t({ ar: `Components · ${LEVEL_WORD[level]}`, en: `Components · ${LEVEL_WORD[level]}` })}
          </div>
          <h1 className="mt-3 text-heading tablet:text-display">
            <Mono>{name}</Mono>
          </h1>
          <p className="mt-3 max-w-2xl text-body-large text-pretty text-secondary">
            <Rich s={t(description)} />
          </p>
          <Panel className="mt-6">
            <div className="overflow-x-auto">
              <table className="w-full text-body">
                <thead className={TABLE_HEAD}>
                  <tr>
                    <th className="px-3 py-2 text-start">Code</th>
                    <th className="px-3 py-2 text-start">Doc</th>
                    <th className="px-3 py-2 text-start">Figma</th>
                    <th className="px-3 py-2 text-start">Status</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-t border-subtle align-top">
                    <td className="px-3 py-2 whitespace-nowrap">
                      <FileLink path={`src/components/${level}/${name}.tsx`} />
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      <FileLink path={`docs/design-system/03-components/${level}/${name}.md`} />
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      {figma ? (
                        <a href={figma} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-xs text-brand outline-none hover:underline focus-visible:focus-ring">
                          {t({ ar: "Component set", en: "Component set" })}
                          <ExternalLink className="icon-size-xs shrink-0 rtl:-scale-x-100" />
                        </a>
                      ) : (
                        <a href={FIGMA_FILE} target="_blank" rel="noreferrer" className="rounded-xs text-tertiary outline-none hover:underline focus-visible:focus-ring">
                          {t({ ar: "لسه ماتعملش", en: "Not built yet" })}
                        </a>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <span className={cn("rounded-full px-2 py-0.5 text-label", s.className)}>{t(s.label)}</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Panel>
        </header>
        <div className="mt-10 space-y-12">{children}</div>
      </div>
    </div>
  );
}

/**
 * A surface to put specimens on. fill="brand" draws the brand solid fill with
 * on-brand text, to check a component that takes its parent's color.
 */
export function Stage({ fill = "surface", className, children }: { fill?: "surface" | "page" | "brand"; className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-end gap-8 rounded-xl p-6",
        fill === "surface" && "border border-default bg-surface text-default",
        fill === "page" && "border border-default bg-page text-default",
        fill === "brand" && "bg-brand-solid text-on-brand",
        className
      )}
    >
      {children}
    </div>
  );
}

/** One example with its caption under it: the prop values in Mono, an optional note. */
export function Specimen({ caption, note, children }: { caption: string; note?: L; children: ReactNode }) {
  const t = useT();
  return (
    <figure className="flex min-w-20 flex-col items-center gap-3">
      <div className="flex min-h-12 items-center justify-center">{children}</div>
      <figcaption className="flex flex-col items-center gap-0.5 text-center">
        <Mono className="text-label">{caption}</Mono>
        {note && <span className="text-caption opacity-80">{t(note)}</span>}
      </figcaption>
    </figure>
  );
}

/** One property in PropControls. disabled greys it out when another property makes it meaningless (iconOnly hides the label); nested indents a sub-property under the one that shows it (the icon picker under its switch). */
export type PropControl = { nested?: boolean } & (
  | { name: string; kind: "select"; options: readonly string[]; value: string; onChange: (v: string) => void; disabled?: boolean }
  | { name: string; kind: "boolean"; value: boolean; onChange: (v: boolean) => void; disabled?: boolean }
  | { name: string; kind: "text"; value: string; onChange: (v: string) => void; disabled?: boolean }
);

/** The component's properties on the page itself, like Figma's properties panel: one row each, the name then a dropdown, a switch or a text box. */
export function PropControls({ controls }: { controls: PropControl[] }) {
  return (
    <div dir="ltr" className="w-full shrink-0 rounded-xl border border-default bg-surface laptop:w-64">
      <div className="border-b border-default px-4 py-3 text-label font-medium">Properties</div>
      <div className="flex flex-col gap-1 p-2">
        {controls.map((c, i) => (
          <div key={`${i}-${c.name}`} className={cn("flex min-h-10 items-center justify-between gap-3 rounded-lg px-2", c.disabled && "text-disabled")}>
            <span className={cn("text-caption", c.nested && "ps-3 text-secondary")}>{c.nested ? `↳ ${c.name}` : c.name}</span>
            {c.kind === "select" && (
              <SelectMenu
                value={c.value}
                options={c.options.map((o) => ({ value: o, label: o }))}
                onChange={c.onChange}
                ariaLabel={c.name}
                disabled={c.disabled}
                className="w-28 justify-between"
              />
            )}
            {c.kind === "boolean" && <Switch size="sm" checked={c.value} disabled={c.disabled} onCheckedChange={c.onChange} aria-label={c.name} />}
            {c.kind === "text" && (
              <Input size="sm" value={c.value} disabled={c.disabled} onChange={(e) => c.onChange(e.target.value)} aria-label={c.name} className="w-28" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
