// Parses the token CSS (src/styles/tokens/{primitives,semantic}/*.css, components/<level>/*.css, the @theme inline map in
// src/app/globals.css and the Tailwind defaults those build on) into one JSON
// file the Storybook Foundations pages render from, so the docs can't drift
// from the code. Also scans src/ for the lucide icons the app imports.
//
//   npm run tokens:json            (also runs before storybook / build-storybook)
//   npm run tokens:json -- --check (exit 1 if the committed output is stale; for CI)
//
// Output: src/stories/foundations/generated/{tokens.json,icons.ts}
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const TOKENS = "src/styles/tokens/";
const OUT = "src/stories/foundations/generated/";
const check = process.argv.includes("--check");

const raw = (f) => readFileSync(join(ROOT, f), "utf8");
// Same tree as docs/design-system: one folder per tier, one file per group.
const FILES = {
  primitives: ["colors", "number", "opacity", "typography", "box-shadow"].map((f) => `${TOKENS}primitives/${f}.css`),
  semantic: ["color", "dimension", "responsive", "typography", "elevation"].map((f) => `${TOKENS}semantic/${f}.css`),
  // Component tokens sit in the atomic level of the component they serve.
  components: ["atoms/map-marker", "atoms/plate"].map((f) => `${TOKENS}components/${f}.css`),
};
const ALL_FILES = [...FILES.primitives, ...FILES.semantic, ...FILES.components];
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");

/** Declarations inside the first block whose selector is exactly `sel`. */
function block(css, sel) {
  const re = new RegExp(`(^|\\n)\\s*${sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{`);
  const m = re.exec(css);
  if (!m) return null;
  const start = css.indexOf("{", m.index) + 1;
  let depth = 1;
  let i = start;
  while (depth && i < css.length) {
    if (css[i] === "{") depth++;
    else if (css[i] === "}") depth--;
    i++;
  }
  return css.slice(start, i - 1);
}

/** Ordered [name, value, inlineComment] from a block body (comments kept). */
function decls(body) {
  if (!body) return [];
  const out = [];
  const re = /(--[\w-]+)\s*:\s*([^;]+);[ \t]*(?:\/\*\s*([\s\S]*?)\s*\*\/)?/g;
  for (const m of body.matchAll(re)) out.push([m[1], m[2].trim(), m[3]?.trim() || undefined]);
  return out;
}

/**
 * Group declarations by the section comment above them. A comment opens a new
 * group only when it follows a blank line (or the start of the block); a
 * comment glued to the declarations above it is a note on the next tokens.
 */
function grouped(body) {
  const groups = [];
  let cur = null;
  let pendingNote = null;
  const lines = body.split("\n");
  let prevBlank = true;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) {
      prevBlank = true;
      continue;
    }
    if (line.startsWith("/*")) {
      let text = line;
      while (!text.includes("*/") && i + 1 < lines.length) text += " " + lines[++i].trim();
      text = text.replace(/^\/\*\s*|\s*\*\/$/g, "").replace(/\s+/g, " ");
      if (prevBlank || !cur) {
        const title = text.split(/:| — | \(|\. /)[0].trim();
        cur = { title, note: text, tokens: [] };
        groups.push(cur);
      } else pendingNote = text;
      prevBlank = false;
      continue;
    }
    const m = line.match(/^(--[\w-]+)\s*:\s*([^;]+);\s*(?:\/\*\s*(.*?)\s*\*\/)?/);
    if (m) {
      if (!cur) groups.push((cur = { title: "Other", note: "", tokens: [] }));
      cur.tokens.push({ name: m[1], value: m[2].trim(), comment: m[3] || pendingNote || undefined });
      pendingNote = null;
    }
    prevBlank = false;
  }
  return groups;
}

// ── oklch → sRGB hex ─────────────────────────────────────────────────────
function oklchToRgb(l, c, h) {
  const hr = (h * Math.PI) / 180;
  const a = c * Math.cos(hr);
  const b = c * Math.sin(hr);
  const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = l - 0.0894841775 * a - 1.291485548 * b;
  const L = l_ ** 3, M = m_ ** 3, S = s_ ** 3;
  const lin = [
    4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S,
    -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S,
    -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S,
  ];
  const inGamut = lin.every((v) => v >= -0.0005 && v <= 1.0005);
  const enc = (v) => {
    v = Math.min(1, Math.max(0, v));
    return v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
  };
  return { rgb: lin.map(enc), lin: lin.map((v) => Math.min(1, Math.max(0, v))), inGamut };
}
const hexOf = (rgb) => "#" + rgb.map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("");
function parseColor(v) {
  const m = v.match(/^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)\s*\)$/);
  if (!m) return null;
  const l = m[2] ? +m[1] / 100 : +m[1];
  const { rgb, lin, inGamut } = oklchToRgb(l, +m[3], +m[4]);
  // Luminance from the encoded (rounded) hex, as a checker tool would.
  const hex = hexOf(rgb);
  const chan = (x) => {
    const s = parseInt(x, 16) / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  const [r, g, b] = [hex.slice(1, 3), hex.slice(3, 5), hex.slice(5, 7)].map(chan);
  void lin;
  // Rounded: the last digits of `**` differ between Node versions, and CI diffs this file.
  return { hex, luminance: Math.round((0.2126 * r + 0.7152 * g + 0.0722 * b) * 1e6) / 1e6, inGamut };
}
const contrast = (a, b) => {
  const [hi, lo] = a > b ? [a, b] : [b, a];
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
};

// ── Tier 1 · Primitives ──────────────────────────────────────────────────
const primCss = FILES.primitives.map(raw).join("\n");
const primBody = block(primCss, ":root");
const primitive = {};
const ramps = [];
for (const g of grouped(primBody)) {
  for (const t of g.tokens) {
    const m = t.name.match(/^--colors-([a-z]+)(?:-(\d+))?$/);
    if (!m) continue;
    const col = parseColor(t.value);
    if (!col) continue;
    const hue = m[2] ? m[1] : "base";
    let ramp = ramps.find((r) => r.hue === hue);
    if (!ramp) ramps.push((ramp = { hue, group: g.title, note: g.note, steps: [] }));
    const step = { name: t.name, step: m[2] ?? m[1], value: t.value, ...col };
    ramp.steps.push(step);
    primitive[t.name] = step;
  }
}

// ── Tier 2 · Semantic color (Light · Dark) ───────────────────────────────
// color.css: :root (Light) + .dark, named like the Figma path
// (bg/brand/solid ↔ --bg-brand-solid). Section comments are the Figma
// groups. The @theme inline block only connects them to Tailwind classes.
const colorCss = raw(TOKENS + "semantic/color.css");
const lightGroups = grouped(block(colorCss, ":root"));
// Connection lines (@theme inline): they link tokens to Tailwind classes and add no tokens.
const exposed = [colorCss, primCss, raw(TOKENS + "semantic/dimension.css"), raw(TOKENS + "semantic/elevation.css")].flatMap((css) => decls(block(strip(css), "@theme inline"))).map(([k]) => k);
const darkDecls = Object.fromEntries(decls(block(colorCss, ".dark")).map(([k, v]) => [k, v]));
const lightDecls = Object.fromEntries(lightGroups.flatMap((g) => g.tokens.map((t) => [t.name, t.value])));
// Tier 3 · component tokens (components/<level>/*.css), resolved the same way.
const compCss = FILES.components.map(raw);
// One group per file, titled with the file name (map-marker, plate), like the docs and stories.
const compGroups = compCss.map((css, i) => ({ ...grouped(block(css, ":root"))[0], title: FILES.components[i].split("/").pop().replace(".css", "") }));
const compDark = Object.fromEntries(compCss.flatMap((css) => decls(block(css, ".dark"))).map(([k, v]) => [k, v]));
const compLight = Object.fromEntries(compGroups.flatMap((g) => g.tokens.map((t) => [t.name, t.value])));

/** CSS name → Figma name and Tailwind class (docs/design-system/00-rules/naming.md). */
function naming(name) {
  const split = (rest) => rest.replace(/(^|-)on-/g, "$1on~").split("-").map((w) => w.replace("~", "-"));
  let m;
  if ((m = name.match(/^--color-bg-(.+)$/))) return { figma: ["bg", ...split(m[1])].join("/"), utility: "bg-" + m[1] };
  if ((m = name.match(/^--color-icon-(.+)$/))) return { figma: ["icon", ...split(m[1])].join("/"), utility: "icon-" + m[1] };
  if ((m = name.match(/^--color-text-(.+)$/))) return { figma: ["text", ...split(m[1])].join("/"), utility: (m[1] === "placeholder" ? "placeholder:" : "") + "text-" + m[1] };
  if ((m = name.match(/^--color-border-(.+)$/))) return { figma: ["border", ...split(m[1])].join("/"), utility: "border-" + m[1] + (m[1] === "focus" ? " · ring-focus · outline-focus" : "") };
  if ((m = name.match(/^--color-chart-(\d)$/))) return { figma: "chart/" + m[1], utility: "bg-chart-" + m[1] + " · fill-chart-" + m[1] };
  if ((m = name.match(/^--(plate|map-marker)-(.+)$/))) return { figma: m[1] + "/" + m[2], utility: `var(${name})` };
  return { figma: name.slice(2), utility: null };
}

// "Used for" on each primitive step: the semantic colors that alias it, by Figma name.
for (const [decls, mode] of [[lightDecls, ""], [darkDecls, " (Dark)"]]) {
  for (const [k, v] of Object.entries(decls)) {
    for (const m of v.matchAll(/var\((--colors-[\w-]+)\)/g)) if (primitive[m[1]]) (primitive[m[1]].usedFor ??= []).push(k + mode);
  }
}

function resolve(name, mode, L = lightDecls, D = darkDecls, chain = []) {
  const v = (mode === "dark" && D[name]) || L[name] || lightDecls[name];
  if (!v) return { chain, missing: name };
  const mix = v.match(/^color-mix\(in \w+, var\((--colors-[\w-]+)\) var\(--opacity-(\d+)\), transparent\)$/);
  if (mix && primitive[mix[1]]) return { chain: [...chain, mix[1]], primitive: primitive[mix[1]], alpha: +mix[2] / 100 };
  const ref = v.match(/^var\((--[\w-]+)\)$/);
  if (!ref) return { chain, missing: v };
  if (primitive[ref[1]]) return { chain: [...chain, ref[1]], primitive: primitive[ref[1]] };
  return resolve(ref[1], mode, L, D, [...chain, ref[1]]);
}

const toTokens = (groups, L, D) =>
  groups.map((g) => ({
    title: g.title,
    note: g.note,
    tokens: g.tokens.map((t) => {
      const mode = (m) => {
        const r = resolve(t.name, m, L, D);
        return {
          value: (m === "dark" && D[t.name]) || t.value,
          chain: r.chain,
          primitive: r.primitive?.name ?? null,
          hex: r.primitive?.hex ?? null,
          alpha: r.alpha ?? null,
          luminance: r.alpha == null ? (r.primitive?.luminance ?? null) : null,
        };
      };
      const n = naming(t.name);
      return { name: t.name, figma: n.figma, utility: n.utility ? [n.utility] : [], comment: t.comment ?? null, overridesInDark: t.name in D, light: mode("light"), dark: mode("dark") };
    }),
  }));
const semantic = toTokens(lightGroups, lightDecls, darkDecls);
const componentTokens = toTokens(compGroups, compLight, compDark);
const tokenByName = Object.fromEntries([...semantic, ...componentTokens].flatMap((g) => g.tokens.map((t) => [t.name, t])));
const brokenMaps = [];
// Font utilities: @theme inline in globals.css
const inline = decls(block(strip(raw("src/app/globals.css")), "@theme inline"));

// Contrast pairs, from the naming rules (00-rules/naming.md):
//   text/on-<x> on bg/<x>/solid · text/<x> on bg/<x>/subtle (text, 4.5:1)
//   text tokens on the surfaces (text, 4.5:1)
//   icons, the focus ring, solid fills and chart hues on bg/surface (UI, 3:1)
const pairs = [];
let G = ""; // the group the next pairs belong to (Storybook › Contrast sections)
const addPair = (fg, bg, kind, why, advisory = false) => {
  if (!tokenByName[fg] || !tokenByName[bg]) return;
  if (pairs.some((p) => p.fg === fg && p.bg === bg)) return;
  const min = kind === "text" ? 4.5 : 3;
  const r = (m) => {
    const a = tokenByName[fg][m].luminance;
    const b = tokenByName[bg][m].luminance;
    if (a == null || b == null) return null;
    const ratio = contrast(a, b);
    return { ratio, pass: ratio >= min, fgHex: tokenByName[fg][m].hex, bgHex: tokenByName[bg][m].hex };
  };
  pairs.push({ group: G, fg, bg, fgFigma: tokenByName[fg].figma, bgFigma: tokenByName[bg].figma, kind, min, why, advisory, light: r("light"), dark: r("dark") });
};
const BGC = "--color-bg-";
const TXT = "--color-text-";
G = "Text on solid fills";
for (const x of ["brand", "success", "warning", "danger", "info", "neutral"]) addPair(`${TXT}on-${x}`, `${BGC}${x}-solid`, "text", "text on a solid fill");
addPair(`${TXT}on-inverse`, `${BGC}inverse`, "text", "tooltip text");
G = "Text on subtle fills";
for (const x of ["brand", "success", "warning", "danger", "info", "neutral"]) addPair(`${TXT}${x}`, `${BGC}${x}-subtle`, "text", "text on a subtle fill");
G = "Text on surfaces";
for (const x of ["default", "secondary", "tertiary", "placeholder", "brand", "success", "warning", "danger", "info", "neutral"]) addPair(`${TXT}${x}`, `${BGC}surface`, "text", "text on a card or panel");
addPair(`${TXT}default`, `${BGC}page`, "text", "text on the page");
addPair(`${TXT}default`, `${BGC}raised`, "text", "text in a menu or dialog");
addPair(`${TXT}tertiary`, `${BGC}neutral-subtle`, "text", "caption on a subtle fill");
addPair(`${TXT}tertiary`, `${BGC}sunken`, "text", "meta text in the sidebar");
G = "Icons";
for (const t of Object.keys(tokenByName).filter((k) => k.startsWith("--color-icon-") && !k.endsWith("-disabled"))) addPair(t, `${BGC}surface`, "ui", "icon on a card or panel");
G = "Borders and status dots";
addPair("--color-border-focus", `${BGC}surface`, "ui", "focus ring (WCAG 1.4.11)");
// Borders: 1.4.11 applies only where the edge is the only cue, so advisory.
addPair("--color-border-control", `${BGC}surface`, "ui", "input, checkbox and radio edge (WCAG 1.4.11)");
addPair("--color-border-control-hover", `${BGC}surface`, "ui", "that edge under the pointer");
addPair("--color-border-strong", `${BGC}surface`, "ui", "card edge under the pointer", true);
addPair("--color-border-default", `${BGC}surface`, "ui", "card edge at rest", true);
addPair(`${BGC}warning-solid`, `${BGC}surface`, "ui", "warning dot");
addPair(`${BGC}neutral-solid`, `${BGC}surface`, "ui", "neutral status dot");
G = "Charts";
for (let i = 1; i <= 6; i++) addPair(`--color-chart-${i}`, `${BGC}surface`, "ui", "chart mark on a card");
G = "Component tokens";
addPair("--plate-text", "--plate-bg", "text", "number plate");
for (const s of ["success", "warning", "neutral", "danger", "brand"]) addPair("--map-marker-glyph", `--map-marker-${s}`, "text", "glyph on a map marker");

// ── Tier 1 · Number + Tier 2 · Dimension (spacing, radius) ──────────────
// Responsive values alias these, so they're parsed first to resolve px.
const numberDecls = Object.fromEntries([...strip(primCss).matchAll(/(--number-\d+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const dimDecls = Object.fromEntries(decls(block(strip(raw(TOKENS + "semantic/dimension.css")), "@theme static")).map(([k, v]) => [k, v]));
const dimScope = { ...numberDecls, ...dimDecls };
// Tier 1 · opacity: the closed list (Figma `opacity/*`).
/** The comment after a token in its CSS file: its "Used for" (a leading "12 · " or "override · " dropped). */
const commentOf = (css, token) => css.match(new RegExp(`${token}:[^;]+;[ \\t]*/\\*\\s*(.*?)\\s*\\*/`))?.[1].replace(/^(?:[\d.]+|override)\s*·\s*/, "") ?? null;
const opacity = [...strip(primCss).matchAll(/(--opacity-(\d+))\s*:\s*([^;]+);/g)].map((m) => ({ token: m[1], figma: "opacity/" + m[2], value: m[3].trim(), percent: +m[2], usedFor: commentOf(primCss, m[1]) }));

// ── Tier 2 · Responsive (Desktop · Tablet · Mobile, switched at the breakpoints) ─
const TABLET_QUERY = "@media (width < 64rem)";
const MOBILE_QUERY = "@media (width < 48rem)";
const respCss = raw(TOKENS + "semantic/responsive.css");
const desktopGroups = grouped(block(respCss, ":root"));
const tabletDecls = Object.fromEntries(decls(block(respCss, TABLET_QUERY)).map(([k, v]) => [k, v]));
// Below 48rem both media blocks apply, so a phone gets the tablet value unless Mobile sets its own.
const mobileDecls = { ...tabletDecls, ...Object.fromEntries(decls(block(respCss, MOBILE_QUERY)).map(([k, v]) => [k, v])) };
const breakpoints = decls(block(strip(respCss), "@theme static")).filter(([k]) => !k.endsWith("*")).map(([k, v]) => ({ token: k, name: k.slice("--breakpoint-".length), value: v, px: Math.round(parseFloat(v) * 16), usedFor: commentOf(respCss, k) }));
const desktopDecls = { ...dimScope, ...Object.fromEntries(desktopGroups.flatMap((g) => g.tokens.map((t) => [t.name, t.value]))) };
/** Evaluate rem / var() / calc() arithmetic to px. */
function toPx(v, scope, depth = 0) {
  if (depth > 8) return null;
  let s = v.replace(/var\((--[\w-]+)\)/g, (_, n) => {
    const r = scope[n] != null ? toPx(scope[n], scope, depth + 1) : null;
    return r == null ? "NaN" : String(r);
  });
  s = s.replace(/([\d.]+)rem/g, (_, n) => String(+n * 16)).replace(/([\d.]+)px/g, "$1").replace(/calc\(/g, "(");
  if (!/^[\d.\s()+\-*/]+$/.test(s)) return null;
  try {
    const n = Function(`"use strict";return (${s})`)();
    return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
  } catch {
    return null;
  }
}
const tabletScope = { ...desktopDecls, ...tabletDecls };
const mobileScope = { ...desktopDecls, ...mobileDecls };
const responsive = desktopGroups.flatMap((g) =>
  g.tokens.map((t) => ({
    name: t.name,
    comment: t.comment,
    desktop: { value: t.value, px: toPx(t.value, desktopDecls) },
    tablet: { value: tabletDecls[t.name] ?? t.value, px: toPx(tabletDecls[t.name] ?? t.value, tabletScope), overridden: t.name in tabletDecls },
    mobile: { value: mobileDecls[t.name] ?? t.value, px: toPx(mobileDecls[t.name] ?? t.value, mobileScope), overridden: t.name in mobileDecls },
  }))
);

// ── Tailwind defaults the app builds on (spacing, type scale, weights …) ─
const twPath = "node_modules/tailwindcss/theme.css";
const tw = existsSync(join(ROOT, twPath)) ? Object.fromEntries(decls(block(strip(raw(twPath)), "@theme default")).map(([k, v]) => [k, v])) : {};
const twVersion = existsSync(join(ROOT, "node_modules/tailwindcss/package.json")) ? JSON.parse(raw("node_modules/tailwindcss/package.json")).version : null;

// ── Tier 2 · Typography (one mode per language: Arabic, English) ─────────
const typoCss = raw(TOKENS + "semantic/typography.css");
const typoStripped = strip(typoCss);
const langBlocks = {};
for (const m of typoStripped.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
  const sels = m[1].split(",").map((s) => s.trim());
  for (const sel of sels) {
    const lm = sel.match(/^:lang\((\w+)\)$/);
    const key = lm ? lm[1] : sel === ":root" ? "root" : null;
    if (!key) continue;
    (langBlocks[key] ??= {});
    for (const [k, v] of decls(m[2])) langBlocks[key][k] = v;
  }
}
const typoModes = [
  { mode: "Arabic", lang: "ar", dir: "rtl" },
  { mode: "English", lang: "en", dir: "ltr" },
];
// Tier 1 · typography primitives (our closed scale in primitives.css).
const typoPrim = raw(TOKENS + "primitives/typography.css");
const typeDecls = Object.fromEntries([...strip(typoPrim).matchAll(/(--(?:font-family|font-size|font-weight|line-height|letter-spacing)-[\w-]+)\s*:\s*([^;]+);/g)].filter((m) => !m[2].includes("initial")).map((m) => [m[1], m[2].trim()]));
const sizeSteps = Object.keys(typeDecls).filter((k) => k.startsWith("--font-size-")).map((k) => k.slice("--font-size-".length));
const weightNames = Object.keys(typeDecls).filter((k) => k.startsWith("--font-weight-")).map((k) => k.slice("--font-weight-".length));
// A size's own line-height, in px (a unitless one is × its font-size).
const lineHeightPx = (step) => {
  const lh = typeDecls[`--line-height-${step}`];
  return lh.includes("rem") ? toPx(lh, {}) : Math.round(Number(lh) * toPx(typeDecls[`--font-size-${step}`], {}) * 100) / 100;
};
const typography = {
  family: {
    sans: { token: "--font-family-sans", value: typeDecls["--font-family-sans"] ?? null, usedFor: commentOf(typoPrim, "--font-family-sans") },
    mono: { token: "--font-family-mono", value: typeDecls["--font-family-mono"] ?? null, usedFor: commentOf(typoPrim, "--font-family-mono") },
  },
  // Text styles: one class = the four semantic tokens of its name.
  styles: [...typoStripped.slice(typoStripped.indexOf("@theme inline static {")).matchAll(/--text-([\w-]+):\s*var\(--font-size-([\w-]+)\);/g)].map((m) => {
    const name = m[1];
    const root = langBlocks.root ?? {};
    const size = root[`--font-size-${name}`]?.match(/^var\(--font-size-(\w+)\)$/)?.[1] ?? null;
    const weight = root[`--font-weight-${name}`]?.match(/^var\(--font-weight-(\w+)\)$/)?.[1] ?? null;
    const note = typoCss.match(new RegExp(`--text-${name}:[^;]+;\\s*/\\*\\s*(.*?)\\s*\\*/`))?.[1] ?? null;
    return { name, token: `--text-${name}`, utility: `text-${name}`, figma: `text/${name}`, size, weight, usedFor: note };
  }),
  tracking: Object.entries(typeDecls).filter(([k]) => k.startsWith("--letter-spacing-")).map(([k, v]) => ({ token: k, value: v, usedFor: commentOf(typoPrim, k) })),
  // Line-height overrides: the named steps (× the font-size), not a size's own.
  leading: Object.entries(typeDecls).filter(([k]) => k.startsWith("--line-height-") && !sizeSteps.includes(k.slice("--line-height-".length))).map(([k, v]) => ({ token: k, value: v, usedFor: commentOf(typoPrim, k) })),
  // The primitive scale itself, for the Primitives › Typography page.
  sizes: sizeSteps.map((step) => {
    const size = typeDecls[`--font-size-${step}`];
    return { step, token: `--font-size-${step}`, lineHeightToken: `--line-height-${step}`, utility: `text-${step}`, size, sizePx: toPx(size, {}), lineHeight: typeDecls[`--line-height-${step}`], lineHeightPx: lineHeightPx(step), usedFor: commentOf(typoPrim, `--font-size-${step}`) };
  }),
  weights: weightNames.map((w) => ({ name: w, token: `--font-weight-${w}`, utility: `font-${w}`, value: Number(typeDecls[`--font-weight-${w}`]), usedFor: commentOf(typoPrim, `--font-weight-${w}`) })),
};

// Semantic Typography: one token per style and property; each mode points it
// at a primitive. value is what the primitive resolves to, in px where it can.
{
  const SEM_PROPS = ["font-size", "line-height", "font-weight", "letter-spacing"];
  const target = (v) => v?.match(/^var\((--[\w-]+)\)$/)?.[1] ?? null;
  const valueOf = (prim) => {
    const v = typeDecls[prim];
    if (v == null) return null;
    if (prim.startsWith("--font-weight-") || prim.startsWith("--letter-spacing-")) return v;
    const step = prim.match(/^--line-height-(\w+)$/)?.[1];
    if (step && sizeSteps.includes(step)) return `${lineHeightPx(step)}px`;
    if (step) return v;
    return `${toPx(v, {})}px`;
  };
  typography.modes = typoModes;
  typography.semantic = SEM_PROPS.map((group) => ({
    group,
    tokens: typography.styles.map((st) => {
      const token = `--${group}-${st.name}`;
      return {
        token,
        style: st.name,
        modes: typoModes.map((m) => {
          const alias = target((langBlocks[m.lang] ?? {})[token] ?? (langBlocks.root ?? {})[token]);
          return { lang: m.lang, alias, value: valueOf(alias), overridden: token in (langBlocks[m.lang] ?? {}) };
        }),
      };
    }),
  }));
}

// ── Dimension (spacing, border-radius, border-width, icon-size, focus) ────
const aliasOf = (v) => v.match(/^var\((--[\w-]+)\)$/)?.[1] ?? null;
// Figma name of a token: the group, then the step as written in CSS
// (--spacing-1_5 → spacing/1_5, --icon-size-md → icon-size/md).
const FIGMA_GROUPS = ["border-radius", "border-width", "icon-size", "spacing", "focus", "number"];
const figmaOf = (name) => {
  const g = FIGMA_GROUPS.find((x) => name.startsWith(`--${x}-`));
  return g ? `${g}/${name.slice(g.length + 3)}` : name.slice(2);
};
// "Used for" is the comment after each token; spacing steps without one use their section.
const dimGroups = grouped(block(raw(TOKENS + "semantic/dimension.css"), "@theme static"));
const usedFor = (name) => {
  const g = dimGroups.find((x) => x.tokens.some((t) => t.name === name));
  const t = g?.tokens.find((x) => x.name === name);
  if (t?.comment) return t.comment;
  return null;
};
const step = (k, v, utility) => ({ token: k, figma: figmaOf(k), utility, alias: aliasOf(v), value: v, px: toPx(v, dimScope), usedFor: usedFor(k) });

const dimension = {
  // Tier 1: the closed number scale every spacing and radius step aliases.
  number: Object.entries(numberDecls).map(([k, v]) => ({ token: k, figma: "number/" + k.slice("--number-".length), value: v, px: toPx(v, {}) })),
  spacing: {
    token: "--spacing-*",
    steps: Object.entries(dimDecls)
      .filter(([k]) => /^--spacing-\d/.test(k))
      .map(([k, v]) => {
        const s = k.slice("--spacing-".length).replace("_", ".");
        return { ...step(k, v, `p-${s}`), step: s };
      }),
  },
  borderRadius: {
    steps: Object.entries(dimDecls)
      .filter(([k]) => k.startsWith("--border-radius-"))
      .map(([k, v]) => step(k, v, "rounded-" + k.slice("--border-radius-".length))),
  },
  iconSize: {
    steps: Object.entries(dimDecls)
      .filter(([k]) => k.startsWith("--icon-size-"))
      .map(([k, v]) => step(k, v, k.slice(2))),
  },
  focus: {
    steps: Object.entries(dimDecls)
      .filter(([k]) => k.startsWith("--focus-"))
      .map(([k, v]) => step(k, v, "focus-ring")),
  },
  borderWidth: {
    steps: Object.entries(dimDecls)
      .filter(([k]) => k.startsWith("--border-width-"))
      .map(([k, v]) => step(k, v, null)), // no class name here: Tailwind would scan it and emit border-0/1/3
  },
};

// ── Tier 1 · box-shadow + Tier 2 · Elevation (Light · Dark) ──────────────
// primitives/box-shadow.css holds the raw steps; semantic/elevation.css points
// each role at a step in :root (Light) and .dark. The @theme inline block
// only connects the roles to Tailwind's shadow-* classes.
const shadowPrimCss = raw(TOKENS + "primitives/box-shadow.css");
const shadowPrim = decls(block(shadowPrimCss, ":root")).map(([k, v, c]) => ({ token: k, figma: "box-shadow/" + k.slice("--box-shadow-".length), value: v, usedFor: c ?? null }));
const elevCss = raw(TOKENS + "semantic/elevation.css");
const elevLight = grouped(block(elevCss, ":root"));
const elevDark = Object.fromEntries(decls(block(elevCss, ".dark")).map(([k, v]) => [k, v]));
const shadowValue = Object.fromEntries(shadowPrim.map((p) => [p.token, p.value]));
const elevMode = (v) => ({ alias: aliasOf(v), value: shadowValue[aliasOf(v)] ?? v });
const elevation = {
  primitives: shadowPrim.map((p) => ({ ...p, aliasedBy: elevLight.flatMap((g) => g.tokens).flatMap((t) => [[t.name, t.value, ""], [t.name, elevDark[t.name], " (Dark)"]]).filter(([, v]) => v && aliasOf(v) === p.token).map(([n, , m]) => n + m) })),
  groups: elevLight.map((g) => ({
    group: g.title,
    tokens: g.tokens.map((t) => ({
      token: t.name,
      figma: "box-shadow/" + t.name.slice("--box-shadow-".length),
      utility: "shadow-" + t.name.slice("--box-shadow-".length),
      usedFor: t.comment ?? null,
      overridesInDark: t.name in elevDark,
      light: elevMode(t.value),
      dark: elevMode(elevDark[t.name] ?? t.value),
    })),
  })),
};

// ── Drift checks (reported, never auto-fixed) ────────────────────────────
const drift = [];
for (const b of brokenMaps) drift.push({ level: "error", where: "src/app/globals.css", message: b });
const referenced = new Set(semantic.flatMap((g) => g.tokens.flatMap((t) => [t.light.primitive, t.dark.primitive])));
const unused = Object.keys(primitive).filter((k) => !referenced.has(k) && !/^--colors-(white|black)$/.test(k));
if (unused.length) drift.push({ level: "info", where: "primitives/colors.css", message: `${unused.length} primitive steps are not aliased by any semantic token: ${unused.join(", ")}` });
const outOfGamut = Object.values(primitive).filter((p) => !p.inGamut).map((p) => p.name);
if (outOfGamut.length) drift.push({ level: "info", where: "primitives/colors.css", message: `Outside sRGB, the hex shown is clipped: ${outOfGamut.join(", ")}` });
const unresolved = [...semantic, ...componentTokens].flatMap((g) => g.tokens).filter((t) => !t.light.hex || !t.dark.hex).map((t) => t.name);
if (unresolved.length) drift.push({ level: "error", where: "semantic/color.css", message: `Tokens that don't resolve to a primitive: ${unresolved.join(", ")}` });
const failing = (adv) => pairs.filter((p) => p.advisory === adv).flatMap((p) => ["light", "dark"].filter((m) => p[m] && !p[m].pass).map((m) => `${p.fg} on ${p.bg} (${m} ${p[m].ratio}:1 < ${p.min})`));
if (failing(false).length) drift.push({ level: "warn", where: "semantic/color.css", message: `Contrast below AA: ${failing(false).join("; ")}` });
if (failing(true).length) drift.push({ level: "info", where: "semantic/color.css", message: `Advisory (edges): ${failing(true).join("; ")}` });
// Each `--*` token in tokens/*.css must appear on a page: list any the JSON above didn't pick up.
const covered = new Set([...Object.keys(primitive), ...Object.keys(tokenByName), ...exposed, ...responsive.map((d) => d.name), ...Object.keys(dimScope), ...opacity.map((o) => o.token), ...Object.keys(typeDecls), ...shadowPrim.map((p) => p.token), ...elevation.groups.flatMap((g) => g.tokens.map((t) => t.token)), "--color-*", "--spacing", "--radius-*", "--breakpoint-*", ...breakpoints.map((b) => b.token), "--text-*", "--font-weight-*", "--leading-*", "--tracking-*", "--font-*"]);
for (const s of Object.values(langBlocks)) for (const k of Object.keys(s)) covered.add(k);
// The class map in primitives/typography.css (text-sm, leading-tight …) adds no tokens.
for (const [k] of decls(block(strip(raw(TOKENS + "primitives/typography.css")), "@theme inline"))) covered.add(k);
for (const st of typography.styles) for (const sfx of ["", "--line-height", "--font-weight", "--letter-spacing"]) covered.add(st.token + sfx);
for (const f of ALL_FILES) {
  for (const m of strip(raw(f)).matchAll(/(--[\w-*]+)\s*:/g)) {
    if (!covered.has(m[1])) drift.push({ level: "warn", where: f.slice(TOKENS.length), message: `${m[1]} isn't shown on any Foundations page` });
  }
}

// ── Icons: every lucide-react import under src/ ─────────────────────────
function walk(dir, files = []) {
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) {
      // Brand art (landing page, logo) isn't part of the product icon set, like check:scales.
      if (e === "stories" || e === "node_modules" || e === "landing" || e === "brand") continue;
      walk(p, files);
    } else if (/\.(tsx?|jsx?)$/.test(e) && !/\.stories\./.test(e)) files.push(p);
  }
  return files;
}
const iconUse = {};
for (const file of walk(join(ROOT, "src"))) {
  const src = readFileSync(file, "utf8");
  for (const m of src.matchAll(/import\s+(type\s+)?\{([^}]*)\}\s+from\s+["']lucide-react["']/g)) {
    if (m[1]) continue;
    for (const spec of m[2].split(",")) {
      const s = spec.trim();
      if (!s || s.startsWith("type ")) continue;
      const name = s.split(/\s+as\s+/)[0].trim();
      if (!/^[A-Z]/.test(name) || name === "LucideIcon" || name === "LucideProps" || name === "Icon") continue;
      (iconUse[name] ??= new Set()).add(relative(ROOT, file));
    }
  }
}
const iconNames = Object.keys(iconUse).sort();
// lucide's own name for each icon (chart-column, volume-2), the name on lucide.dev.
// Read from the rendered SVG, which carries it as a class: lucide-chart-column.
const { createElement } = await import("react");
const { renderToStaticMarkup } = await import("react-dom/server");
const lucide = await import("lucide-react");
const lucideName = (n) => (lucide[n] ? renderToStaticMarkup(createElement(lucide[n])).match(/lucide-(?!lucide)([a-z0-9-]+)/)?.[1] ?? null : null);
const icons = iconNames.map((n) => ({ name: n, lucide: lucideName(n), files: [...iconUse[n]].sort() }));

const tokens = {
  $schema: "Generated by scripts/tokens-to-json.mjs. Don't edit by hand.",
  sources: [...ALL_FILES, "src/app/globals.css", `${twPath} (tailwindcss ${twVersion})`],
  primitives: ramps,
  opacity,
  color: { groups: semantic, components: componentTokens, pairs },
  responsive,
  breakpoints,
  typography,
  dimension,
  elevation,
  icons,
  drift,
};

const json = JSON.stringify(tokens, null, 2) + "\n";
const iconsTs =
  "// Generated by scripts/tokens-to-json.mjs from the lucide-react imports in src/. Don't edit by hand.\n" +
  "import type { LucideIcon } from \"lucide-react\";\n" +
  `import {\n${iconNames.map((n) => `  ${n},`).join("\n")}\n} from "lucide-react";\n\n` +
  `export const usedIcons: Record<string, LucideIcon> = {\n${iconNames.map((n) => `  ${n},`).join("\n")}\n};\n`;

const outputs = [
  [OUT + "tokens.json", json],
  [OUT + "icons.ts", iconsTs],
];
if (check) {
  const stale = outputs.filter(([p, c]) => !existsSync(join(ROOT, p)) || raw(p) !== c).map(([p]) => p);
  if (stale.length) {
    console.error(`Stale token docs: ${stale.join(", ")}. Run npm run tokens:json and commit.`);
    process.exit(1);
  }
  console.log("token json up to date");
} else {
  mkdirSync(join(ROOT, OUT), { recursive: true });
  for (const [p, c] of outputs) writeFileSync(join(ROOT, p), c);
  console.log(`tokens.json: ${ramps.length} ramps, ${Object.keys(tokenByName).length} semantic, ${pairs.length} pairs, ${responsive.length} responsive, ${icons.length} icons, ${drift.length} drift notes`);
}
