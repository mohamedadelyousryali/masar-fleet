import type { CSSProperties, ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Search, SlidersHorizontal, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Mono, Page, Panel, Section } from "@/stories/kit/docs";
import { useStoryEnv, useT } from "@/stories/kit/env";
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

type Group = "breakpoint" | "control" | "surface" | "grid";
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
  grid: {
    ar: "الـ layout grid: 12 عمود على الـ desktop، و8 على التابلت، و4 على الموبايل. الـ gutter هو ‎--grid-gutter‎ والـ margin هو ‎--grid-margin‎.",
    en: "The layout grid: 12 columns on desktop, 8 on tablet, 4 on mobile. The gutter is --grid-gutter and the margin --grid-margin.",
  },
};
const inGroup = (g: Group) => tokens.responsive.filter((d) => d.name.startsWith(`--${g}-`));
/** The token a value aliases (spacing-6), or the raw value (12). */
const aliasOf = (v: string) => v.match(/^var\(--([\w-]+)\)$/)?.[1] ?? v.trim();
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
                  <Mono className={m !== "desktop" && d[m].overridden ? "font-semibold text-brand" : "text-tertiary"}>
                    {aliasOf(d[m].value)}
                    {d.name === "--grid-columns" ? "" : ` · ${d[m].px}px`}
                  </Mono>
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

// ── Page layout drawings ──────────────────────────────────────────────────
// Each mode drawn at its Figma frame width (Desktop 1440 · Tablet 820 ·
// Mobile 390), in the real px of the tokens, so the drawing is the layout.
const px = (mode: Mode, name: string) => tokens.responsive.find((d) => d.name === name)?.[mode].px ?? 0;
const FRAME: Record<Mode, { w: number; h: number; sidebar: number; sidebarLabel: { ar: string; en: string } }> = {
  desktop: { w: 1440, h: 560, sidebar: 256, sidebarLabel: { ar: "sidebar مفتوح · 256", en: "open sidebar · 256" } },
  tablet: { w: 820, h: 560, sidebar: 64, sidebarLabel: { ar: "أيقونات · 64", en: "icon rail · 64" } },
  mobile: { w: 390, h: 560, sidebar: 0, sidebarLabel: { ar: "", en: "" } },
};
const INSET = 8; // the inset sidebar variant leaves 8px around the content area
const TOPBAR = 44; // the office top bar (h-11)
const FONT = 20; // label size in frame px: about 12px on screen at 0.6 scale
const TOP_ROW = 60; // height of one row of callout notes

/** A hand-drawn arrow: a slightly wobbly curve from the note to the target, with an open head. */
function arrowPath(fx: number, fy: number, tx: number, ty: number) {
  const bend = (tx - fx) * 0.5 + (tx >= fx ? -70 : 70);
  const c1x = fx + bend,
    c1y = fy + (ty - fy) * 0.15;
  const c2x = tx - (tx - fx) * 0.1,
    c2y = ty - (ty - fy) * 0.55;
  const a = Math.atan2(ty - c2y, tx - c2x);
  const head = (da: number) => `M ${tx} ${ty} L ${tx - 18 * Math.cos(a + da)} ${ty - 18 * Math.sin(a + da)}`;
  return { line: `M ${fx} ${fy} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${tx} ${ty}`, head: `${head(0.45)} ${head(-0.45)}` };
}

type Geo = { x0: number; y0: number; cw: number; margin: number; gutter: number; cols: number; col: number; gy: number };
function geometry(mode: Mode): Geo {
  const f = FRAME[mode];
  const inset = f.sidebar ? INSET : 0;
  const x0 = f.sidebar + inset;
  const cw = f.w - x0 - inset;
  const pad = px(mode, "--grid-margin");
  const margin = Math.max(pad, (cw - px(mode, "--grid-max-width")) / 2);
  const gutter = px(mode, "--grid-gutter");
  const cols = px(mode, "--grid-columns");
  const col = (cw - 2 * margin - (cols - 1) * gutter) / cols;
  return { x0, y0: inset, cw, margin, gutter, cols, col, gy: inset + TOPBAR + pad };
}

/** The office page in one mode: sidebar, top bar, and the grid in the content area. */
type Label = (x: number, y: number, text: string, anchor?: "start" | "middle", tone?: string) => ReactNode;
function PageFrame({ mode, children }: { mode: Mode; children?: (g: Geo, label: Label) => ReactNode }) {
  const callouts = !children;
  // Narrow frames (Mobile) stack the gutter note on a second row so the notes don't overlap.
  const narrow = FRAME[mode].w < 500;
  const TOP = callouts ? (narrow ? 3 : 2) * TOP_ROW : 0;
  const t = useT();
  const { dir } = useStoryEnv();
  const f = FRAME[mode];
  const g = geometry(mode);
  // Draw in LTR coordinates and mirror the whole frame in RTL; labels are counter-mirrored.
  const flip = dir === "rtl" ? `translate(${f.w} 0) scale(-1 1)` : undefined;
  const label: Label = (x, y, text, anchor = "middle", tone = "var(--color-text-secondary)") => (
    <text x={x} y={y} fontSize={FONT} fill={tone} textAnchor={anchor} fontFamily="var(--font-mono, monospace)" transform={flip ? `translate(${2 * x} 0) scale(-1 1)` : undefined}>
      {text}
    </text>
  );
  const colX = (i: number) => g.x0 + g.margin + i * (g.col + g.gutter);
  const bottom = f.h - g.y0;
  return (
    <svg viewBox={`0 0 ${f.w} ${f.h + TOP}`} style={{ width: f.w * 0.6, maxWidth: "100%" }} className="block h-auto" role="img" aria-label={`${mode} page layout`}>
      <g transform={`translate(0 ${TOP})`}>
        <g transform={flip}>
          <rect width={f.w} height={f.h} rx={16} fill="var(--color-bg-sunken)" />
          {f.sidebar > 0 && label(f.sidebar / 2, f.h / 2, t(f.sidebarLabel))}
          {f.sidebar > 0 && label(f.sidebar / 2, f.h / 2 + FONT * 1.4, t({ ar: "برّه الـ grid", en: "outside the grid" }), "middle", "var(--color-text-tertiary)")}
          {/* content area */}
          <rect x={g.x0} y={g.y0} width={g.cw} height={f.h - 2 * g.y0} rx={12} fill="var(--color-bg-page)" stroke="var(--color-border-default)" />
          <rect x={g.x0} y={g.y0} width={g.cw} height={TOPBAR} rx={12} fill="var(--color-bg-surface)" />
          <line x1={g.x0} x2={g.x0 + g.cw} y1={g.y0 + TOPBAR} y2={g.y0 + TOPBAR} stroke="var(--color-border-default)" />
          {label(g.x0 + g.cw / 2, g.y0 + TOPBAR / 2 + FONT / 3, t({ ar: "top bar · 44", en: "top bar · 44" }), "middle", "var(--color-text-tertiary)")}
          {/* margins */}
          <rect x={g.x0} y={g.y0 + TOPBAR} width={g.margin} height={bottom - g.y0 - TOPBAR} fill="var(--color-bg-warning-subtle)" />
          <rect x={g.x0 + g.cw - g.margin} y={g.y0 + TOPBAR} width={g.margin} height={bottom - g.y0 - TOPBAR} fill="var(--color-bg-warning-subtle)" />
          {/* columns (the gaps between them are the gutters) */}
          {Array.from({ length: g.cols }, (_, i) => (
            <rect key={i} x={colX(i)} y={g.gy} width={g.col} height={bottom - g.gy - (g.y0 ? 16 : 16)} fill="var(--color-bg-danger-subtle)" opacity={0.9} />
          ))}
          {children?.(g, label)}
        </g>
      </g>
      {callouts && (
        <g transform={flip}>
          {[
            { lx: g.x0 + g.margin + 70, row: 0, tx: g.x0 + g.margin / 2, ty: TOP + g.gy + 60, name: `margin ${g.margin}`, token: "grid/margin", tone: "var(--color-text-warning)" },
            { lx: g.x0 + g.cw / 2, row: narrow ? 1 : 0, tx: colX(Math.floor(g.cols / 2) - 1) + g.col + g.gutter / 2, ty: TOP + g.gy + 120, name: `gutter ${g.gutter}`, token: "grid/gutter", tone: "var(--color-text-default)" },
            { lx: g.x0 + g.cw - g.margin - 70, row: 0, tx: colX(g.cols - 1) + g.col / 2, ty: TOP + g.gy + 40, name: `${g.cols} columns`, token: "grid/columns", tone: "var(--color-text-danger)" },
          ].map((c) => {
            const y = c.row * TOP_ROW;
            const a = arrowPath(c.lx, y + 62, c.tx, c.ty);
            return (
              <g key={c.token}>
                {label(c.lx, y + 26, c.name, "middle", c.tone)}
                {label(c.lx, y + 50, c.token, "middle", "var(--color-text-tertiary)")}
                <path d={a.line} fill="none" stroke={c.tone} strokeWidth={2.5} strokeLinecap="round" />
                <path d={a.head} fill="none" stroke={c.tone} strokeWidth={2.5} strokeLinecap="round" />
              </g>
            );
          })}
        </g>
      )}
    </svg>
  );
}

function Legend({ mode }: { mode: Mode }) {
  const t = useT();
  const g = geometry(mode);
  const items = [
    { swatch: "bg-danger-subtle", text: t({ ar: `${g.cols} عمود (grid/columns)`, en: `${g.cols} columns (grid/columns)` }) },
    { swatch: "bg-page ring-thin ring-default", text: t({ ar: `gutter ${g.gutter} (grid/gutter)`, en: `gutter ${g.gutter} (grid/gutter)` }) },
    { swatch: "bg-warning-subtle", text: t({ ar: `margin ${g.margin} (grid/margin)`, en: `margin ${g.margin} (grid/margin)` }) },
  ];
  return (
    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-secondary">
      {items.map((i) => (
        <li key={i.text} className="flex items-center gap-1.5">
          <span className={`size-3 rounded-xs ${i.swatch}`} />
          <Mono>{i.text}</Mono>
        </li>
      ))}
    </ul>
  );
}

/** The named layouts drawn on the desktop grid. */
function LayoutsOnGrid() {
  const t = useT();
  const panel = px("desktop", "--grid-panel-width");
  return (
    <PageFrame mode="desktop">
      {(g, label) => {
        const inner = g.cw - 2 * g.margin;
        const left = g.x0 + g.margin;
        const card = (inner - 3 * g.gutter) / 4;
        const rowA = g.gy + 10;
        const rowB = rowA + 150 + g.gutter;
        const text = (x: number, y: number, s: string) => label(x, y, s, "middle", "var(--color-text-default)");
        return (
          <>
            {Array.from({ length: 4 }, (_, i) => (
              <rect key={i} x={left + i * (card + g.gutter)} y={rowA} width={card} height={150} rx={10} fill="var(--color-bg-surface)" stroke="var(--color-border-strong)" />
            ))}
            {text(left + inner / 2, rowA + 85, t({ ar: "layout-cards · كل كارت = 3 أعمدة", en: "layout-cards · each card spans 3 columns" }))}
            <rect x={left} y={rowB} width={inner - panel - g.gutter} height={220} rx={10} fill="var(--color-bg-surface)" stroke="var(--color-border-strong)" />
            <rect x={left + inner - panel} y={rowB} width={panel} height={220} rx={10} fill="var(--color-bg-brand-subtle)" stroke="var(--color-border-brand)" />
            {text(left + (inner - panel - g.gutter) / 2, rowB + 115, t({ ar: "layout-split · المحتوى", en: "layout-split · content" }))}
            {text(left + inner - panel / 2, rowB + 105, `panel ${panel}`)}
            {text(left + inner - panel / 2, rowB + 135, "grid/panel-width")}
          </>
        );
      }}
    </PageFrame>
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
          {group === "control" && (
            <Section n="02" title={{ ar: "عيّنة حيّة", en: "Live sample" }} description={{ ar: "نفس الـ components في التلات modes جنب بعض.", en: "The same components in the three modes, side by side." }}>
              <div className="grid gap-6 laptop:grid-cols-3">
                {MODES.map((m) => (
                  <Panel key={m.mode} className="flex flex-col">
                    <div className="border-b border-default bg-neutral-subtle px-4 py-2 text-xs font-semibold">{t(m.label)}</div>
                    <div className="p-4">
                      <ControlSample mode={m.mode} />
                    </div>
                  </Panel>
                ))}
              </div>
            </Section>
          )}
          {group === "grid" && (
            <>
              <Section
                n="02"
                title={{ ar: "شكل الصفحة", en: "Page layout" }}
                description={{
                  ar: "الصفحة في كل mode بمقاس فريم Figma وبالأرقام الحقيقية. الـ sidebar والـ top bar برّه الـ grid؛ الـ grid جوّه مساحة المحتوى بس. الـ margin بالأصفر، والأعمدة بالأحمر، والـ gutter هو الفراغ بين الأعمدة.",
                  en: "The page in each mode, at the Figma frame width and in real px. The sidebar and top bar are outside the grid; the grid lives in the content area only. Margins are yellow, columns red, and the gutter is the gap between columns.",
                }}
              >
                <div className="space-y-6">
                  {MODES.map((m) => (
                    <div key={m.mode}>
                      <div className="mb-2 text-sm font-semibold">{t(m.label)}</div>
                      <PageFrame mode={m.mode} />
                      <Legend mode={m.mode} />
                    </div>
                  ))}
                </div>
              </Section>
              <Section
                n="03"
                title={{ ar: "الـ layouts على الـ grid", en: "Layouts on the grid" }}
                description={{
                  ar: "الصفحات مش بتكتب أعمدتها؛ بتستخدم layout ليه اسم. ‎layout-cards‎: 4 كروت، كل كارت 3 أعمدة (زي ‎overview‎ و‎reports‎). ‎layout-split‎: محتوى وجنبه panel عرضه ثابت 360 (زي صفحة البلاغ). تحت الـ laptop الـ panel بينزل تحت المحتوى، والكروت بتبقى 2 ثم 1.",
                  en: "Pages don't write their own columns; they use a named layout. layout-cards: 4 cards, each 3 columns (overview, reports). layout-split: content with a fixed 360 panel beside it (the incident page). Below laptop the panel moves under the content, and cards go 2, then 1.",
                }}
              >
                <LayoutsOnGrid />
              </Section>
            </>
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
export const Grid: StoryObj = { name: "grid", render: () => <ResponsivePage group="grid" /> };
