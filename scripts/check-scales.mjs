// Fails when a component uses a value outside the closed primitive scales.
// Tailwind can't close these in the theme: it accepts any opacity (`/15`),
// any border width (`border-5`) and any arbitrary value (`text-[13px]`).
// Run: npm run check:scales  · Docs: docs/design-system/01-primitives/
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
// Brand art keeps its own values (landing page, logo); generated files aren't code.
const SKIP = [/^src\/components\/landing\//, /^src\/components\/brand\//, /\/generated\//];

const OPACITY = new Set([0, 5, 10, 20, 30, 40, 50, 60, 80, 90, 100]);
const WIDTH = new Set([0, 1, 2, 3, 4]);
const COLOR_UTIL = "(?:bg|text|border(?:-[trblxyse])?|ring(?:-offset)?|outline|fill|stroke|from|via|to|shadow|divide|placeholder|decoration|caret|accent)";

const rules = [
  { name: "hand-typed font size", re: /(?<![\w-])text-\[\d+(?:\.\d+)?(?:px|rem)\]/g, fix: "use a step from --text-* (text-2xs … text-6xl)" },
  { name: "hand-typed line height", re: /(?<![\w-])leading-\[[^\]]+\]/g, fix: "use leading-none / tight / relaxed / loose" },
  { name: "hand-typed letter spacing", re: /(?<![\w-])tracking-\[[^\]]+\]/g, fix: "use tracking-tight / normal / wide" },
  { name: "hand-typed radius", re: /(?<![\w-])rounded(?:-[a-z]{1,2})?-\[(?!inherit\])[^\]]+\]/g, fix: "use a step from --border-radius-* (rounded-2xs … rounded-full)" },
  { name: "hand-typed spacing", re: /(?<![\w-])-?(?:p[xytbse]?|m[xytbse]?|gap(?:-[xy])?|space-[xy])-\[\d[^\]]*\]/g, fix: "use a step from --spacing-* (p-4, gap-2 …)" },
  {
    name: "opacity off the list",
    re: new RegExp(String.raw`(?<![\w/-])(?:[\w\-\[\]=/:@&>*().]+:)*-?(?:${COLOR_UTIL}-[\w\-\[\]()%,.]+?/(\d+)|opacity-(\d+))(?=[\s"'\x60]|$)`, "g"),
    test: (m) => !OPACITY.has(Number(m[1] ?? m[2])),
    fix: "use 0 · 5 · 10 · 20 · 30 · 40 · 50 · 60 · 80 · 90 · 100",
  },
  {
    name: "border width off the scale",
    re: /(?<![\w-])(?:border(?:-[trblxyse])?|ring|outline|divide-[xy])-(\d+)(?=[\s"'`]|$)/g,
    test: (m) => !WIDTH.has(Number(m[1])),
    fix: "use 0 · 1 · 2 · 3 · 4",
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
