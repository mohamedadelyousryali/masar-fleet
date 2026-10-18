import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Search, SlidersHorizontal, Truck } from "lucide-react";
import { Button } from "@/components/atoms/button";
import { cn } from "@/lib/utils";
import { segmentClass, segmentedClass } from "@/components/atoms/segmented";
import { Input } from "@/components/atoms/input";
import { Mono, Page, Panel, Section, tokensTitle, UsedFor, TABLE_HEAD } from "@/stories/kit/docs";
import { useStoryEnv, useT } from "@/stories/kit/env";
import { tokens } from "../tokens";

// Each sample sets the responsive variables inline from the generated values,
// so the three modes render side by side whatever the viewport is.
type Mode = "desktop" | "tablet" | "mobile";
// The mode switches, read from the breakpoints: Tablet below laptop, Mobile below tablet.
const BP = Object.fromEntries(tokens.breakpoints.map((b) => [b.name, b.px])) as Record<string, number>;
const MODES: { mode: Mode; label: { ar: string; en: string } }[] = [
  { mode: "desktop", label: { ar: `Desktop · من ${BP.laptop}px`, en: `Desktop · ${BP.laptop}px and up` } },
  { mode: "tablet", label: { ar: `Tablet · ${BP.tablet}–${BP.laptop - 1}px`, en: `Tablet · ${BP.tablet}–${BP.laptop - 1}px` } },
  { mode: "mobile", label: { ar: `Mobile · أقل من ${BP.tablet}px`, en: `Mobile · below ${BP.tablet}px` } },
];
const varsFor = (mode: Mode) => Object.fromEntries(tokens.responsive.map((d) => [d.name, d[mode].value])) as CSSProperties;

type Group = "breakpoint" | "control" | "surface" | "grid";
const ABOUT: Record<Group, { ar: string; en: string }> = {
  breakpoint: {
    ar: "النقط اللي الـ layout بيتغير عندها، بأسامي الأجهزة. الـ class prefix هو نفس الكلمة: `laptop:grid-cols-2`. أقل من tablet يبقى موبايل.",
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
    ar: "الـ layout grid: 12 عمود على الـ desktop، و8 على التابلت، و4 على الموبايل. الـ gutter هو `--grid-gutter` والـ margin هو `--grid-margin`.",
    en: "The layout grid: 12 columns on desktop, 8 on tablet, 4 on mobile. The gutter is --grid-gutter and the margin --grid-margin.",
  },
};
const inGroup = (g: Group) => tokens.responsive.filter((d) => d.name.startsWith(`--${g}-`));
/** The token a value aliases (--spacing-6), or the raw value (12). */
const aliasOf = (v: string) => v.match(/^var\((--[\w-]+)\)$/)?.[1] ?? v.trim();

/** Token | Desktop | Tablet | Mobile | Used for */
function ModeTable({ rows }: { rows: typeof tokens.responsive }) {
  const t = useT();
  return (
    <div className="overflow-x-auto rounded-xl border">
      <table className="w-full min-w-[40rem] text-start text-body">
        <thead className={TABLE_HEAD}>
          <tr>
            {["Token", "Desktop", "Tablet", "Mobile", t({ ar: "بيُستخدم في", en: "Used for" })].map((c) => (
              <th key={c} className="px-3 py-2 text-start">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((d) => (
            <tr key={d.name} className="border-t">
              <td className="px-3 py-3 whitespace-nowrap">
                <Mono>{d.name}</Mono>
              </td>
              {(["desktop", "tablet", "mobile"] as const).map((m) => (
                <td key={m} className="px-3 py-3 whitespace-nowrap">
                  <Mono className={m !== "desktop" && d[m].overridden ? "text-brand" : "text-secondary"}>
                    → {aliasOf(d[m].value)}
                    {d.name === "--grid-columns" ? "" : ` · ${d[m].px}px`}
                  </Mono>
                </td>
              ))}
              <td className="px-3 py-3 text-secondary">
                <UsedFor text={d.comment} />
              </td>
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

// ── Page layout explorer ──────────────────────────────────────────────────
// One frame at a time, picked with tabs, drawn at the Figma frame width and
// in the real px of the tokens. Labels sit on the frame where there's room
// (sidebar, top bar, columns); the margin and gutter are too thin, so their
// notes sit below the frame with an arrow.
type Screen = Mode | "wide";
const SCREENS: { id: Screen; label: { ar: string; en: string } }[] = [
  { id: "wide", label: { ar: `Wide · من ${BP.wide}px`, en: `Wide · ${BP.wide}px and up` } },
  { id: "desktop", label: { ar: `Desktop · ${BP.laptop}–${BP.wide - 1}px`, en: `Desktop · ${BP.laptop}–${BP.wide - 1}px` } },
  { id: "tablet", label: { ar: `Tablet · ${BP.tablet}–${BP.laptop - 1}px`, en: `Tablet · ${BP.tablet}–${BP.laptop - 1}px` } },
  { id: "mobile", label: { ar: `Mobile · أقل من ${BP.tablet}px`, en: `Mobile · below ${BP.tablet}px` } },
];
// Wide has no tokens of its own: it's Desktop on a screen wider than the max width.
const tokenMode = (s: Screen): Mode => (s === "wide" ? "desktop" : s);
const FRAME: Record<Screen, { w: number; h: number; sidebar: number }> = {
  wide: { w: 1920, h: 760, sidebar: 256 },
  desktop: { w: 1440, h: 760, sidebar: 256 },
  tablet: { w: 820, h: 980, sidebar: 64 },
  mobile: { w: 390, h: 780, sidebar: 0 },
};
const INSET = 8; // the inset sidebar variant leaves 8px around the content area
const TOPBAR = 44; // the office top bar (h-11)
// Text and arrows are sized in screen px: the frame measures how much it's
// scaled down and draws its labels that much bigger, so they read at any width.
const LABEL = 15; // screen px
// Arabic labels need the sans font (Geist Mono has no Arabic) and RTL order.
const ARABIC = /[\u0600-\u06FF]/;
// The frame is as wide as the page and never taller than the screen minus the controls,
// so a tall device (phone, tablet) shrinks to fit instead of adding a scroll.
const FRAME_MAX_HEIGHT = "calc(100svh - 17rem)";
const NOTES = 96; // screen px below the frame for the margin and gutter notes
const px = (screen: Screen, name: string) => tokens.responsive.find((d) => d.name === name)?.[tokenMode(screen)].px ?? 0;

type Geo = { x0: number; y0: number; cw: number; ch: number; margin: number; gutter: number; cols: number; col: number; gy: number; bottom: number };
function geometry(mode: Screen): Geo {
  const f = FRAME[mode];
  const inset = f.sidebar ? INSET : 0;
  const x0 = f.sidebar + inset;
  const cw = f.w - x0 - inset;
  const ch = f.h - 2 * inset;
  const margin = Math.max(px(mode, "--grid-margin"), (cw - px(mode, "--grid-max-width")) / 2);
  const gutter = px(mode, "--grid-gutter");
  const cols = px(mode, "--grid-columns");
  const col = (cw - 2 * margin - (cols - 1) * gutter) / cols;
  return { x0, y0: inset, cw, ch, margin, gutter, cols, col, gy: inset + TOPBAR + margin, bottom: inset + ch - margin };
}

/** A hand-drawn arrow: a slightly bent curve with an open head. */
function arrowPath(fx: number, fy: number, tx: number, ty: number, k = 1) {
  const c1x = fx + (tx - fx) * 0.2 + (tx >= fx ? -35 : 35) * k,
    c1y = fy - (fy - ty) * 0.25;
  const c2x = tx + (fx - tx) * 0.15,
    c2y = ty + (fy - ty) * 0.55;
  const a = Math.atan2(ty - c2y, tx - c2x);
  const head = (da: number) => `M ${tx} ${ty} L ${tx - 12 * k * Math.cos(a + da)} ${ty - 12 * k * Math.sin(a + da)}`;
  return { line: `M ${fx} ${fy} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${tx} ${ty}`, head: `${head(0.45)} ${head(-0.45)}` };
}

type View = "grid" | "layouts";

function LayoutFrame({ mode, view }: { mode: Screen; view: View }) {
  const t = useT();
  const { dir } = useStoryEnv();
  const f = FRAME[mode];
  const g = geometry(mode);
  // k = frame px per screen px. Measured after layout; 1 until then.
  const ref = useRef<SVGSVGElement>(null);
  // The svg's box on screen, measured; the scale is worked out from it on every render.
  const [box, setBox] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // An <svg> reports its drawing's bbox to ResizeObserver, not its CSS box, so read the box directly.
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      setBox({ w: r.width, h: r.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // Also measure after every frame change: ResizeObserver doesn't fire while the page is hidden.
  useLayoutEffect(() => {
    const r = ref.current?.getBoundingClientRect();
    if (r && (Math.abs(r.width - box.w) > 0.5 || Math.abs(r.height - box.h) > 0.5)) setBox({ w: r.width, h: r.height });
  }, [f.w, f.h, box.w, box.h]);
  // k = frame px per screen px: whichever side is tighter (the width, or the max height).
  const kw = box.w ? f.w / box.w : 1;
  const notesH = NOTES * kw;
  const k = box.h ? Math.max(kw, (f.h + notesH) / box.h) : kw;
  const FONT = LABEL * k;
  // Draw in LTR coordinates and mirror the frame in RTL; every text is counter-mirrored.
  const rtl = dir === "rtl";
  const flip = rtl ? `translate(${f.w} 0) scale(-1 1)` : undefined;
  const text = (x: number, y: number, s: string, o: { tone?: string; size?: number; rotate?: boolean; weight?: number; anchor?: "start" | "end" } = {}) => (
    <text
      x={x}
      y={y}
      fontSize={o.size ?? FONT}
      fontWeight={o.weight}
      fill={o.tone ?? "var(--color-text-secondary)"}
      textAnchor={o.anchor ? (rtl ? (o.anchor === "start" ? "end" : "start") : o.anchor) : "middle"}
      direction={o.anchor || !ARABIC.test(s) ? "ltr" : "rtl"}
      dominantBaseline="middle"
      fontFamily={ARABIC.test(s) ? "var(--font-sans)" : "var(--font-mono, monospace)"}
      transform={[rtl ? `translate(${2 * x} 0) scale(-1 1)` : "", o.rotate ? `rotate(-90 ${x} ${y})` : ""].join(" ").trim() || undefined}
    >
      {s}
    </text>
  );
  const colX = (i: number) => g.x0 + g.margin + i * (g.col + g.gutter);
  const inner = g.cw - 2 * g.margin;
  const left = g.x0 + g.margin;
  const midY = (g.gy + g.bottom) / 2;

  // Layouts: the cards wrap 4 → 2 → 1 per row, the split panel sits beside the content from laptop and under it below.
  const side = mode === "desktop" || mode === "wide";
  const perRow = side ? 4 : mode === "tablet" ? 2 : 1;
  const cardH = mode === "mobile" ? 64 : 120;
  const cardRows = Math.ceil(4 / perRow);
  const cardW = (inner - (perRow - 1) * g.gutter) / perRow;
  const splitY = g.gy + cardRows * cardH + cardRows * g.gutter;
  const panel = px(mode, "--grid-panel-width");
  const splitH = g.bottom - splitY;

  const notes = [
    {
      name: `margin ${g.margin}px`,
      // On a wide screen the margin grows past the token to keep the grid at its max width.
      token: g.margin > px(mode, "--grid-margin") ? `--grid-margin ${px(mode, "--grid-margin")}px + centering` : "--grid-margin",
      nx: g.x0,
      anchor: "start" as const,
      tx: g.x0 + g.margin / 2,
    },
    // the last gutter, so the two notes sit at opposite ends of the frame
    {
      name: `gutter ${g.gutter}px`,
      token: "--grid-gutter",
      nx: g.x0 + g.cw,
      anchor: "end" as const,
      // Grid: the last gap between columns. Layouts: the gap between the content and the panel (desktop) or two cards (tablet).
      tx: view === "grid" || mode === "mobile" ? colX(g.cols - 1) - g.gutter / 2 : side ? left + inner - panel - g.gutter / 2 : left + cardW + g.gutter / 2,
      ty: view === "layouts" && mode === "tablet" ? g.gy + cardH / 2 : undefined,
    },
  ];

  return (
    <svg ref={ref} viewBox={`0 0 ${f.w} ${f.h + notesH}`} className="mx-auto block h-auto w-full" style={{ maxHeight: FRAME_MAX_HEIGHT }} role="img" aria-label={`${mode} ${view}`}>
      <defs>
        <pattern id={`hatch-${mode}`} width={8 * k} height={8 * k} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width={8 * k} height={8 * k} fill="var(--color-bg-neutral-subtle)" />
          <line x1="0" y1="0" x2="0" y2={8 * k} stroke="var(--color-border-strong)" strokeWidth={1.5 * k} />
        </pattern>
      </defs>
      <g transform={flip}>
        {/* page, sidebar */}
        <rect width={f.w} height={f.h} rx={16} fill="var(--color-bg-sunken)" />
        {f.sidebar >= 200 && (
          <>
            {text(f.sidebar / 2, f.h / 2 - FONT * 0.7, `sidebar ${f.sidebar}px`, { tone: "var(--color-text-default)" })}
            {text(f.sidebar / 2, f.h / 2 + FONT * 0.7, t({ ar: "برّه الـ grid", en: "outside the grid" }), { tone: "var(--color-text-tertiary)", size: FONT * 0.85 })}
          </>
        )}
        {f.sidebar > 0 &&
          f.sidebar < 200 &&
          text(f.sidebar / 2, f.h / 2, t({ ar: `rail ${f.sidebar}px · برّه الـ grid`, en: `icon rail ${f.sidebar}px · outside the grid` }), { tone: "var(--color-text-default)", rotate: true, size: FONT * 0.85 })}

        {/* content area and top bar */}
        <rect x={g.x0} y={g.y0} width={g.cw} height={g.ch} rx={12} fill="var(--color-bg-page)" stroke="var(--color-border-default)" />
        <rect x={g.x0} y={g.y0} width={g.cw} height={TOPBAR} rx={12} fill="var(--color-bg-surface)" />
        <line x1={g.x0} x2={g.x0 + g.cw} y1={g.y0 + TOPBAR} y2={g.y0 + TOPBAR} stroke="var(--color-border-default)" />
        {text(g.x0 + g.cw / 2, g.y0 + TOPBAR / 2, "top bar 44px", {
          tone: "var(--color-text-tertiary)",
          size: FONT * 0.85,
        })}

        {/* margins (hatched) and columns (brand); the gaps between columns are the gutters */}
        <rect x={g.x0} y={g.y0 + TOPBAR} width={g.margin} height={g.ch - TOPBAR} fill={`url(#hatch-${mode})`} />
        <rect x={g.x0 + g.cw - g.margin} y={g.y0 + TOPBAR} width={g.margin} height={g.ch - TOPBAR} fill={`url(#hatch-${mode})`} />
        {Array.from({ length: g.cols }, (_, i) => (
          <rect key={i} x={colX(i)} y={g.gy} width={g.col} height={g.bottom - g.gy} rx={4} fill="var(--color-bg-brand-subtle)" opacity={view === "layouts" ? 0.5 : 1} />
        ))}

        {mode === "wide" && view === "grid" && (
          <>
            <line x1={left} x2={left + inner} y1={g.gy + FONT * 1.6} y2={g.gy + FONT * 1.6} stroke="var(--color-text-brand)" strokeWidth={1.5 * k} />
            <line x1={left} x2={left} y1={g.gy + FONT} y2={g.gy + FONT * 2.2} stroke="var(--color-text-brand)" strokeWidth={1.5 * k} />
            <line x1={left + inner} x2={left + inner} y1={g.gy + FONT} y2={g.gy + FONT * 2.2} stroke="var(--color-text-brand)" strokeWidth={1.5 * k} />
            <rect x={left + inner / 2 - FONT * 9.5} y={g.gy + FONT * 0.8} width={FONT * 19} height={FONT * 1.6} rx={FONT * 0.4} fill="var(--color-bg-surface)" />
            {text(left + inner / 2, g.gy + FONT * 1.6, `max width ${px(mode, "--grid-max-width")}px · --grid-max-width`, { tone: "var(--color-text-brand)", weight: 600 })}
          </>
        )}
        {view === "grid" && (
          <>
            {text(g.x0 + g.cw / 2, midY - FONT * 0.8, `${g.cols} columns`, { tone: "var(--color-text-brand)", size: FONT * 1.3, weight: 600 })}
            {text(g.x0 + g.cw / 2, midY + FONT * 0.9, "--grid-columns", { tone: "var(--color-text-brand)", size: FONT * 0.9 })}
          </>
        )}

        {view === "layouts" && (
          <>
            {Array.from({ length: 4 }, (_, i) => {
              const r = Math.floor(i / perRow),
                c = i % perRow;
              return <rect key={i} x={left + c * (cardW + g.gutter)} y={g.gy + r * (cardH + g.gutter)} width={cardW} height={cardH} rx={10} fill="var(--color-bg-surface)" stroke="var(--color-border-strong)" />;
            })}
            {text(left + cardW / 2, g.gy + cardH / 2, "layout-cards", { tone: "var(--color-text-default)", size: FONT * 0.85 })}
            {side ? (
              <>
                <rect x={left} y={splitY} width={inner - panel - g.gutter} height={splitH} rx={10} fill="var(--color-bg-surface)" stroke="var(--color-border-strong)" />
                <rect x={left + inner - panel} y={splitY} width={panel} height={splitH} rx={10} fill="var(--color-bg-brand-subtle)" stroke="var(--color-border-brand)" />
                {text(left + (inner - panel - g.gutter) / 2, splitY + splitH / 2, t({ ar: "layout-split · المحتوى", en: "layout-split · content" }), { tone: "var(--color-text-default)", size: FONT * 0.9 })}
                {text(left + inner - panel / 2, splitY + splitH / 2 - FONT * 0.7, `panel ${panel}px`, { tone: "var(--color-text-brand)", size: FONT * 0.9, weight: 600 })}
                {text(left + inner - panel / 2, splitY + splitH / 2 + FONT * 0.7, "--grid-panel-width", { tone: "var(--color-text-brand)", size: FONT * 0.8 })}
              </>
            ) : (
              <>
                <rect x={left} y={splitY} width={inner} height={(splitH - g.gutter) * 0.6} rx={10} fill="var(--color-bg-surface)" stroke="var(--color-border-strong)" />
                <rect x={left} y={splitY + (splitH - g.gutter) * 0.6 + g.gutter} width={inner} height={(splitH - g.gutter) * 0.4} rx={10} fill="var(--color-bg-brand-subtle)" stroke="var(--color-border-brand)" />
                {text(left + inner / 2, splitY + (splitH - g.gutter) * 0.3, t({ ar: "layout-split · المحتوى", en: "layout-split · content" }), { tone: "var(--color-text-default)", size: FONT * 0.85 })}
                {text(left + inner / 2, splitY + (splitH - g.gutter) * 0.6 + g.gutter + (splitH - g.gutter) * 0.2, t({ ar: "الـ panel تحت المحتوى", en: "panel moves under the content" }), {
                  tone: "var(--color-text-brand)",
                  size: FONT * 0.8,
                })}
              </>
            )}
          </>
        )}

        {/* margin and gutter notes below the frame */}
        {notes.map((n) => {
          const a = arrowPath(n.anchor === "start" ? n.nx + FONT * 2 : n.nx - FONT * 2, f.h + notesH * 0.42, n.tx, ("ty" in n && n.ty) || g.bottom - 30, k);
          return (
            <g key={n.token}>
              <path d={a.line} fill="none" stroke="var(--color-text-secondary)" strokeWidth={2 * k} strokeLinecap="round" />
              <path d={a.head} fill="none" stroke="var(--color-text-secondary)" strokeWidth={2 * k} strokeLinecap="round" />
              {text(n.nx, f.h + notesH * 0.6, n.name, { tone: "var(--color-text-default)", weight: 600, anchor: n.anchor })}
              {text(n.nx, f.h + notesH * 0.85, n.token, { tone: "var(--color-text-tertiary)", size: FONT * 0.85, anchor: n.anchor })}
            </g>
          );
        })}
      </g>
    </svg>
  );
}

function LayoutExplorer() {
  const t = useT();
  const [mode, setMode] = useState<Screen>("desktop");
  const [view, setView] = useState<View>("grid");
  const views: { id: View; label: { ar: string; en: string } }[] = [
    { id: "grid", label: { ar: "الـ Grid", en: "Grid" } },
    { id: "layouts", label: { ar: "الـ Layouts", en: "Layouts" } },
  ];
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-center gap-3">
        {/* Four long labels: on a phone the tabs scroll inside their own box, not the page. */}
        <div className={cn(segmentedClass, "max-w-full overflow-x-auto")} role="group" aria-label="Mode">
          {SCREENS.map((m) => (
            <button key={m.id} type="button" className={segmentClass(mode === m.id)} aria-pressed={mode === m.id} onClick={() => setMode(m.id)}>
              {t(m.label)}
            </button>
          ))}
        </div>
        <div className={segmentedClass} role="group" aria-label="View">
          {views.map((v) => (
            <button key={v.id} type="button" className={segmentClass(view === v.id)} aria-pressed={view === v.id} onClick={() => setView(v.id)}>
              {t(v.label)}
            </button>
          ))}
        </div>
      </div>
      <LayoutFrame mode={mode} view={view} />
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
        <Section n="01" title={tokensTitle(tokens.breakpoints.length)}>
          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full min-w-[36rem] text-start text-body">
              <thead className={TABLE_HEAD}>
                <tr>
                  {["Token", "Value", "Prefix", t({ ar: "بيُستخدم في", en: "Used for" })].map((c) => (
                    <th key={c} className="px-3 py-2 text-start">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tokens.breakpoints.map((b) => (
                  <tr key={b.token} className="border-t">
                    <td className="px-3 py-3">
                      <Mono>{b.token}</Mono>
                    </td>
                    <td className="px-3 py-3">
                      <Mono className="text-secondary">
                        {b.value} · {b.px}px
                      </Mono>
                    </td>
                    <td className="px-3 py-3">
                      <Mono>{b.name}:</Mono>
                    </td>
                    <td className="px-3 py-3 text-secondary">
                      <UsedFor text={b.usedFor} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      ) : (
        <>
          <Section n="01" title={tokensTitle(inGroup(group).length)}>
            <ModeTable rows={inGroup(group)} />
          </Section>
          {group === "control" && (
            <Section n="02" title={{ ar: "عيّنة حيّة", en: "Live sample" }} description={{ ar: "نفس الـ components في التلات modes جنب بعض.", en: "The same components in the three modes, side by side." }}>
              <div className="grid gap-6 laptop:grid-cols-3">
                {MODES.map((m) => (
                  <Panel key={m.mode} className="flex flex-col">
                    <div className="border-b border-default bg-neutral-subtle px-4 py-2 text-label">{t(m.label)}</div>
                    <div className="p-4">
                      <ControlSample mode={m.mode} />
                    </div>
                  </Panel>
                ))}
              </div>
            </Section>
          )}
          {group === "grid" && (
            <Section
              n="02"
              title={{ ar: "شكل الصفحة", en: "Page layout" }}
              description={{
                ar: "اختار الجهاز، وبعدين الـ Grid أو الـ Layouts. الـ sidebar والـ top bar برّه الـ grid؛ الـ grid جوّه مساحة المحتوى بس. الأعمدة باللون الـ brand، والـ margin مخطّط، والـ gutter هو الفراغ بين عمودين.",
                en: "Pick a device, then Grid or Layouts. The sidebar and top bar are outside the grid; the grid lives in the content area only. Columns are brand, margins are hatched, and the gutter is the gap between two columns.",
              }}
            >
              <LayoutExplorer />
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
export const Grid: StoryObj = { name: "grid", render: () => <ResponsivePage group="grid" /> };
