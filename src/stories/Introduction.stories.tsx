import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Atom, Boxes, Globe, LayoutPanelLeft, Layers, Layers2, MapPin, Palette, Ruler, Shapes, SunMoon, Tags, Type, Waypoints } from "lucide-react";
import { cn } from "@/lib/utils";
import { FIGMA_FILE, Mono, Page, Panel, Section } from "@/stories/kit/docs";
import { useStoryEnv, useT } from "@/stories/kit/env";
import { tokens } from "@/stories/foundations/tokens";

// In the same order as the sidebar and docs/design-system/.
const PAGES = [
  { id: "foundations-rules-naming--naming", icon: Tags, title: { ar: "التسمية", en: "Naming" }, body: { ar: "تشريح اسم الـ token والكلمات والقواعد.", en: "The anatomy of a token name, the words and the rules." } },
  { id: "foundations-primitives--colors", icon: Palette, title: { ar: "Primitives", en: "Primitives" }, body: { ar: "القيم الخام: الألوان والأرقام والـ opacity والخط والـ shadows.", en: "The raw values: colors, numbers, opacity, type and shadows." } },
  { id: "foundations-semantic-color--bg", icon: SunMoon, title: { ar: "Color", en: "Color" }, body: { ar: "Light وDark جنب بعض، والـ contrast.", en: "Light and Dark side by side, plus contrast." } },
  { id: "foundations-semantic-dimension--spacing", icon: Ruler, title: { ar: "Dimension", en: "Dimension" }, body: { ar: "الـ spacing والـ radius والـ border-width والأيقونات والـ focus.", en: "Spacing, radius, border width, icon size and focus." } },
  { id: "foundations-semantic-responsive--breakpoint", icon: Layers, title: { ar: "Responsive", en: "Responsive" }, body: { ar: "الـ breakpoints والتلات modes والـ grid.", en: "Breakpoints, the three modes and the grid." } },
  { id: "foundations-semantic-typography--text-styles", icon: Type, title: { ar: "Typography", en: "Typography" }, body: { ar: "الـ 9 text styles، والـ modes عربي وإنجليزي.", en: "The 9 text styles, with Arabic and English modes." } },
  { id: "foundations-semantic-elevation--box-shadow", icon: Layers2, title: { ar: "Elevation", en: "Elevation" }, body: { ar: "الـ shadows حسب الدور: surface وraised وmodal.", en: "Shadows by role: surface, raised, modal." } },
  { id: "foundations-component-tokens--map-marker", icon: MapPin, title: { ar: "Component tokens", en: "Component tokens" }, body: { ar: "tokens لـ component واحد: علامات الخريطة واللوحة.", en: "Tokens for one component: map markers and the plate." } },
  { id: "foundations-iconography--iconography", icon: Shapes, title: { ar: "Iconography", en: "Iconography" }, body: { ar: "أيقونات lucide اللي مستخدمة فعلًا.", en: "The lucide icons in use." } },
  { id: "components-atoms-overview--overview", icon: Atom, title: { ar: "Atoms", en: "Atoms" }, body: { ar: "عنصر واحد أو control واحد: button وinput وstatus-badge.", en: "One element or one control: button, input, status-badge." } },
  { id: "components-molecules-overview--overview", icon: Boxes, title: { ar: "Molecules", en: "Molecules" }, body: { ar: "كام atom بيعملوا شغلانة واحدة: menu وdialog وstat card.", en: "A few atoms doing one job: a menu, a dialog, a stat card." } },
  { id: "components-organisms-overview--overview", icon: LayoutPanelLeft, title: { ar: "Organisms", en: "Organisms" }, body: { ar: "جزء كامل من الشاشة: الـ sidebar والـ data table والـ page header.", en: "A whole section of a screen: sidebar, data table, page header." } },
];

function Intro() {
  const t = useT();
  const env = useStoryEnv();
  const toolbar = [
    { icon: SunMoon, name: { ar: "السمة", en: "Theme" }, value: env.theme, how: '.dark + data-theme on <html>' },
    { icon: Globe, name: { ar: "اللغة", en: "Locale" }, value: `${env.locale} · ${env.dir}`, how: "<html lang dir> + DirectionProvider" },
    { icon: Waypoints, name: { ar: "الشاشة", en: "Viewport" }, value: "390 · 820 · 1280 · 1440", how: "Tablet below 1024px, Mobile below 768px" },
  ];
  return (
    <Page
      kicker={{ ar: "مسار · Design system", en: "Masar · Design system" }}
      title={{ ar: "Storybook مسار", en: "Masar Storybook" }}
      description={{
        ar: "الكود وStorybook هما المرجع. صفحات الـ Foundations بتتعمل من ملفات الـ tokens، فاللي بتشوفه هنا هو اللي في الـ app. Figma هيتعمله sync من الكود بنفس الأسامي.",
        en: "Code and Storybook are the source of truth. The Foundations pages are built from the token files, so what you see is what the app ships. Figma is synced from the code, under the same names.",
      }}
      sources={["src/styles/tokens/", "docs/design-system/README.md"]}
    >
      <Section n="01" title={{ ar: "شريط الأدوات", en: "Toolbar" }} description={{ ar: "بيقلب نفس المفاتيح اللي الـ app بيستخدمها، على كل الصفحات.", en: "Flips the same switches the app uses, on every page." }}>
        <div className="grid gap-3 tablet:grid-cols-3">
          {toolbar.map((x) => (
            <Panel key={x.how} className="p-4">
              <x.icon className="icon-size-lg icon-brand" />
              <div className="mt-3 text-body-strong">{t(x.name)}</div>
              <Mono className="mt-0.5 block text-body text-brand">{x.value}</Mono>
              <Mono className="mt-2 block text-caption text-tertiary">{x.how}</Mono>
            </Panel>
          ))}
        </div>
      </Section>

      <Section n="02" title={{ ar: "الصفحات", en: "Pages" }}>
        <div className="grid gap-3 tablet:grid-cols-2 laptop:grid-cols-3">
          {PAGES.map((p) => (
            <a
              key={p.id}
              href={`?path=/story/${p.id}`}
              target="_top"
 className="group rounded-xl border border-default bg-surface p-4 outline-none hover:border-strong hover:bg-surface-hover focus-visible:focus-ring"
            >
              <p.icon className="icon-size-lg icon-tertiary group-hover:icon-brand" />
              <div className="mt-3 text-body-strong">{t(p.title)}</div>
              <div className="mt-0.5 text-caption text-tertiary">{t(p.body)}</div>
            </a>
          ))}
        </div>
      </Section>

      <Section n="03" title={{ ar: "الـ tokens جاية منين", en: "Where tokens come from" }}>
        <Panel className="p-5">
          <ol className="space-y-2 text-body">
            {tokens.sources.map((s) => (
              <li key={s}>
                <Mono className="text-secondary">{s}</Mono>
              </li>
            ))}
          </ol>
          <div className="mt-4 rounded-lg bg-neutral-subtle px-3 py-2">
            <Mono className="text-caption">npm run tokens:json</Mono>
            <span className="ms-2 text-caption text-tertiary">
              {t({ ar: "بيشتغل لوحده قبل storybook وbuild-storybook", en: "runs automatically before storybook and build-storybook" })}
            </span>
          </div>
          <p className="mt-3 text-caption text-tertiary">
            {t({ ar: "Figma:", en: "Figma:" })}{" "}
            <a className="text-brand underline-offset-4 hover:underline" href={FIGMA_FILE} target="_blank" rel="noreferrer">
              <Mono>{FIGMA_FILE.replace("https://www.", "")}</Mono>
            </a>
          </p>
        </Panel>
      </Section>

      <Section n="04" title={{ ar: "ملاحظات الـ drift", en: "Drift notes" }} description={{ ar: "الـ generator بيكتبها كل مرة بيشتغل. Storybook مابيغيّرش أي قيمة.", en: "Written by the generator on every run. Storybook never changes values." }}>
        <ul className="space-y-2">
          {tokens.drift.map((d, i) => (
            <li key={i} className={cn("rounded-xl border px-4 py-3 text-body", d.level === "warn" ? "border-transparent bg-warning-subtle text-warning" : "border-default bg-surface")}>
              <Mono className="text-label opacity-80">
                {d.level} · {d.where}
              </Mono>
              {d.message.length > 160 ? (
                <details dir="ltr" className="mt-1 text-start">
                  <summary className="cursor-pointer text-pretty">{d.message.slice(0, d.message.indexOf(":") + 1 || 120)} …</summary>
                  <p className="mt-1 text-pretty">{d.message}</p>
                </details>
              ) : (
                <p dir="ltr" className="mt-1 text-start text-pretty">
                  {d.message}
                </p>
              )}
            </li>
          ))}
        </ul>
      </Section>
    </Page>
  );
}

const meta = {
  title: "Introduction",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

export const Welcome: StoryObj = { name: "Welcome", render: () => <Intro /> };
