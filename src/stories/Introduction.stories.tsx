import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import type { LucideIcon } from "lucide-react";
import { ArrowRight, Atom, Boxes, Languages, Layers, Layers2, LayoutPanelLeft, MapPin, Palette, Ruler, Shapes, SunMoon, Tags, Type } from "lucide-react";
import { Page, Section } from "@/stories/kit/docs";
import { useStoryEnv, useT } from "@/stories/kit/env";

// The home page: what the system is, then the two halves of the sidebar,
// Foundations and Components, each laid out the way the sidebar is.

type L = { ar: string; en: string };
type Link = { id: string; icon: LucideIcon; title: L; body: L };

// Counted from the files, so the numbers never go stale.
const css = (files: Record<string, unknown>) => Object.values(files).reduce<number>((n, s) => n + (String(s).match(/^\s*--[a-z0-9-]+\s*:/gim)?.length ?? 0), 0);
const COUNT = {
  primitive: css(import.meta.glob("/src/styles/tokens/primitives/*.css", { query: "?raw", import: "default", eager: true })),
  semantic: css(import.meta.glob("/src/styles/tokens/semantic/*.css", { query: "?raw", import: "default", eager: true })),
  component: css(import.meta.glob("/src/styles/tokens/components/**/*.css", { query: "?raw", import: "default", eager: true })),
  atoms: Object.keys(import.meta.glob("/src/stories/components/atoms/[a-z]*.stories.tsx")).length,
  molecules: Object.keys(import.meta.glob("/src/stories/components/molecules/[a-z]*.stories.tsx")).length,
  organisms: Object.keys(import.meta.glob("/src/stories/components/organisms/[a-z]*.stories.tsx")).length,
};

const FOUNDATIONS: { group: L; items: Link[] }[] = [
  {
    group: { ar: "القواعد", en: "Rules" },
    items: [{ id: "foundations-rules-naming--naming", icon: Tags, title: { ar: "التسمية", en: "Naming" }, body: { ar: "تشريح اسم الـ token والكلمات والقواعد.", en: "How a token name is built, and the words it may use." } }],
  },
  {
    group: { ar: "Primitives", en: "Primitives" },
    items: [{ id: "foundations-primitives--colors", icon: Palette, title: { ar: "Primitives", en: "Raw values" }, body: { ar: "الألوان والأرقام والـ opacity والخط والـ shadows.", en: "Colors, numbers, opacity, type and shadows. Never used in components directly." } }],
  },
  {
    group: { ar: "Semantic", en: "Semantic" },
    items: [
      { id: "foundations-semantic-color--bg", icon: SunMoon, title: { ar: "Color", en: "Color" }, body: { ar: "Light وDark جنب بعض، والـ contrast.", en: "Light and dark side by side, with contrast checks." } },
      { id: "foundations-semantic-typography--text-styles", icon: Type, title: { ar: "Typography", en: "Typography" }, body: { ar: "الـ text styles بالعربي والإنجليزي.", en: "Nine text styles, tuned for Arabic and English." } },
      { id: "foundations-semantic-dimension--spacing", icon: Ruler, title: { ar: "Dimension", en: "Dimension" }, body: { ar: "الـ spacing والـ radius والأيقونات والـ focus.", en: "Spacing, radius, border width, icon size and focus." } },
      { id: "foundations-semantic-responsive--breakpoint", icon: Layers, title: { ar: "Responsive", en: "Responsive" }, body: { ar: "الـ breakpoints والتلات modes.", en: "Breakpoints, the three modes and the grid." } },
      { id: "foundations-semantic-elevation--box-shadow", icon: Layers2, title: { ar: "Elevation", en: "Elevation" }, body: { ar: "الـ shadows حسب الدور.", en: "Shadows by role: surface, raised, modal." } },
    ],
  },
  {
    group: { ar: "Component tokens", en: "Component tokens" },
    items: [{ id: "foundations-component-tokens--map-marker", icon: MapPin, title: { ar: "Component tokens", en: "Component tokens" }, body: { ar: "tokens لـ component واحد.", en: "Tokens owned by one component: map markers, the plate." } }],
  },
  {
    group: { ar: "Iconography", en: "Iconography" },
    items: [{ id: "foundations-iconography--iconography", icon: Shapes, title: { ar: "Iconography", en: "Icons" }, body: { ar: "الأيقونات المستخدمة فعلًا.", en: "The lucide icons in use, by category." } }],
  },
];

const COMPONENTS: (Link & { count: number; examples: string })[] = [
  { id: "components-atoms-overview--overview", icon: Atom, title: { ar: "Atoms", en: "Atoms" }, body: { ar: "عنصر واحد أو control واحد.", en: "One element or one control." }, count: COUNT.atoms, examples: "button · input · badge · switch" },
  { id: "components-molecules-overview--overview", icon: Boxes, title: { ar: "Molecules", en: "Molecules" }, body: { ar: "كام atom بيعملوا شغلانة واحدة.", en: "A few atoms doing one job." }, count: COUNT.molecules, examples: "dialog · select · stat card · tabs" },
  { id: "components-organisms-overview--overview", icon: LayoutPanelLeft, title: { ar: "Organisms", en: "Organisms" }, body: { ar: "جزء كامل من الشاشة.", en: "A whole section of a screen." }, count: COUNT.organisms, examples: "sidebar · data table · sheet" },
];

const go = (id: string) => `?path=/story/${id}`;

function Card({ l, children }: { l: Link; children?: React.ReactNode }) {
  const t = useT();
  return (
    <a
      href={go(l.id)}
      target="_top"
      className="group flex flex-col rounded-xl border border-default bg-surface p-5 outline-none transition-colors hover:border-strong hover:bg-surface-hover focus-visible:focus-ring"
    >
      <div className="flex items-center justify-between">
        <l.icon className="icon-size-lg icon-tertiary group-hover:icon-brand" />
        <ArrowRight className="icon-size-md icon-tertiary opacity-0 transition-opacity group-hover:opacity-100 rtl:-scale-x-100" />
      </div>
      <div className="mt-4 text-body-strong">{t(l.title)}</div>
      <div className="mt-1 text-body text-secondary">{t(l.body)}</div>
      {children}
    </a>
  );
}

function Intro() {
  const t = useT();
  const env = useStoryEnv();
  const facts = [
    { n: COUNT.primitive, l: { ar: "primitive tokens", en: "primitive tokens" } },
    { n: COUNT.semantic, l: { ar: "semantic tokens", en: "semantic tokens" } },
    { n: COUNT.atoms + COUNT.molecules + COUNT.organisms, l: { ar: "component", en: "components" } },
    { n: 2, l: { ar: "اتجاه: RTL وLTR", en: "directions: RTL and LTR" } },
  ];
  return (
    <Page
      kicker={{ ar: "مسار · Design system", en: "Masar · Design system" }}
      title={{ ar: "Design system مسار", en: "Masar Design System" }}
      description={{
        ar: "الـ design system اللي كل شاشة في مسار مبنية عليه. Arabic-first، بيشتغل RTL وLTR، وLight وDark. كل اللي هنا مبني من نفس الكود اللي الـ app بيستخدمه.",
        en: "The system every screen of Masar is built from. Arabic-first, right-to-left and left-to-right, light and dark. Everything on these pages renders from the same code the app ships.",
      }}
    >
      <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-default bg-(--color-border-default) tablet:grid-cols-4">
        {facts.map((f) => (
          <div key={f.l.en} className="bg-surface px-5 py-4">
            <dd className="text-heading tabular-nums">{f.n}</dd>
            <dt className="mt-0.5 text-caption text-tertiary">{t(f.l)}</dt>
          </div>
        ))}
      </dl>

      <Section n="01" title={{ ar: "إزاي مبني", en: "How it's built" }} description={{ ar: "تلات طبقات. الـ components بتستخدم الـ semantic tokens بس، فتغيير لون أو mode بيحصل في مكان واحد.", en: "Three layers. Components only use semantic tokens, so a colour or a mode changes in one place." }}>
        <ol className="grid gap-3 tablet:grid-cols-3">
          {[
            { k: "Primitive", v: "--colors-brand-600", d: { ar: "القيمة الخام", en: "The raw value" } },
            { k: "Semantic", v: "--color-bg-brand-solid", d: { ar: "الدور، وبيتغير مع Light وDark", en: "The role; changes with light and dark" } },
            { k: "Component", v: "<Button variant=\"primary\" />", d: { ar: "الـ component بيستخدم الدور", en: "The component uses the role" } },
          ].map((x, i) => (
            <li key={x.k} className="relative rounded-xl border border-default bg-surface p-5">
              <div className="text-label text-brand">
                {i + 1} · {x.k}
              </div>
              <code dir="ltr" className="mt-3 block truncate font-mono text-body text-default">{x.v}</code>
              <div className="mt-1 text-caption text-tertiary">{t(x.d)}</div>
            </li>
          ))}
        </ol>
      </Section>

      <Section n="02" title={{ ar: "Foundations", en: "Foundations" }} description={{ ar: "الـ tokens والقواعد اللي كل حاجة مبنية عليها.", en: "The tokens and rules everything else is built on." }}>
        <div className="space-y-6">
          {FOUNDATIONS.map((g) => (
            <div key={g.group.en}>
              <h3 className="mb-3 text-label text-tertiary">{t(g.group)}</h3>
              <div className="grid gap-3 tablet:grid-cols-2 laptop:grid-cols-3">
                {g.items.map((l) => (
                  <Card key={l.id} l={l} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section n="03" title={{ ar: "Components", en: "Components" }} description={{ ar: "Atomic design: كل مستوى مبني من اللي قبله، وكل component ليه صفحة بحالاته وقواعد استخدامه.", en: "Atomic design: each level is built from the one before, and every component has a page with its states and usage rules." }}>
        <div className="grid gap-3 tablet:grid-cols-3">
          {COMPONENTS.map((c) => (
            <Card key={c.id} l={c}>
              <div className="mt-5 flex items-end justify-between gap-3 border-t border-default pt-4">
                <span className="text-heading tabular-nums">{c.count}</span>
                <span dir="ltr" className="text-caption text-tertiary">{c.examples}</span>
              </div>
            </Card>
          ))}
        </div>
      </Section>

      <p className="mt-12 flex items-center gap-2 text-caption text-tertiary">
        <Languages className="icon-size-sm" />
        {t({
          ar: `بتشوف: ${env.locale === "ar" ? "العربية · RTL" : "English · LTR"} · ${env.theme}. غيّر اللغة والسمة والشاشة من شريط الأدوات فوق.`,
          en: `Showing ${env.locale === "ar" ? "Arabic · RTL" : "English · LTR"}, ${env.theme}. Switch language, theme and screen size from the toolbar above.`,
        })}
      </p>
    </Page>
  );
}

const meta = {
  title: "Introduction",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

export const Welcome: StoryObj = { name: "Welcome", render: () => <Intro /> };
