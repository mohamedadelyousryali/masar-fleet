// Fails when a component uses a value outside the closed scales.
// Tailwind can't close these in the theme: it accepts any opacity (`/15`),
// any numbered border width (`border-2`), spacing steps that are only there
// for widths and heights (`p-7`), and any arbitrary value (`text-[13px]`).
// Run: npm run check:scales  · Docs: docs/design-system/02-semantic/dimension.md
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
// Brand art keeps its own values (landing page, logo); generated files aren't code.
// Stories are checked like components: the primitive pages draw their samples
// with inline styles from the tokens, not with raw classes.
const SKIP = [/^src\/components\/landing\//, /^src\/components\/brand\//, /\/generated\//];

const OPACITY = new Set([0, 5, 10, 20, 30, 40, 50, 60, 80, 90, 100]);
// Spacing steps for padding, margin and gap (dimension.css › spacing). The
// other steps (7, 11, 64 …) are layout sizes: width and height only.
const SPACING = new Set(["0", "0.5", "1", "1.5", "2", "2.5", "3", "4", "5", "6", "8", "10", "12", "16", "20"]);
const COLOR_UTIL = "(?:bg|text|border(?:-[trblxyse])?|ring(?:-offset)?|outline|fill|stroke|from|via|to|shadow|divide|placeholder|decoration|caret|accent)";

const rules = [
  { name: "hand-typed font size", re: /(?<![\w-])text-\[\d+(?:\.\d+)?(?:px|rem)\]/g, fix: "use a text style (text-heading, text-body …)" },
  {
    // Components and stories use the text styles; the raw sizes are primitives.
    // 2xs and 3xl aren't on the scale and make nothing. 5xl and 6xl have no
    // style yet (one demo heading, the driver score), so they pass.
    name: "raw font size",
    re: /(?<![\w-])text-(2xs|xs|sm|base|lg|xl|[234]xl)(?=[\s"'`\]]|$)/g,
    fix: "use a text style: display · heading · title · subtitle · body-large · body · body-strong · label · caption",
  },
  { name: "hand-typed line height", re: /(?<![\w-])leading-\[[^\]]+\]/g, fix: "use leading-none / tight / relaxed / loose" },
  { name: "numbered line height", re: /(?<![\w-])leading-(\d+)(?=[\s"'`\]]|$)/g, fix: "use a text style, or leading-none / tight / relaxed / loose" },
  { name: "hand-typed letter spacing", re: /(?<![\w-])tracking-\[[^\]]+\]/g, fix: "use tracking-tight / normal / wide" },
  { name: "hand-typed radius", re: /(?<![\w-])rounded(?:-[a-z]{1,2})?-\[(?!inherit\])[^\]]+\]/g, fix: "use a step from --border-radius-* (rounded-xs … rounded-full)" },
  { name: "radius off the scale", re: /(?<![\w-])rounded(?:-(?:t|b|s|e|l|r|ss|se|es|ee|tl|tr|bl|br))?-(?:2xs|sm|3xl|4xl)(?=[\s"'`]|$)/g, fix: "use xs · md · lg · xl · 2xl · full" },
  {
    name: "spacing off the scale",
    re: /(?<![\w-])-?(?:p[xytbse]?|m[xytbse]?|gap(?:-[xy])?|space-[xy])-(\d+(?:\.5)?)(?=[\s"'`]|$)/g,
    test: (m) => !SPACING.has(m[1]),
    fix: "padding, margin and gap use 0 · 0.5 · 1 · 1.5 · 2 · 2.5 · 3 · 4 · 5 · 6 · 8 · 10 · 12 · 16 · 20",
  },
  { name: "hand-typed spacing", re: /(?<![\w-])-?(?:p[xytbse]?|m[xytbse]?|gap(?:-[xy])?|space-[xy])-\[\d[^\]]*\]/g, fix: "use a step from --spacing-* (p-4, gap-2 …)" },
  {
    name: "opacity off the list",
    re: new RegExp(String.raw`(?<![\w/-])(?:[\w\-\[\]=/:@&>*().]+:)*-?(?:${COLOR_UTIL}-[\w\-\[\]()%,.]+?/(\d+)|opacity-(\d+))(?=[\s"'\x60]|$)`, "g"),
    test: (m) => !OPACITY.has(Number(m[1] ?? m[2])),
    fix: "use 0 · 5 · 10 · 20 · 30 · 40 · 50 · 60 · 80 · 90 · 100",
  },
  {
    // Elevation (semantic/elevation.css): components and stories use a role.
    // Tailwind's steps stay for brand art only, like the raw font sizes.
    name: "raw shadow step",
    re: /(?<![\w-])(?:drop-|inset-)?shadow(?:-(?:2xs|xs|sm|md|lg|xl|2xl))?(?=[\s"'`]|$)/g,
    fix: "use an Elevation role: shadow-surface · shadow-surface-hover · shadow-control · shadow-raised · shadow-modal",
  },
  {
    // An inset 1px line (a sticky table head's bottom edge) is a border, not elevation.
    name: "hand-typed shadow",
    re: /(?<![\w-])(?:drop-|inset-)?shadow-\[(?!inset_0_-?1px_0_var\(--color-border-)[^\]]+\]/g,
    fix: "use an Elevation role (shadow-raised …); a 1px outline is ring-thin",
  },
  {
    name: "numbered border width",
    re: /(?<![\w-])(?:border(?:-[trblxyse])?|ring|outline|divide-[xy])-(\d+)(?=[\s"'`]|$)/g,
    test: (m) => Number(m[1]) !== 0,
    fix: "use thin · medium · thick (plain `border` is thin)",
  },
];

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(tsx|ts)$/.test(name)) out.push(p);
  }
  return out;
}

const problems = [];
for (const file of walk(join(ROOT, "src"))) {
  const rel = relative(ROOT, file);
  if (SKIP.some((re) => re.test(rel))) continue;
  readFileSync(file, "utf8").split("\n").forEach((line, i) => {
    if (/^\s*\/\//.test(line)) return;
    // A translation line (`ar: "…"`, `en: "…"`) is prose, not classes: the
    // Storybook pages name `text-sm` and say "shadow" in their text.
    if (/^\s*(?:ar|en):\s*["'`]/.test(line)) return;
    for (const r of rules) {
      for (const m of line.matchAll(r.re)) {
        if (r.test && !r.test(m)) continue;
        problems.push(`${rel}:${i + 1}  ${r.name}: ${m[0]}  → ${r.fix}`);
      }
    }
  });
}

if (problems.length) {
  console.error(`check:scales found ${problems.length} value(s) outside the primitive scales:\n`);
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log("check:scales: every value is on a primitive scale");
