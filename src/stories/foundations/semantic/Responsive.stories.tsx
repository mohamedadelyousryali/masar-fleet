import type { CSSProperties } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Search, SlidersHorizontal, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Mono, Page, Panel, Section } from "@/stories/kit/docs";
import { useT } from "@/stories/kit/env";
import { tokens } from "../tokens";

// Each panel sets the responsive variables inline from the generated values,
// so Desktop and Mobile render side by side whatever the viewport is.
type Mode = "desktop" | "mobile";
const varsFor = (mode: Mode) => Object.fromEntries(tokens.responsive.map((d) => [d.name, d[mode].value])) as CSSProperties;
const max = Math.max(...tokens.responsive.flatMap((d) => [d.desktop.px ?? 0, d.mobile.px ?? 0]));

const USE: Record<string, { ar: string; en: string }> = {
  "--control-height": { ar: "ارتفاع الزر والحقل والقائمة", en: "Default button, input and select height" },
  "--control-icon-size": { ar: "الأيقونة جوّه الـ control", en: "Icon inside a control" },
  "--control-radius": { ar: "زوايا الـ controls", en: "Corners of controls" },
  "--control-padding-x": { ar: "المسافة الجانبية جوّه الـ control", en: "Side padding inside a control" },
  "--control-gap": { ar: "المسافة بين الأيقونة والنص، وبين الـ controls", en: "Gap between a control's icon and label, and between controls" },
  "--touch-target": { ar: "أصغر مساحة ينفع تتلمس", en: "Smallest tappable area" },
  "--surface-radius": { ar: "زوايا الكروت والـ panels", en: "Corners of cards and panels" },
  "--page-padding": { ar: "المسافة حوالين محتوى الصفحة", en: "Padding around the page content" },
  "--page-gap": { ar: "المسافة بين أقسام الصفحة", en: "Gap between page sections" },
};

function Sample({ mode }: { mode: Mode }) {
  const t = useT();
  return (
    <Panel className="flex flex-col">
      <div className="flex items-center justify-between border-b border-default bg-neutral-subtle px-4 py-2 text-xs">
        <span className="font-semibold">{mode === "desktop" ? t({ ar: "Desktop · من 1024px", en: "Desktop · 1024px and up" }) : t({ ar: "Mobile · أقل من 1024px", en: "Mobile · below 1024px" })}</span>
        <Mono className="text-tertiary">{mode === "desktop" ? ":root" : tokens.breakpoint.query}</Mono>
      </div>
      <div style={varsFor(mode)} className="flex flex-1 flex-col gap-(--page-gap) p-(--page-padding)">
        <div className="flex items-center gap-(--control-gap)">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute start-(--control-padding-x) top-1/2 size-(--control-icon-size) -translate-y-1/2 icon-tertiary" />
            <Input placeholder={t({ ar: "ابحث عن مركبة", en: "Search vehicles" })} className="ps-[calc(var(--control-padding-x)+var(--control-icon-size)+var(--control-gap))]" />
          </div>
          <Button variant="outline" size="icon" className="size-(--control-height) rounded-(--control-radius)" aria-label={t({ ar: "تصفية", en: "Filter" })}>
            <SlidersHorizontal className="size-(--control-icon-size)" />
          </Button>
        </div>
        <div className="rounded-(--surface-radius) border border-default bg-surface p-4">
          <div className="flex items-center gap-3">
            <span className="flex size-(--touch-target) items-center justify-center rounded-(--control-radius) bg-brand-subtle text-brand">
              <Truck className="size-(--control-icon-size)" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold">{t({ ar: "شاحنة ٤٢", en: "Truck 42" })}</div>
              <div className="text-xs text-tertiary">{t({ ar: "في الطريق · الدمام", en: "En route · Dammam" })}</div>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-(--control-gap)">
            <Button className="rounded-(--control-radius)">{t({ ar: "بدء الرحلة", en: "Start trip" })}</Button>
            <Button variant="outline" className="rounded-(--control-radius)">
              {t({ ar: "الإبلاغ عن مشكلة", en: "Report issue" })}
            </Button>
          </div>
        </div>
      </div>
    </Panel>
  );
}

function ResponsivePage() {
  const t = useT();
  return (
    <Page
      kicker={{ ar: "الأسس · المستوى ٢", en: "Foundations · Tier 2" }}
      title={{ ar: "التجاوب", en: "Responsive" }}
      description={{
        ar: "مقاسات بتتغير مع عرض الشاشة. Desktop هو الافتراضي، وتحت الـ lg breakpoint (1024px، نفس العرض اللي الـ sidebar بيتقفل عنده) الـ Mobile بيشتغل لوحده. المكونات بتقرا ‎--control-*‎، فمفيش نسخ للموبايل.",
        en: "Sizes that change with the screen width. Desktop is the default; below the lg breakpoint (1024px, where the sidebar collapses) Mobile takes over by itself. Components read --control-*, so there are no mobile variants.",
      }}
      collection={{ name: "Responsive", modes: ["Desktop", "Mobile"] }}
      sources={["src/styles/tokens/semantic/responsive.css"]}
    >
      <Section n="01" title={{ ar: "عيّنة حيّة", en: "Live sample" }} description={{ ar: "الزر والحقل الحقيقيان من ‎@/components/ui‎ في الوضعين. غيّر الـ viewport من الشريط عشان تشوف الصفحة كلها في Mobile.", en: "The real Button and Input from @/components/ui in both modes. Change the toolbar viewport to see the whole page in Mobile." }}>
        <div className="grid gap-6 md:grid-cols-2">
          <Sample mode="desktop" />
          <Sample mode="mobile" />
        </div>
      </Section>

      <Section n="02" title={{ ar: "القيم", en: "Values" }}>
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full min-w-[40rem] text-start text-xs">
            <thead className="bg-neutral-subtle text-tertiary">
              <tr>
                <th className="px-3 py-2 text-start font-medium">Token</th>
                <th className="px-3 py-2 text-start font-medium">Desktop</th>
                <th className="px-3 py-2 text-start font-medium">Mobile</th>
                <th className="px-3 py-2 text-start font-medium">{t({ ar: "بيُستخدم في", en: "Used for" })}</th>
                <th className="w-1/4 px-3 py-2 text-start font-medium">{t({ ar: "مقارنة", en: "Compare" })}</th>
              </tr>
            </thead>
            <tbody>
              {tokens.responsive.map((d) => (
                <tr key={d.name} className="border-t">
                  <td className="px-3 py-3 whitespace-nowrap"><Mono className="font-medium">{d.name}</Mono></td>
                  <td className="px-3 py-3 whitespace-nowrap"><Mono className="text-tertiary">{d.desktop.px}px</Mono></td>
                  <td className="px-3 py-3 whitespace-nowrap"><Mono className={d.mobile.overridden ? "font-semibold text-brand" : "text-tertiary"}>{d.mobile.px}px</Mono></td>
                  <td className="px-3 py-3 text-tertiary">{t(USE[d.name] ?? { ar: "مش مستخدم لسه", en: "Not used yet" })}</td>
                  <td className="px-3 py-3">
                    <div className="space-y-1">
                      <div className="h-1.5 rounded-full bg-neutral-solid" style={{ width: `${((d.desktop.px ?? 0) / max) * 100}%` }} />
                      <div className="h-1.5 rounded-full bg-brand-solid" style={{ width: `${((d.mobile.px ?? 0) / max) * 100}%` }} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 flex items-center gap-4 text-xs text-tertiary">
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-neutral-solid" /> Desktop
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-brand-solid" /> Mobile
          </span>
        </p>
      </Section>
    </Page>
  );
}

const meta = {
  title: "Foundations/Semantic/Responsive",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

// One story named like the collection: Responsive has no groups (see 02-semantic/responsive.md).
export const Responsive: StoryObj = { name: "Responsive", render: () => <ResponsivePage /> };
