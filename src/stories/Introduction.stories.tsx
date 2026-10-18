import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Globe, Layers, MapPin, Palette, Ruler, Shapes, SunMoon, Tags, Type, Waypoints } from "lucide-react";
import { cn } from "@/lib/utils";
import { FIGMA_FILE, Mono, Page, Panel, Section } from "@/stories/kit/docs";
import { useStoryEnv, useT } from "@/stories/kit/env";
import { tokens } from "@/stories/foundations/tokens";

const PAGES = [
  { id: "foundations-rules-naming--naming", icon: Tags, title: { ar: "التسمية", en: "Naming" }, body: { ar: "تشريح اسم الـ token والكلمات والقواعد.", en: "The anatomy of a token name, the words and the rules." } },
  { id: "foundations-primitives--colors", icon: Palette, title: { ar: "الألوان الأولية", en: "Primitives" }, body: { ar: "سلالم oklch مع القيمة الست عشرية.", en: "oklch ramps with their hex." } },
  { id: "foundations-semantic-color--bg", icon: SunMoon, title: { ar: "الألوان الدلالية", en: "Color" }, body: { ar: "الفاتح والداكن معاً، مع التباين.", en: "Light and Dark side by side, plus contrast." } },
  { id: "foundations-semantic-typography--role", icon: Type, title: { ar: "الطباعة", en: "Typography" }, body: { ar: "السلّم بالعربية واللاتينية وتعديلات اللغات.", en: "The scale in Arabic and Latin, and language overrides." } },
  { id: "foundations-semantic-dimension--spacing", icon: Ruler, title: { ar: "الأبعاد", en: "Dimension" }, body: { ar: "المسافات والزوايا.", en: "Spacing and radius." } },
  { id: "foundations-semantic-responsive--breakpoint", icon: Layers, title: { ar: "التجاوب", en: "Responsive" }, body: { ar: "الـ breakpoints والتلات modes والـ grid.", en: "Breakpoints, the three modes and the grid." } },
  { id: "foundations-components--map-marker", icon: MapPin, title: { ar: "رموز المكوّنات", en: "Components" }, body: { ar: "رموز خاصة بمكوّن واحد: علامات الخريطة واللوحة.", en: "Tokens for one component: map markers and the plate." } },
  { id: "foundations-iconography--iconography", icon: Shapes, title: { ar: "الأيقونات", en: "Iconography" }, body: { ar: "أيقونات lucide المستخدمة فعلاً.", en: "The lucide icons in use." } },
];

function Intro() {
  const t = useT();
  const env = useStoryEnv();
  const toolbar = [
    { icon: SunMoon, name: { ar: "السمة", en: "Theme" }, value: env.theme, how: '.dark + data-theme on <html>' },
    { icon: Globe, name: { ar: "اللغة", en: "Locale" }, value: `${env.locale} · ${env.dir}`, how: "<html lang dir> + DirectionProvider" },
    { icon: Waypoints, name: { ar: "إطار العرض", en: "Viewport" }, value: "360 · 768 · 1280 · 1440", how: "Responsive: Mobile below 1024px" },
  ];
  return (
    <Page
      kicker={{ ar: "مسار · نظام التصميم", en: "Masar · Design system" }}
      title={{ ar: "مرحباً بك في Storybook مسار", en: "Masar Storybook" }}
      description={{
        ar: "الكود وStorybook هما المرجع. صفحات الأسس تُولَّد من ملفات الرموز، فما تراه هنا هو ما يشحنه التطبيق. Figma يعكس المجموعات نفسها بالأسماء نفسها.",
        en: "Code and Storybook are the source of truth. The Foundations pages are generated from the token files, so what you see is what the app ships. Figma mirrors the same collections under the same names.",
      }}
      sources={tokens.sources.slice(0, 5)}
    >
      <Section n="01" title={{ ar: "شريط الأدوات", en: "Toolbar" }} description={{ ar: "يطبّق المفاتيح نفسها التي يستخدمها التطبيق، على كل القصص.", en: "Applies the same switches the app uses, to every story." }}>
        <div className="grid gap-3 tablet:grid-cols-3">
          {toolbar.map((x) => (
            <Panel key={x.how} className="p-4">
              <x.icon className="icon-size-lg icon-brand" />
              <div className="mt-3 text-sm font-semibold">{t(x.name)}</div>
              <Mono className="mt-0.5 block text-sm text-brand">{x.value}</Mono>
              <Mono className="mt-2 block text-2xs text-tertiary">{x.how}</Mono>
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
              <div className="mt-3 text-sm font-semibold">{t(p.title)}</div>
              <div className="mt-0.5 text-xs text-tertiary">{t(p.body)}</div>
            </a>
          ))}
        </div>
      </Section>

      <Section n="03" title={{ ar: "مصدر الرموز", en: "Where tokens come from" }}>
        <Panel className="p-5">
          <ol className="space-y-2 text-sm">
            {tokens.sources.map((s) => (
              <li key={s}>
                <Mono className="text-secondary">{s}</Mono>
              </li>
            ))}
          </ol>
          <div className="mt-4 rounded-lg bg-neutral-subtle px-3 py-2">
            <Mono className="text-xs">npm run tokens:json</Mono>
            <span className="ms-2 text-xs text-tertiary">
              {t({ ar: "يعمل تلقائياً قبل storybook وbuild-storybook", en: "runs automatically before storybook and build-storybook" })}
            </span>
          </div>
          <p className="mt-3 text-xs text-tertiary">
            {t({ ar: "Figma:", en: "Figma:" })}{" "}
            <a className="text-brand underline-offset-4 hover:underline" href={FIGMA_FILE} target="_blank" rel="noreferrer">
              <Mono>{FIGMA_FILE.replace("https://www.", "")}</Mono>
            </a>
          </p>
        </Panel>
      </Section>

      <Section n="04" title={{ ar: "ملاحظات الانحراف", en: "Drift notes" }} description={{ ar: "يكتبها المولّد عند كل تشغيل. لا يغيّر Storybook القيم.", en: "Written by the generator on every run. Storybook never changes values." }}>
        <ul className="space-y-2">
          {tokens.drift.map((d, i) => (
            <li key={i} className={cn("rounded-xl border px-4 py-3 text-sm", d.level === "warn" ? "border-transparent bg-warning-subtle text-warning" : "border-default bg-surface")}>
              <Mono className="text-xs font-medium opacity-80">
                {d.level} · {d.where}
              </Mono>
              <p dir="ltr" className="mt-1 text-start text-pretty">
                {d.message}
              </p>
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
