import { useState, type ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ArrowDown, ArrowRight, Check, CircleAlert, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/atoms/input";
import { Callout, Mono, Page, Panel, Section, Rich, TABLE_HEAD } from "@/stories/kit/docs";
import { useT } from "@/stories/kit/env";
import { tokens } from "../tokens";

// The page for docs/design-system/00-rules/naming.md. Same tree as the docs:
// 00-rules/naming.md ↔ stories/foundations/rules/Naming.stories.tsx.
// Every token name on this page comes from the code (generated/tokens.json)
// or is one of the ✗ examples of a rule.

type L = { ar: string; en: string };
type Level = "category" | "property" | "role" | "emphasis" | "state" | "step";

/* ── Data from the code ───────────────────────────────────────────────────── */

const COLOR_TOKENS = tokens.color.groups.flatMap((g) => g.tokens);
const COLOR_NAMES = new Set(COLOR_TOKENS.map((x) => x.name));
const COUNT_BY_PROPERTY: Record<string, number> = Object.fromEntries(tokens.color.groups.map((g) => [g.title, g.tokens.length]));
const colorToken = (name: string) => COLOR_TOKENS.find((x) => x.name === name);
const BRAND_SOLID = colorToken("--color-bg-brand-solid");
const fontSizeBody = tokens.typography.semantic.find((g) => g.group === "font-size")?.tokens.find((x) => x.token === "--font-size-body");
const BODY_ALIAS = fontSizeBody?.modes[0]?.alias ?? "--font-size-sm";
const BODY_PX = tokens.typography.sizes.find((z) => z.token === BODY_ALIAS)?.sizePx ?? 14;

/* ── The word lists (00-rules/naming.md › Words) ──────────────────────────── */

const PROPERTIES: { word: string; means: L; tailwind: string }[] = [
  { word: "bg", means: { ar: "لون الخلفية", en: "Background fill" }, tailwind: "--background-color-*" },
  { word: "text", means: { ar: "لون النص", en: "Text color" }, tailwind: "--text-color-*" },
  { word: "icon", means: { ar: "لون الأيقونة. utility خاص بمسار بيحط color، والأيقونات بترسم بـ currentColor", en: "Icon color. Masar's own utility sets color, which icons draw with (currentColor)" }, tailwind: "--icon-color-*" },
  { word: "border", means: { ar: "الحدود والفواصل وحلقة الـ focus", en: "Borders, dividers and the focus ring" }, tailwind: "--border-color-*" },
  { word: "chart", means: { ar: "علامات الرسوم البيانية: fill وstroke ونقط الـ legend", en: "Data marks: fill, stroke and legend dots" }, tailwind: "--color-*" },
];

const ROLE_GROUPS: { name: L; words: string[]; with: string[]; note?: L }[] = [
  { name: { ar: "الأسطح", en: "Surfaces" }, words: ["sunken", "page", "surface", "raised", "inverse", "overlay"], with: ["bg"], note: { ar: "من الأوطى للأعلى: sunken ← page ← surface ← raised", en: "Lowest to highest: sunken → page → surface → raised" } },
  { name: { ar: "التدرّج", en: "Hierarchy" }, words: ["default", "secondary", "tertiary", "placeholder", "disabled"], with: ["text", "icon"], note: { ar: "الـ icon مالوش placeholder", en: "icon has no placeholder" } },
  { name: { ar: "الخطوط", en: "Lines" }, words: ["default", "subtle", "strong", "focus"], with: ["border"] },
  { name: { ar: "البراند", en: "Brand" }, words: ["brand"], with: ["bg", "text", "icon", "border"] },
  { name: { ar: "الحالات", en: "Status" }, words: ["success", "warning", "danger", "info", "neutral"], with: ["bg", "text", "icon", "border"] },
  { name: { ar: "فوق fill", en: "On a fill" }, words: ["on-brand", "on-success", "on-warning", "on-danger", "on-info", "on-neutral", "on-inverse"], with: ["text"] },
];
const EMPHASIS: { word: string; means: L }[] = [
  { word: "solid", means: { ar: "اللون كامل. النص اللي فوقه بيستخدم on-<role>", en: "The full color. Text on it uses on-<role>" } },
  { word: "subtle", means: { ar: "درجة فاتحة من اللون. النص اللي فوقه بيستخدم text-<role>", en: "A light tint. Text on it uses text-<role>" } },
];
const STATES: { word: string; means: L }[] = [
  { word: "hover", means: { ar: "تحت الماوس", en: "Under the pointer" } },
  { word: "pressed", means: { ar: "وهو متداس عليه (بس لو مختلف عن hover)", en: "While pressed (only when it differs from hover)" } },
];

/* ── Levels: one color each, used by every diagram on the page ─────────────── */

const LEVELS: Record<Level, { label: L; chip: string; bar: string }> = {
  category: { label: { ar: "category", en: "category" }, chip: "bg-neutral-subtle text-neutral", bar: "bg-neutral-solid" },
  property: { label: { ar: "property", en: "property" }, chip: "bg-info-subtle text-info", bar: "bg-info-solid" },
  role: { label: { ar: "role", en: "role" }, chip: "bg-brand-subtle text-brand", bar: "bg-brand-solid" },
  emphasis: { label: { ar: "emphasis", en: "emphasis" }, chip: "bg-success-subtle text-success", bar: "bg-success-solid" },
  state: { label: { ar: "state", en: "state" }, chip: "bg-warning-subtle text-warning", bar: "bg-warning-solid" },
  step: { label: { ar: "step", en: "step" }, chip: "bg-danger-subtle text-danger", bar: "bg-danger-solid" },
};

/* ── Reading a color name ─────────────────────────────────────────────────── */

type Part = { level: Level; word: string };
type Problem = { rule: number | null; text: L };
type Parsed = { parts: Part[]; problems: Problem[]; prefix: string; kind: "color" | "other" | "empty" };

const ROLES_FOR = (property: string) => ROLE_GROUPS.filter((g) => g.with.includes(property)).flatMap((g) => g.words).filter((w) => !(property === "icon" && w === "placeholder"));
const HAS_STRENGTHS = new Set(["brand", "success", "warning", "danger", "info", "neutral"]);
const COMPONENT_WORDS = new Set(["button", "card", "popover", "sidebar", "dialog", "modal", "tooltip", "menu", "table", "input", "badge", "nav", "header"]);
const LOOKS_WORDS = /^(gray|grey|blue|red|green|amber|orange|violet|magenta|gold|white|black|light|dark)$|^\d{2,3}$/;
const ABBREVIATIONS = new Set(["fg", "brdr", "sec", "txt", "bkg", "bgc", "clr", "prim"]);

function parseName(input: string): Parsed {
  let name = input.trim();
  if (!name) return { parts: [], problems: [], prefix: "", kind: "empty" };
  const problems: Problem[] = [];
  if (/[A-Z_]/.test(name)) problems.push({ rule: 11, text: { ar: "حروف صغيرة بس، والكلمات بينها -", en: "Lowercase only, words joined by -" } });
  name = name.toLowerCase().replace(/_/g, "-");
  // A Figma path (bg/brand/solid) or a class (bg-brand-solid) reads as the CSS name.
  if (!name.startsWith("--")) name = "--color-" + name.replace(/\//g, "-");
  if (!name.startsWith("--color-")) return { parts: [], problems, prefix: name, kind: "other" };
  const words = name.slice("--color-".length).split("-").filter(Boolean);
  const parts: Part[] = [{ level: "category", word: "color" }];
  const [property, ...rest] = words;
  if (!PROPERTIES.some((p) => p.word === property)) {
    problems.push({ rule: null, text: { ar: `"${property ?? ""}" مش property. الـ properties هي bg · text · icon · border · chart`, en: `"${property ?? ""}" isn't a property. The properties are bg · text · icon · border · chart` } });
    return { parts: [...parts, ...words.map((w) => ({ level: "role" as const, word: w }))], problems, prefix: "--", kind: "color" };
  }
  parts.push({ level: "property", word: property });
  if (property === "chart") {
    const n = rest.join("-");
    parts.push({ level: "step", word: n });
    if (!/^[1-6]$/.test(n)) problems.push({ rule: null, text: { ar: "chart بياخد رقم من 1 لـ 6", en: "chart takes a number from 1 to 6" } });
    return { parts, problems, prefix: "--", kind: "color" };
  }
  let state: string | undefined;
  let emphasis: string | undefined;
  // "default" after a full name is a resting state spelled out (rule 9); text-default and border-default are roles.
  if (rest.length > 1 && rest[rest.length - 1] === "default") {
    state = rest.pop();
    problems.push({ rule: 9, text: { ar: "الحالة العادية مالهاش كلمة: شيل default", en: "The resting state has no word: drop default" } });
  }
  if (!state && rest.length > 1 && STATES.some((s) => s.word === rest[rest.length - 1])) state = rest.pop();
  if (rest.length > 1 && EMPHASIS.some((e) => e.word === rest[rest.length - 1])) emphasis = rest.pop();
  const role = rest.join("-");
  parts.push({ level: "role", word: role });
  if (emphasis) parts.push({ level: "emphasis", word: emphasis });
  if (state) parts.push({ level: "state", word: state });

  if (!ROLES_FOR(property).includes(role)) {
    const bad = rest.find((w) => COMPONENT_WORDS.has(w));
    const looks = rest.find((w) => LOOKS_WORDS.test(w));
    const abbr = rest.find((w) => ABBREVIATIONS.has(w));
    if (bad) problems.push({ rule: 2, text: { ar: `"${bad}" اسم component. الـ semantic tier بيوصف الدور مش المكوّن`, en: `"${bad}" is a component name. The semantic tier names the role, not the component` } });
    else if (looks === "dark" || looks === "light") problems.push({ rule: 3, text: { ar: "الـ mode بيغيّر القيمة مش الاسم", en: "A mode changes the value, never the name" } });
    else if (looks) problems.push({ rule: 1, text: { ar: `"${looks}" بيقول شكله إيه، مش بيستخدم في إيه`, en: `"${looks}" says what it looks like, not how it's used` } });
    else if (rest.includes("primary")) problems.push({ rule: 4, text: { ar: "primary بيقول حاجتين. استخدم brand أو default", en: "primary means two things. Use brand or default" } });
    else if (rest.includes("foreground")) problems.push({ rule: 5, text: { ar: "النص فوق fill بيبدأ بـ on-", en: "Text on a fill starts with on-" } });
    else if (abbr) problems.push({ rule: 6, text: { ar: `"${abbr}" اختصار. الاختصار الوحيد هو bg`, en: `"${abbr}" is an abbreviation. bg is the only one` } });
    else problems.push({ rule: 8, text: { ar: `"${role}" مش في لستة الـ roles بتاعة ${property}. يا الاسم غلط، يا الكلمة تدخل naming.md الأول`, en: `"${role}" isn't a ${property} role. Either the name is wrong or the word goes into naming.md first` } });
  } else if (emphasis && !(property === "bg" && HAS_STRENGTHS.has(role))) {
    problems.push({ rule: null, text: { ar: `${property}-${role} ليه قوة واحدة بس: شيل ${emphasis}`, en: `${property}-${role} has one strength: drop ${emphasis}` } });
  } else if (!emphasis && property === "bg" && HAS_STRENGTHS.has(role)) {
    problems.push({ rule: null, text: { ar: `bg-${role} ليه قوتين: محتاج solid أو subtle`, en: `bg-${role} has two strengths: it needs solid or subtle` } });
  }
  return { parts, problems, prefix: "--", kind: "color" };
}

const PROPERTY_SAYS: Record<string, L> = {
  bg: { ar: "الخلفية", en: "the background" },
  text: { ar: "النص", en: "the text" },
  icon: { ar: "الأيقونة", en: "the icon" },
  border: { ar: "الحد", en: "the border" },
  chart: { ar: "علامة في chart", en: "a chart mark" },
};
const EMPHASIS_SAYS: Record<string, L> = { solid: { ar: "اللون كامل", en: "the full color" }, subtle: { ar: "النسخة الفاتحة", en: "the light version" } };
const STATE_SAYS: Record<string, L> = { hover: { ar: "تحت الماوس", en: "under the pointer" }, pressed: { ar: "وهو متداس عليه", en: "while pressed" } };

/** "the background, for danger, the light version, under the pointer" */
function sentence(parts: Part[]): L {
  const get = (l: Level) => parts.find((p) => p.level === l)?.word;
  const property = get("property") ?? "";
  const role = get("role");
  const emphasis = get("emphasis");
  const state = get("state");
  const step = get("step");
  const pieces: L[] = [PROPERTY_SAYS[property] ?? { ar: property, en: property }];
  if (step) pieces.push({ ar: `رقم ${step}`, en: `number ${step}` });
  if (role) pieces.push(role.startsWith("on-") ? { ar: `فوق fill الـ ${role.slice(3)}`, en: `on a ${role.slice(3)} fill` } : { ar: `لـ ${role}`, en: `for ${role}` });
  if (emphasis) pieces.push(EMPHASIS_SAYS[emphasis]);
  if (state) pieces.push(STATE_SAYS[state] ?? { ar: "في الحالة العادية", en: "at rest" });
  return { ar: pieces.map((p) => p.ar).join("، "), en: pieces.map((p) => p.en).join(", ") };
}

/** Copy with `code` spans: each one becomes a Mono, isolated from the RTL text around it. */

/* ── Pieces ───────────────────────────────────────────────────────────────── */

/** A token name drawn as colored parts, always left to right. */
function NameParts({ parts, prefix = "--", size = "sm" }: { parts: Part[]; prefix?: string; size?: "sm" | "lg" }) {
  return (
    <span dir="ltr" className={cn("inline-flex flex-wrap items-center font-mono", size === "lg" ? "gap-1 text-title" : "gap-0.5 text-body")}>
      {prefix && <span className="text-tertiary">{prefix}</span>}
      {parts.map((p, i) => (
        <span key={i} className="inline-flex items-center gap-0.5">
          {i > 0 && <span className="text-tertiary">-</span>}
          <span className={cn("rounded-md", size === "lg" ? "px-2 py-1" : "px-1", LEVELS[p.level].chip)}>{p.word || "…"}</span>
        </span>
      ))}
    </span>
  );
}

const split = (name: string, levels: Level[]): Part[] => {
  // "--color-bg-brand-solid-hover" with [category, property, role, emphasis, state].
  const words = name.replace(/^--/, "").split("-");
  const n = levels.length;
  const head = words.slice(0, n - 1);
  const tail = words.slice(n - 1).join("-");
  return [...head, tail].map((w, i) => ({ level: levels[i], word: w }));
};

/** "--border-radius-md" → border-radius (category) + md (step). */
const stepParts = (name: string): Part[] => {
  const words = name.replace(/^--/, "").split("-");
  return [
    { level: "category", word: words.slice(0, -1).join("-") },
    { level: "step", word: words[words.length - 1] },
  ];
};

function Arrow() {
  return (
    <>
      <ArrowDown aria-hidden className="mx-auto icon-size-md icon-tertiary laptop:hidden" />
      <ArrowRight aria-hidden className="hidden icon-size-md icon-tertiary laptop:block rtl:-scale-x-100" />
    </>
  );
}

function Verdict({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <div className={cn("flex items-start gap-2 rounded-lg px-3 py-2 text-body", ok ? "bg-success-subtle" : "bg-danger-subtle")}>
      {ok ? <Check aria-hidden className="mt-0.5 icon-size-sm shrink-0 icon-success" /> : <X aria-hidden className="mt-0.5 icon-size-sm shrink-0 icon-danger" />}
      <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 gap-y-1 text-default">{children}</div>
    </div>
  );
}

function Th({ children, className }: { children: ReactNode; className?: string }) {
  return <th className={cn("px-4 py-2 text-start text-label text-tertiary", className)}>{children}</th>;
}
function Td({ children, className }: { children: ReactNode; className?: string }) {
  return <td className={cn("px-4 py-3 align-top text-body", className)}>{children}</td>;
}

/* ── 01 · Tiers ───────────────────────────────────────────────────────────── */

function Tiers() {
  const t = useT();
  const tiers: { n: string; name: L; holds: L; modes: L; names: string[]; shape: string; who: L }[] = [
    {
      n: "1",
      name: { ar: "Primitives", en: "Primitives" },
      holds: { ar: "قيم خام من غير معنى: درجة لون، رقم، مقاس خط.", en: "Raw values with no meaning: a color step, a number, a font size." },
      modes: { ar: "collection واحدة، من غير modes", en: "One collection, no modes" },
      names: ["--colors-brand-700", "--number-16", "--font-size-sm", "--opacity-50"],
      shape: "category / step",
      who: { ar: "بيقرا منها الـ semantic tier بس", en: "Read only by the semantic tier" },
    },
    {
      n: "2",
      name: { ar: "Semantic", en: "Semantic" },
      holds: { ar: "المعنى: كل token بيشاور على primitive، والـ mode بيغيّر هو بيشاور على أنهي واحد.", en: "Meaning: each token aliases a primitive, and a mode switches which one." },
      modes: { ar: "4 collections: Color · Typography · Responsive · Dimension", en: "4 collections: Color · Typography · Responsive · Dimension" },
      names: ["--color-bg-brand-solid", "--color-text-secondary", "--spacing-4", "--font-size-body"],
      shape: "category / property / role / emphasis / state",
      who: { ar: "الـ components بتستخدمه", en: "Used by components" },
    },
    {
      n: "3",
      name: { ar: "Components", en: "Components" },
      holds: { ar: "الاستثناء: token لمكوّن معيّن، بس لما مفيش semantic token ينفع (rule 10).", en: "The exception: a token for one component, only where no semantic token fits (rule 10)." },
      modes: { ar: "بياخد الـ modes من الـ semantic tier", en: "Inherits the semantic tier's modes" },
      names: ["--plate-bg", "--plate-border", "--map-marker-success", "--map-marker-ring-selected"],
      shape: "component / part",
      who: { ar: "الشاشات بتستخدم الـ components", en: "Screens use the components" },
    },
  ];
  return (
    <Section
      n="01"
      title={{ ar: "التلات tiers", en: "The three tiers" }}
      description={{
        ar: "كل token قاعد في tier واحد، وكل tier بيقرا من اللي قبله بس. الاسم بيتغيّر شكله من tier للتاني: الـ primitive بيقول القيمة، والـ semantic بيقول المعنى.",
        en: "Every token sits in one tier, and each tier reads only from the one before it. The shape of the name changes with the tier: a primitive names the value, a semantic token names the meaning.",
      }}
    >
      <div className="grid items-center gap-3 laptop:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)]">
        {tiers.map((tier, i) => (
          <div key={tier.n} className="contents">
            {i > 0 && <Arrow />}
            <Panel className="flex h-full flex-col p-5">
              <div className="flex items-center gap-2">
                <span className="grid size-6 place-items-center rounded-full bg-brand-solid text-label text-on-brand tabular-nums">{tier.n}</span>
                <span className="text-subtitle">{t(tier.name)}</span>
              </div>
              <p className="mt-3 text-body text-secondary">{t(tier.holds)}</p>
              <p className="mt-2 text-caption text-tertiary">{t(tier.modes)}</p>
              <ul className="mt-4 space-y-1">
                {tier.names.map((x) => (
                  <li key={x}>
                    <Mono className="text-body">{x}</Mono>
                  </li>
                ))}
              </ul>
              <div className="mt-auto pt-4">
                <div className="rounded-lg bg-sunken px-3 py-2">
                  <div className="text-caption text-tertiary">{t({ ar: "شكل الاسم", en: "Name shape" })}</div>
                  <Mono className="text-label">{tier.shape}</Mono>
                </div>
                <p className="mt-3 text-caption text-tertiary">{t(tier.who)}</p>
              </div>
            </Panel>
          </div>
        ))}
      </div>

      <Panel className="mt-4 p-5">
        <div className="text-label text-tertiary">{t({ ar: "قيمة واحدة من أولها لآخرها", en: "One value, end to end" })}</div>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
          <Mono className="rounded-md bg-sunken px-2 py-1 text-body">{BRAND_SOLID?.light.primitive ?? "--colors-brand-700"}</Mono>
          <ArrowRight aria-hidden className="icon-size-sm icon-tertiary rtl:-scale-x-100" />
          <Mono className="rounded-md bg-brand-subtle px-2 py-1 text-body text-brand">--color-bg-brand-solid</Mono>
          <ArrowRight aria-hidden className="icon-size-sm icon-tertiary rtl:-scale-x-100" />
          <Mono className="rounded-md bg-sunken px-2 py-1 text-body">bg-brand-solid</Mono>
          <ArrowRight aria-hidden className="icon-size-sm icon-tertiary rtl:-scale-x-100" />
          <span className="rounded-lg bg-brand-solid px-3 py-1.5 text-body-strong text-on-brand">{t({ ar: "إضافة مركبة", en: "Add vehicle" })}</span>
        </div>
        <p className="mt-3 text-caption text-tertiary">
          <Rich s={t({
            ar: `في الـ Dark، نفس الاسم بيشاور على \`${BRAND_SOLID?.dark.primitive ?? "--colors-brand-400"}\`. الاسم ثابت، والـ mode هو اللي بيغيّر القيمة (rule 3).`,
            en: `In Dark the same name points at \`${BRAND_SOLID?.dark.primitive ?? "--colors-brand-400"}\`. The name stays; the mode changes the value (rule 3).`,
          })} />
        </p>
      </Panel>
    </Section>
  );
}

/* ── 02 · Anatomy ─────────────────────────────────────────────────────────── */

const EXAMPLE = "--color-bg-brand-solid-hover";
const EXAMPLE_PARTS = split(EXAMPLE, ["category", "property", "role", "emphasis", "state"]);

function Anatomy() {
  const t = useT();
  const rows: { level: Level; required: L; answers: L }[] = [
    { level: "category", required: { ar: "دايمًا", en: "Always" }, answers: { ar: "نوع الـ token إيه؟ في Figma هو الـ collection", en: "What kind of token? In Figma it's the collection" } },
    { level: "property", required: { ar: "دايمًا", en: "Always" }, answers: { ar: "بيتحط فين؟ خلفية، نص، أيقونة، حد", en: "Where does it go? Background, text, icon, border" } },
    { level: "role", required: { ar: "دايمًا", en: "Always" }, answers: { ar: "معناه إيه؟ surface، brand، danger", en: "What does it mean? Surface, brand, danger" } },
    { level: "emphasis", required: { ar: "لو الـ role ليه أكتر من قوة", en: "When the role has more than one strength" }, answers: { ar: "صوته عالي قد إيه؟", en: "How loud?" } },
    { level: "state", required: { ar: "لما نحتاجه بس", en: "Only when needed" }, answers: { ar: "أنهي تفاعل؟", en: "Which interaction?" } },
  ];
  const shorter = [
    { name: "--color-text-secondary", levels: ["category", "property", "role"] as Level[], note: { ar: "من غير emphasis ولا state", en: "No emphasis, no state" } },
    { name: "--color-bg-surface-hover", levels: ["category", "property", "role", "state"] as Level[], note: { ar: "state من غير emphasis", en: "A state without emphasis" } },
    { name: "--color-text-on-brand", levels: ["category", "property", "role"] as Level[], note: { ar: "role من كلمتين: on-brand", en: "A two-word role: on-brand" } },
    { name: "--color-bg-danger-subtle", levels: ["category", "property", "role", "emphasis"] as Level[], note: { ar: "emphasis من غير state", en: "Emphasis without a state" } },
  ];
  const scales = [
    { name: "--spacing-1_5", cls: "p-1.5" },
    { name: "--border-radius-md", cls: "rounded-md" },
    { name: "--icon-size-md", cls: "icon-size-md" },
    { name: "--opacity-50", cls: "opacity-50" },
  ];
  return (
    <Section
      n="02"
      title={{ ar: "تشريح الاسم", en: "Anatomy of a name" }}
      description={{
        ar: "الاسم بيتقري من العام للخاص: الأول بيتحط فين، وبعدين معناه، وبعدين قد إيه وإمتى. كل level ليه لستة كلمات مقفولة.",
        en: "A name reads from general to specific: where it goes, then what it means, then how loud and when. Each level has a closed list of words.",
      }}
    >
      <Panel>
        <div className="bg-sunken px-4 py-10">
          <div dir="ltr" className="flex flex-wrap items-start justify-center gap-x-1 gap-y-4 font-mono">
            <span className="pt-1 text-subtitle text-tertiary tablet:pt-2 tablet:text-title">--</span>
            {EXAMPLE_PARTS.map((p, i) => (
              <div key={p.level} className="flex items-start gap-1">
                {i > 0 && <span className="pt-1 text-subtitle text-tertiary tablet:pt-2 tablet:text-title">-</span>}
                <div className="flex flex-col items-center">
                  <span className={cn("rounded-lg px-2 py-1 text-subtitle tablet:text-heading", LEVELS[p.level].chip)}>{p.word}</span>
                  <span className={cn("mt-2 h-1 w-full rounded-full", LEVELS[p.level].bar)} />
                  <span className="mt-2 font-sans text-label text-default">{p.level}</span>
                  <span className="font-sans text-caption text-tertiary">{i < 3 ? "required" : "optional"}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="grid gap-px border-t border-subtle bg-sunken tablet:grid-cols-3">
          {[
            { k: { ar: "Figma", en: "Figma" }, v: "Color › bg/brand/solid/hover" },
            { k: { ar: "CSS variable", en: "CSS variable" }, v: EXAMPLE },
            { k: { ar: "Tailwind class", en: "Tailwind class" }, v: colorToken(EXAMPLE)?.utility[0] ?? "bg-brand-solid-hover" },
          ].map((x) => (
            <div key={x.v} className="bg-surface px-5 py-3">
              <div className="text-caption text-tertiary">{t(x.k)}</div>
              <Mono className="text-body-strong">{x.v}</Mono>
            </div>
          ))}
        </div>
        <div className="border-t border-subtle px-5 py-3 text-body text-secondary">
          <span className="text-tertiary">{t({ ar: "بيتقري: ", en: "Reads as: " })}</span>
          {t(sentence(EXAMPLE_PARTS))}.
        </div>
      </Panel>

      <Panel className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[36rem]">
          <thead className={TABLE_HEAD}>
            <tr>
              <Th>{t({ ar: "Level", en: "Level" })}</Th>
              <Th>{t({ ar: "إمتى", en: "Required" })}</Th>
              <Th>{t({ ar: "بيجاوب على", en: "What it answers" })}</Th>
              <Th>{t({ ar: "في المثال", en: "In the example" })}</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.level} className="border-t border-subtle">
                <Td>
                  <span className="inline-flex items-center gap-2">
                    <span aria-hidden className={cn("size-2.5 rounded-full", LEVELS[r.level].bar)} />
                    <Mono className="text-body-strong">{r.level}</Mono>
                  </span>
                </Td>
                <Td className="text-secondary">{t(r.required)}</Td>
                <Td className="text-secondary">{t(r.answers)}</Td>
                <Td>
                  <Mono className={cn("rounded-md px-1", LEVELS[r.level].chip)}>{EXAMPLE_PARTS.find((p) => p.level === r.level)?.word}</Mono>
                </Td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <div className="mt-4 grid gap-4 laptop:grid-cols-2">
        <Panel className="p-5">
          <div className="text-body-strong">{t({ ar: "أسامي أقصر", en: "Shorter names" })}</div>
          <p className="mt-1 text-caption text-tertiary">{t({ ar: "الـ levels الاختيارية بتختفي لما مش محتاجينها.", en: "The optional levels drop out when they aren't needed." })}</p>
          <ul className="mt-4 space-y-3">
            {shorter.map((s) => (
              <li key={s.name} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                <NameParts parts={split(s.name, s.levels)} />
                <span className="text-caption text-tertiary">{t(s.note)}</span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel className="p-5">
          <div className="text-body-strong">{t({ ar: "الـ scale tokens: category / step", en: "Scale tokens: category / step" })}</div>
          <p className="mt-1 text-caption text-tertiary">
            <Rich s={t({
              ar: "الـ step بيتكتب زي ما هو في Figma والـ CSS. اسم الـ CSS ماينفعش فيه نقطة، فـ 1.5 بتبقى 1_5.",
              en: "The step is written the same in Figma and CSS. A CSS name can't hold a dot, so 1.5 is 1_5.",
            })} />
          </p>
          <ul className="mt-4 space-y-3">
            {scales.map((s) => (
              <li key={s.name} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                <NameParts parts={stepParts(s.name)} />
                <Mono className="text-caption text-tertiary">{s.cls}</Mono>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="mt-4 grid gap-3 tablet:grid-cols-2">
        <Callout title={t({ ar: "الـ category هو الـ collection", en: "The category is the collection" })}>
          <Rich s={t({
            ar: "في Figma الـ category هو اسم الـ collection، فاسم الـ variable بيبدأ من الـ property. الكود مافيهوش collections، فالـ category بيتكتب في الـ CSS variable. ده كمان بيفصل `--color-text-secondary` (لون) عن `--text-body` (text style).",
            en: "In Figma the category is the collection, so the variable's name starts at the property. Code has no collections, so the category is written into the CSS variable. It also keeps `--color-text-secondary` (a color) apart from `--text-body` (a text style).",
          })} />
        </Callout>
        <Callout title={t({ ar: "colors بالجمع للـ primitives", en: "Plural colors for primitives" })}>
          <Rich s={t({
            ar: "الـ primitives بتستخدم `--colors-<hue>-<step>` (`--colors-brand-700`)، فالـ primitive والـ semantic عمرهم ما يبدأوا بنفس الـ prefix.",
            en: "Primitive colors use `--colors-<hue>-<step>` (`--colors-brand-700`), so a primitive and a semantic color never share a prefix.",
          })} />
        </Callout>
      </div>
    </Section>
  );
}

/* ── 03 · Typography ──────────────────────────────────────────────────────── */

function Typography() {
  const t = useT();
  const chain: { tier: L; name: string; parts: Part[]; note: L }[] = [
    { tier: { ar: "Primitive", en: "Primitive" }, name: BODY_ALIAS, parts: stepParts(BODY_ALIAS).map((p) => (p.level === "category" ? { ...p, level: "property" as const } : p)), note: { ar: `قيمة ثابتة: ${BODY_PX}px`, en: `A fixed value: ${BODY_PX}px` } },
    { tier: { ar: "Semantic", en: "Semantic" }, name: "--font-size-body", parts: [{ level: "property", word: "font-size" }, { level: "role", word: "body" }], note: { ar: "اسم الـ style. الـ mode بتاع اللغة بيختار الـ primitive", en: "The style's name. A language mode picks the primitive" } },
    { tier: { ar: "Class", en: "Class" }, name: "text-body", parts: [{ level: "property", word: "text" }, { level: "role", word: "body" }], note: { ar: "بيحط font-size وline-height وfont-weight وletter-spacing مرة واحدة", en: "Sets font-size, line-height, font-weight and letter-spacing at once" } },
  ];
  const groups: { group: string; primitive: string; semantic: string; cls: string }[] = [
    { group: "text-styles", primitive: "—", semantic: "--text-heading", cls: "text-heading" },
    { group: "font-family", primitive: "--font-family-sans", semantic: "—", cls: "font-sans" },
    { group: "font-size", primitive: "--font-size-2xl", semantic: "--font-size-heading", cls: "—" },
    { group: "line-height", primitive: "--line-height-2xl · --line-height-tight", semantic: "--line-height-heading", cls: "leading-tight" },
    { group: "font-weight", primitive: "--font-weight-semibold", semantic: "--font-weight-heading", cls: "font-semibold" },
    { group: "letter-spacing", primitive: "--letter-spacing-tight", semantic: "--letter-spacing-heading", cls: "tracking-tight" },
  ];
  return (
    <Section
      n="03"
      title={{ ar: "الـ Typography", en: "Typography" }}
      description={{
        ar: "الـ typography tokens اسمها على اسم الـ CSS property اللي بتحطها، بنفس كلام لوحة النص في Figma. الـ primitive بيزوّد الـ step، والـ semantic بيزوّد اسم الـ style، بالظبط زي الألوان.",
        en: "Typography tokens are named after the CSS property they set, in the same words as Figma's text panel. Primitives add the step, semantic tokens add the style, just like the colors.",
      }}
    >
      <div className="grid items-center gap-3 laptop:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)]">
        {chain.map((c, i) => (
          <div key={c.name} className="contents">
            {i > 0 && <Arrow />}
            <Panel className="flex h-full flex-col p-5">
              <div className="text-label text-tertiary">{t(c.tier)}</div>
              <div className="mt-3">
                <NameParts parts={c.parts} prefix={c.name.startsWith("--") ? "--" : ""} />
              </div>
              <p className="mt-3 text-caption text-tertiary">{t(c.note)}</p>
              {i === 2 && <p className="mt-3 border-t border-subtle pt-3 text-body">{t({ ar: "شاحنة ٤٢ وصلت مستودع الدمام", en: "Truck 42 arrived at the Dammam depot" })}</p>}
            </Panel>
          </div>
        ))}
      </div>

      <Panel className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[40rem]">
          <thead className={TABLE_HEAD}>
            <tr>
              <Th>Group</Th>
              <Th>Primitive</Th>
              <Th>Semantic</Th>
              <Th>Class</Th>
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => (
              <tr key={g.group} className="border-t border-subtle">
                <Td>
                  <Mono className="text-body-strong">{g.group}</Mono>
                </Td>
                {[g.primitive, g.semantic, g.cls].map((v, i) => (
                  <Td key={i} className={v === "—" ? "text-tertiary" : ""}>
                    <Mono>{v}</Mono>
                  </Td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
      <p className="mt-3 text-caption text-tertiary">
        <Rich s={t({
          ar: "الـ components بتستخدم الـ text style class. الـ semantic tokens مابتعملش classes لوحدها. الـ primitive classes (`text-sm` · `font-sans` · `font-semibold` · `leading-tight` · `tracking-wide`) فاضلة بكلام Tailwind القصير، و`check:scales` بيمنع `text-sm` في الـ app.",
          en: "Components use the text style class. The semantic tokens make no classes of their own. The primitive classes (`text-sm` · `font-sans` · `font-semibold` · `leading-tight` · `tracking-wide`) keep Tailwind's short words; `check:scales` blocks `text-sm` in the app.",
        })} />
      </p>
    </Section>
  );
}

/* ── 04 · Figma, CSS, class ──────────────────────────────────────────── */

function Places() {
  const t = useT();
  const fromCode = ["--color-bg-brand-solid-hover", "--color-text-secondary", "--color-icon-brand", "--color-border-focus"].map((n) => {
    const x = colorToken(n);
    return { figma: `Color › ${x?.figma ?? ""}`, css: n, cls: x?.utility.join(" · ") ?? "" };
  });
  const rows = [
    { figma: "Primitives › colors/brand/700", css: "--colors-brand-700", cls: "—" },
    ...fromCode,
    { figma: "Dimension › spacing/1_5", css: "--spacing-1_5", cls: "p-1.5 · gap-1.5" },
    { figma: "Dimension › icon-size/md", css: "--icon-size-md", cls: "icon-size-md" },
    { figma: "Typography › font-size/body", css: "--font-size-body", cls: "— (text-body)" },
  ];
  return (
    <Section
      n="04"
      title={{ ar: "Figma وCSS والـ class", en: "Figma, CSS and the class" }}
      description={{
        ar: "الـ category، وبعدها المسار، والـ / بتبقى - (rule 7). في Color الـ category هي الـ collection (`color`)، وفي الباقي هي كلمة الـ group (`spacing`، `font-size`، `box-shadow`). الـ code syntax بتاع كل variable في Figma متظبط على الـ CSS variable، فالـ Dev Mode بيورّي نفس الاسم.",
        en: "The category, then the path, with / written as - (rule 7). In Color the category is the collection (`color`); elsewhere it is the group word (`spacing`, `font-size`, `box-shadow`). Each Figma variable's code syntax is set to its CSS variable, so Dev Mode shows the same name.",
      }}
    >
      <Panel className="overflow-x-auto">
        <table className="w-full min-w-[40rem]">
          <thead className={TABLE_HEAD}>
            <tr>
              <Th>{t({ ar: "Figma (collection › name)", en: "Figma (collection › name)" })}</Th>
              <Th>CSS variable</Th>
              <Th>Tailwind class</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.css} className="border-t border-subtle">
                <Td className="text-secondary">
                  <Mono>{r.figma}</Mono>
                </Td>
                <Td>
                  <Mono className="text-body-strong">{r.css}</Mono>
                </Td>
                <Td className={r.cls.startsWith("—") ? "text-tertiary" : "text-brand"}>
                  <Mono>{r.cls}</Mono>
                </Td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
      <div className="mt-4">
        <Callout title={t({ ar: "كل token شغال على الـ property بتاعته بس", en: "Each token works only on its own property" })}>
          <Rich s={t({
            ar: "`semantic/color.css` بيوصّل كل token بالـ namespace بتاع Tailwind للـ property بتاعته (`--background-color-*` · `--text-color-*` · `--border-color-*`) وبالـ utility `icon-*`. عشان كده `bg-surface` موجود و`text-surface` مش موجود.",
            en: "`semantic/color.css` connects each token to Tailwind's namespace for its property (`--background-color-*` · `--text-color-*` · `--border-color-*`) and to Masar's `icon-*` utility. That's why `bg-surface` exists and `text-surface` doesn't.",
          })} />
        </Callout>
      </div>
    </Section>
  );
}

/* ── 05 · Words ───────────────────────────────────────────────────────────── */

function Chip({ children, level }: { children: ReactNode; level: Level }) {
  return <Mono className={cn("rounded-md px-1.5 py-0.5 text-label", LEVELS[level].chip)}>{children}</Mono>;
}

function Words() {
  const t = useT();
  return (
    <Section
      n="05"
      title={{ ar: "الكلمات", en: "Words" }}
      description={{
        ar: "كل level ليه لستة مقفولة. الكلمة اللي مش هنا مابتتستخدمش، ولو محتاجينها بتدخل naming.md الأول (rule 8).",
        en: "Each level has a closed list. A word that isn't here isn't used; a new one goes into naming.md first (rule 8).",
      }}
    >
      <div className="grid gap-4 laptop:grid-cols-2">
        <Panel className="overflow-x-auto">
          <div className="flex items-center gap-2 border-b border-subtle px-4 py-3">
            <span aria-hidden className={cn("size-2.5 rounded-full", LEVELS.property.bar)} />
            <span className="text-body-strong">property</span>
          </div>
          <table className="w-full">
            <tbody>
              {PROPERTIES.map((p) => (
                <tr key={p.word} className="border-t border-subtle first:border-t-0">
                  <Td className="w-24">
                    <Chip level="property">{p.word}</Chip>
                  </Td>
                  <Td className="text-secondary">
                    {t(p.means)}
                    <Mono className="mt-1 block text-caption text-tertiary">{p.tailwind}</Mono>
                  </Td>
                  <Td className="text-end text-caption text-tertiary tabular-nums">{COUNT_BY_PROPERTY[p.word] ?? 0}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>

        <Panel className="overflow-x-auto">
          <div className="flex items-center gap-2 border-b border-subtle px-4 py-3">
            <span aria-hidden className={cn("size-2.5 rounded-full", LEVELS.role.bar)} />
            <span className="text-body-strong">role</span>
          </div>
          <table className="w-full">
            <tbody>
              {ROLE_GROUPS.map((g) => (
                <tr key={g.name.en} className="border-t border-subtle first:border-t-0">
                  <Td className="w-28 text-body-strong">{t(g.name)}</Td>
                  <Td>
                    <div className="flex flex-wrap gap-1">
                      {g.words.map((w) => (
                        <Chip key={w} level="role">{w}</Chip>
                      ))}
                    </div>
                    {g.note && <div className="mt-1.5 text-caption text-tertiary">{t(g.note)}</div>}
                  </Td>
                  <Td className="text-caption text-tertiary">
                    <Mono>{g.with.join(" · ")}</Mono>
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>

        {[
          { level: "emphasis" as const, words: EMPHASIS },
          { level: "state" as const, words: STATES },
        ].map((block) => (
          <Panel key={block.level}>
            <div className="flex items-center gap-2 border-b border-subtle px-4 py-3">
              <span aria-hidden className={cn("size-2.5 rounded-full", LEVELS[block.level].bar)} />
              <span className="text-body-strong">{block.level}</span>
            </div>
            <table className="w-full">
              <tbody>
                {block.words.map((w) => (
                  <tr key={w.word} className="border-t border-subtle first:border-t-0">
                    <Td className="w-24">
                      <Chip level={block.level}>{w.word}</Chip>
                    </Td>
                    <Td className="text-secondary">{t(w.means)}</Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        ))}
      </div>
      <p className="mt-3 text-caption text-tertiary">
        <Rich s={t({
          ar: "disabled و focus مش color states: الـ controls المقفولة بتستخدم `opacity-50`، والـ focus هو `--color-border-focus` على الحلقة. الأيقونات محتاجة تباين 3:1 مش 4.5:1، فـ icon ممكن ياخد درجة أفتح من text لنفس الـ role.",
          en: "Disabled and focus aren't color states: disabled controls use `opacity-50`, and focus is `--color-border-focus` on the ring. Icons need 3:1, not 4.5:1, so icon can take a lighter step than text for the same role.",
        })} />
      </p>
    </Section>
  );
}

/* ── 06 · Rules ───────────────────────────────────────────────────────────── */

const RULES: { n: number; rule: L; yes: string[]; no: string[]; yesNote?: L; noNote?: L }[] = [
  { n: 1, rule: { ar: "الاسم بيقول بيستخدم في إيه، مش شكله إيه", en: "The name says how it's used, not what it looks like" }, yes: ["--color-text-secondary"], no: ["--color-text-gray-600"] },
  { n: 2, rule: { ar: "مفيش أسامي components في الـ semantic tier", en: "No component names in the semantic tier" }, yes: ["--color-bg-raised"], no: ["--color-bg-popover", "--sidebar-accent"] },
  { n: 3, rule: { ar: "الـ mode بيغيّر القيمة، عمره ما يغيّر الاسم", en: "A mode changes the value, never the name" }, yes: ["--color-bg-surface"], yesNote: { ar: "في Light وDark", en: "in Light and Dark" }, no: ["--color-bg-surface-dark"] },
  { n: 4, rule: { ar: "كلمة واحدة، معنى واحد", en: "One word, one meaning" }, yes: ["brand", "default"], yesNote: { ar: "brand هو البراند، default هو العادي", en: "brand is the brand, default is the normal one" }, no: ["primary"], noNote: { ar: "بمعنى الاتنين", en: "meaning both" } },
  { n: 5, rule: { ar: "النص فوق fill كامل بيبدأ بـ on-", en: "Text on a solid fill starts with on-" }, yes: ["--color-text-on-brand", "--color-text-on-warning"], no: ["--primary-foreground"] },
  { n: 6, rule: { ar: "مفيش اختصارات، غير bg", en: "No abbreviations, except bg" }, yes: ["border", "secondary"], no: ["brdr", "sec", "fg"] },
  { n: 7, rule: { ar: "الكود = Figma: الـ collection وبعده المسار، والـ / بتبقى -", en: "Code = Figma: the collection, then the path, with / as -" }, yes: ["--color-bg-brand-solid"], yesNote: { ar: "= `Color › bg/brand/solid` في Figma", en: "= `Color › bg/brand/solid` in Figma" }, no: [], noNote: { ar: "اسم مختلف في كل مكان", en: "A different name in each place" } },
  { n: 8, rule: { ar: "أي كلمة جديدة بتدخل naming.md الأول، ومعاها معناها", en: "A new word goes into naming.md first, with what it means" }, yes: [], yesNote: { ar: "الكلمة في اللستة قبل أول token", en: "The word is in the list before the first token" }, no: [], noNote: { ar: "كلمة موجودة في token واحد بس", en: "A word that appears in one token only" } },
  { n: 9, rule: { ar: "الحالة العادية مالهاش كلمة", en: "The resting state has no word" }, yes: ["--color-bg-brand-solid", "--color-bg-brand-solid-hover"], no: ["--color-bg-brand-solid-default"] },
  { n: 10, rule: { ar: "الـ component tokens استثناء: بس لما مفيش semantic token يغطّي القيمة. مكانها `components/<level>/`، وبتبدأ باسم الـ component", en: "Component tokens are the exception: only when no semantic token covers the value. They live in `components/<level>/` and start with the component name" }, yes: ["--plate-bg"], yesNote: { ar: "في `components/atoms/plate.css`", en: "in `components/atoms/plate.css`" }, no: ["--plate-bg"], noNote: { ar: "في `semantic/color.css`", en: "in `semantic/color.css`" } },
  { n: 11, rule: { ar: "حروف صغيرة، والكلمات جوه الـ level الواحد بينها -", en: "Lowercase, words joined by - inside one level" }, yes: ["on-brand"], no: ["onBrand", "On_Brand"] },
];

function Rules() {
  const t = useT();
  return (
    <Section n="06" title={{ ar: "القواعد", en: "Rules" }} count={RULES.length} description={{ ar: "كل قاعدة ومعاها مثال صح ومثال غلط. الأمثلة الصح موجودة في الكود.", en: "Each rule with a right and a wrong example. The right ones exist in the code." }}>
      <div className="grid gap-3 tablet:grid-cols-2 laptop:grid-cols-3">
        {RULES.map((r) => (
          <Panel key={r.n} className="flex flex-col p-4">
            <div className="flex items-start gap-3">
              <span className="font-mono text-label text-tertiary tabular-nums">{String(r.n).padStart(2, "0")}</span>
              <p className="text-body-strong text-pretty">
                <Rich s={t(r.rule)} />
              </p>
            </div>
            <div className="mt-auto space-y-2 pt-4">
              <Verdict ok>
                {r.yes.map((y) => (
                  <Mono key={y}>{y}</Mono>
                ))}
                {r.yesNote && <span className="text-caption text-secondary"><Rich s={t(r.yesNote)} /></span>}
                {!r.yes.length && !r.yesNote && "—"}
              </Verdict>
              <Verdict ok={false}>
                {r.no.map((y) => (
                  <Mono key={y} className="line-through">{y}</Mono>
                ))}
                {r.noNote && <span className="text-caption text-secondary"><Rich s={t(r.noNote)} /></span>}
              </Verdict>
            </div>
          </Panel>
        ))}
      </div>
    </Section>
  );
}

/* ── 07 · Checking a name ─────────────────────────────────────────────────── */

const PRESETS = ["--color-bg-danger-subtle-hover", "--color-text-on-brand", "--color-text-gray-600", "--color-bg-popover", "--color-bg-brand-solid-default", "--color-icon-placeholder"];

function Checker() {
  const t = useT();
  const [value, setValue] = useState(PRESETS[0]);
  const parsed = parseName(value);
  const normalized = parsed.kind === "color" ? "--" + parsed.parts.map((p) => p.word).join("-") : value.trim();
  const inCode = COLOR_NAMES.has(normalized);
  const ok = parsed.kind === "color" && parsed.problems.length === 0;
  return (
    <Section
      n="07"
      title={{ ar: "اختبار الاسم", en: "Checking a name" }}
      description={{
        ar: "اقرا الاسم كجملة. لو الجملة محتاجة كلمة مش في اللستة، يا الاسم غلط يا اللستة محتاجة كلمة جديدة (rule 8). اكتب اسم color token (أو مسار Figma أو class) وشوف بيتقري إزاي.",
        en: "Read it back as a sentence. If the sentence needs a word that isn't in the lists, the name is wrong or the list needs a new word (rule 8). Type a color token (or a Figma path, or a class) and see how it reads.",
      }}
    >
      <Panel className="p-5">
        <label className="text-label text-tertiary" htmlFor="naming-check">
          {t({ ar: "اسم الـ token", en: "Token name" })}
        </label>
        <Input id="naming-check" dir="ltr" value={value} onChange={(e) => setValue(e.target.value)} spellCheck={false} className="mt-2 font-mono" />
        <div className="mt-3 flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setValue(p)}
              className={cn("rounded-md border px-2 py-1 outline-none hover:border-strong focus-visible:focus-ring", value === p ? "border-brand bg-brand-subtle text-brand" : "border-default bg-surface text-secondary")}
            >
              <Mono className="text-caption">{p}</Mono>
            </button>
          ))}
        </div>

        <div className="mt-6 border-t border-subtle pt-5">
          {parsed.kind === "empty" && <p className="text-body text-tertiary">{t({ ar: "اكتب اسم.", en: "Type a name." })}</p>}
          {parsed.kind === "other" && (
            <div className="flex items-start gap-2 text-body text-secondary">
              <CircleAlert aria-hidden className="mt-0.5 icon-size-sm shrink-0 icon-info" />
              <Rich s={t({
                ar: "هنا بنختبر أسامي الألوان بس. الـ scale والـ typography tokens شكلها category / step (`--spacing-4` · `--font-size-body`).",
                en: "Only color names are checked here. Scale and typography tokens have the shape category / step (`--spacing-4` · `--font-size-body`).",
              })} />
            </div>
          )}
          {parsed.kind === "color" && (
            <div className="space-y-4">
              <NameParts parts={parsed.parts} size="lg" />
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                {parsed.parts.map((p, i) => (
                  <span key={i} className="inline-flex items-center gap-1.5 text-caption text-tertiary">
                    <span aria-hidden className={cn("size-2 rounded-full", LEVELS[p.level].bar)} />
                    {p.level}
                  </span>
                ))}
              </div>
              <p className="text-body-large">
                <span className="text-tertiary">{t({ ar: "بيتقري: ", en: "Reads as: " })}</span>
                {t(sentence(parsed.parts))}.
              </p>
              <div className="space-y-2">
                {ok ? (
                  <Verdict ok>
                    {t({ ar: "الشكل سليم وكل الكلمات من اللستة.", en: "The shape is right and every word is on the list." })}{" "}
                    <span className="text-secondary">
                      {inCode
                        ? t({ ar: "والـ token ده موجود في الكود.", en: "This token exists in the code." })
                        : <Rich s={t({ ar: "بس لسه مش موجود في الكود: ضيفه في `semantic/color.css` لو محتاجينه.", en: "It isn't in the code yet: add it to `semantic/color.css` if a component needs it." })} />}
                    </span>
                  </Verdict>
                ) : (
                  parsed.problems.map((p, i) => (
                    <Verdict key={i} ok={false}>
                      {p.rule && <span className="me-2 font-mono text-caption text-tertiary">rule {p.rule}</span>}
                      {t(p.text)}
                    </Verdict>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </Panel>
    </Section>
  );
}

/* ── Page ─────────────────────────────────────────────────────────────────── */

function NamingPage() {
  return (
    <Page
      kicker={{ ar: "الأسس · القواعد", en: "Foundations · Rules" }}
      title={{ ar: "التسمية", en: "Naming" }}
      description={{
        ar: "إزاي بنسمّي كل token في Figma وفي الكود. الاسم بيقولك الأول الـ token ده بيتحط فين، وبعدين معناه إيه، وبنفس الاسم في Figma والـ CSS والـ class والـ docs.",
        en: "How every token is named, in Figma and in code. A name tells you where the token goes, then what it means, and it is the same name in Figma, CSS, the class and the docs.",
      }}
      sources={["docs/design-system/00-rules/naming.md", "src/styles/tokens/semantic/color.css", "src/styles/tokens/semantic/typography.css"]}
    >
      <Tiers />
      <Anatomy />
      <Typography />
      <Places />
      <Words />
      <Rules />
      <Checker />
    </Page>
  );
}

const meta = {
  title: "Foundations/Rules/Naming",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

export const Naming: StoryObj = { name: "Naming", render: () => <NamingPage /> };
