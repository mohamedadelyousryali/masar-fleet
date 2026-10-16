import type { CSSProperties } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Search, SlidersHorizontal, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Mono, Page, Panel, Section } from "@/stories/kit/docs";
import { useT } from "@/stories/kit/env";
import { tokens } from "../tokens";

// Each sample sets the responsive variables inline from the generated values,
// so the three modes render side by side whatever the viewport is.
type Mode = "desktop" | "tablet" | "mobile";
const MODES: { mode: Mode; label: { ar: string; en: string } }[] = [
  { mode: "desktop", label: { ar: "Desktop · من 1024px", en: "Desktop · 1024px and up" } },
  { mode: "tablet", label: { ar: "Tablet · 768–1023px", en: "Tablet · 768–1023px" } },
  { mode: "mobile", label: { ar: "Mobile · أقل من 768px", en: "Mobile · below 768px" } },
];
const varsFor = (mode: Mode) => Object.fromEntries(tokens.responsive.map((d) => [d.name, d[mode].value])) as CSSProperties;

type Group = "breakpoint" | "control" | "surface" | "page" | "grid";
const ABOUT: Record<Group, { ar: string; en: string }> = {
  breakpoint: {
    ar: "النقط اللي الـ layout بيتغير عندها، بأسامي الأجهزة. الـ class prefix هو نفس الكلمة: ‎laptop:grid-cols-2‎. أقل من tablet يبقى موبايل.",
    en: "Where the layout changes, named after the device. The class prefix is the same word: laptop:grid-cols-2. Below tablet is a phone.",
  },
  control: {
    ar: "مقاسات الزراير والحقول والقوايم. الموبايل والتابلت بياخدوا مساحة لمس 44px.",
    en: "Sizes of buttons, inputs and selects. Mobile and Tablet get a 44px touch target.",
  },
  surface: {
    ar: "زوايا الكروت والـ panels.",
    en: "Corners of cards and panels.",
  },
  page: {
    ar: "إطار الصفحة: الـ padding حوالين المحتوى، والمسافة بين الأقسام، وأقصى عرض. الـ utility ‎layout-page‎ بتطبّقهم.",
    en: "The page frame: padding around the content, the gap between sections, the widest it gets. The layout-page utility applies them.",
  },
  grid: {
    ar: "الـ layout grid: 12 عمود على الـ desktop، و8 على التابلت، و4 على الموبايل. الـ gutter هو ‎--page-gap‎ والـ margin هو ‎--page-padding‎.",
    en: "The layout grid: 12 columns on desktop, 8 on tablet, 4 on mobile. The gutter is --page-gap and the margin --page-padding.",
  },
};
const inGroup = (g: Group) => tokens.responsive.filter((d) => d.name.startsWith(`--${g}-`));
const cap = (s: string | null | undefined) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : null);

/** Token | Desktop | Tablet | Mobile | Used for */
function ModeTable({ rows }: { rows: typeof tokens.responsive }) {
  const t = useT();
  return (
    <div className="overflow-x-auto rounded-xl border">
      <table className="w-full min-w-[40rem] text-start text-xs">
        <thead className="bg-neutral-subtle text-tertiary">
          <tr>
            {["Token", "Desktop", "Tablet", "Mobile", t({ ar: "بيُستخدم في", en: "Used for" })].map((c) => (
              <th key={c} className="px-3 py-2 text-start font-medium">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((d) => (
            <tr key={d.name} className="border-t">
              <td className="px-3 py-3 whitespace-nowrap">
                <Mono className="font-medium">{d.name}</Mono>
              </td>
              {(["desktop", "tablet", "mobile"] as const).map((m) => (
                <td key={m} className="px-3 py-3 whitespace-nowrap">
                  <Mono className={m !== "desktop" && d[m].overridden ? "font-semibold text-brand" : "text-tertiary"}>{d.name === "--grid-columns" ? d[m].px : `${d[m].px}px`}</Mono>
                </td>
              ))}
              <td className="px-3 py-3 text-tertiary">{cap(d.comment) ?? t({ ar: "مش مستخدم لسه", en: "Not used yet" })}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ControlSample({ mode }: { mode: Mode }) {
  const t = useT();
  return (
    <div style={varsFor(mode)} className="flex flex-col gap-3">
      <div className="flex items-center gap-(--control-gap)">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute start-(--control-padding-x) top-1/2 size-(--control-icon-size) -translate-y-1/2 icon-tertiary" />
          <Input placeholder={t({ ar: "ابحث عن مركبة", en: "Search vehicles" })} className="ps-[calc(var(--control-padding-x)+var(--control-icon-size)+var(--control-gap))]" />
        </div>
        <Button variant="outline" size="icon" className="size-(--control-height) rounded-(--control-border-radius)" aria-label={t({ ar: "تصفية", en: "Filter" })}>
          <SlidersHorizontal className="size-(--control-icon-size)" />
        </Button>
      </div>
      <div className="flex flex-wrap gap-(--control-gap)">
        <Button className="rounded-(--control-border-radius)">{t({ ar: "بدء الرحلة", en: "Start trip" })}</Button>
        <span className="flex size-(--control-touch-target) items-center justify-center rounded-(--control-border-radius) bg-brand-subtle icon-brand">
          <Truck className="size-(--control-icon-size)" />
        </span>
      </div>
    </div>
  );
}

function GridSample({ mode }: { mode: Mode }) {
  const v = varsFor(mode) as Record<string, string>;
  const cols = Number(v["--grid-columns"]);
  return (
    <div style={v as CSSProperties} className="rounded-lg bg-neutral-subtle p-(--page-padding)">
      <div className="grid gap-(--page-gap)" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {Array.from({ length: cols }, (_, i) => (
          <div key={i} className="h-16 rounded-xs bg-brand-subtle ring-thin ring-brand/30 ring-inset" />
        ))}
      </div>
    </div>
  );
}

function ResponsivePage({ group }: { group: Group }) {
  const t = useT();
  return (
    <Page
      kicker={{ ar: "الأسس · المستوى ٢ · Responsive", en: "Foundations · Tier 2 · Responsive" }}
      title={{ ar: group, en: group }}
      description={ABOUT[group]}
      collection={{ name: "Responsive", modes: ["Desktop", "Tablet", "Mobile"] }}
      sources={["src/styles/tokens/semantic/responsive.css", "docs/design-system/02-semantic/responsive.md"]}
    >
      {group === "breakpoint" ? (
        <Section n="01" title={{ ar: "tokens", en: "tokens" }} count={tokens.breakpoints.length}>
          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full min-w-[36rem] text-start text-xs">
              <thead className="bg-neutral-subtle text-tertiary">
                <tr>
                  {["Token", "Value", "Prefix", t({ ar: "الجهاز", en: "Device" })].map((c) => (
                    <th key={c} className="px-3 py-2 text-start font-medium">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tokens.breakpoints.map((b) => (
                  <tr key={b.token} className="border-t">
                    <td className="px-3 py-3">
                      <Mono className="font-medium">{b.token}</Mono>
                    </td>
                    <td className="px-3 py-3">
                      <Mono className="text-tertiary">
                        {b.value} · {b.px}px
                      </Mono>
                    </td>
                    <td className="px-3 py-3">
                      <Mono>{b.name}:</Mono>
                    </td>
                    <td className="px-3 py-3 text-tertiary">{b.name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      ) : (
        <>
          <Section n="01" title={{ ar: "tokens", en: "tokens" }} count={inGroup(group).length}>
            <ModeTable rows={inGroup(group)} />
          </Section>
          {(group === "control" || group === "grid") && (
            <Section n="02" title={{ ar: "عيّنة حيّة", en: "Live sample" }} description={{ ar: "نفس الـ components في التلات modes جنب بعض.", en: "The same components in the three modes, side by side." }}>
              <div className="grid gap-6 laptop:grid-cols-3">
                {MODES.map((m) => (
                  <Panel key={m.mode} className="flex flex-col">
                    <div className="border-b border-default bg-neutral-subtle px-4 py-2 text-xs font-semibold">{t(m.label)}</div>
                    <div className="p-4">{group === "control" ? <ControlSample mode={m.mode} /> : <GridSample mode={m.mode} />}</div>
                  </Panel>
                ))}
              </div>
            </Section>
          )}
          {group === "grid" && (
            <Section n="03" title={{ ar: "الـ layouts", en: "Layouts" }} description={{ ar: "الصفحات بتستخدم دول بدل ما تكتب أعمدتها.", en: "Pages use these instead of writing their own columns." }}>
              <ul className="space-y-1.5 text-sm">
                <li>
                  <Mono className="font-medium">layout-page</Mono> · {t({ ar: "إطار الصفحة: padding وأقصى عرض", en: "page frame: padding and max width" })}
                </li>
                <li>
                  <Mono className="font-medium">layout-grid</Mono> · {t({ ar: "الـ grid نفسه: 12 · 8 · 4 عمود", en: "the grid itself: 12 · 8 · 4 columns" })}
                </li>
                <li>
                  <Mono className="font-medium">layout-cards</Mono> · {t({ ar: "كروت: 1 ← 2 ← 4 (من desktop)", en: "cards: 1 → 2 → 4 (from desktop)" })}
                </li>
                <li>
                  <Mono className="font-medium">layout-split</Mono> · {t({ ar: "محتوى + panel عرضه ‎--grid-panel-width‎ (من laptop)", en: "content + a --grid-panel-width panel (from laptop)" })}
                </li>
                <li>
                  <Mono className="font-medium">layout-form</Mono> · {t({ ar: "فورم: 1 ← 2 (من tablet)", en: "form: 1 → 2 (from tablet)" })}
                </li>
              </ul>
            </Section>
          )}
        </>
      )}
    </Page>
  );
}

const meta = {
  title: "Foundations/Semantic/Responsive",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

// Story names = the Figma groups = the ### sections in 02-semantic/responsive.md.
export const Breakpoint: StoryObj = { name: "breakpoint", render: () => <ResponsivePage group="breakpoint" /> };
export const Control: StoryObj = { name: "control", render: () => <ResponsivePage group="control" /> };
export const Surface: StoryObj = { name: "surface", render: () => <ResponsivePage group="surface" /> };
export const PageGroup: StoryObj = { name: "page", render: () => <ResponsivePage group="page" /> };
export const Grid: StoryObj = { name: "grid", render: () => <ResponsivePage group="grid" /> };
