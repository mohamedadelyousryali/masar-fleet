import type { CSSProperties } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Search, SlidersHorizontal, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Mono, Page, Panel, Section } from "@/stories/kit/docs";
import { useStoryEnv, useT } from "@/stories/kit/env";
import { tokens } from "./tokens";

// Each panel sets the density variables inline from the generated values,
// so Compact and Touch render side by side whatever the toolbar says.
// (density.css has no compact reset selector to nest under touch.)
type Mode = "compact" | "touch";
const varsFor = (mode: Mode) => Object.fromEntries(tokens.density.map((d) => [d.name, d[mode].value])) as CSSProperties;
const max = Math.max(...tokens.density.flatMap((d) => [d.compact.px ?? 0, d.touch.px ?? 0]));

function Sample({ mode }: { mode: Mode }) {
  const t = useT();
  const { density } = useStoryEnv();
  return (
    <Panel className="flex flex-col">
      <div className="flex items-center justify-between border-b border-border bg-muted px-4 py-2 text-xs">
        <span className="font-semibold">{mode === "compact" ? t({ ar: "مدمج · المكتب", en: "Compact · office" }) : t({ ar: "لمس · السائق", en: "Touch · driver" })}</span>
        <span className="text-muted-foreground">{density === mode ? t({ ar: "الوضع الحالي في الشريط", en: "current toolbar mode" }) : <Mono>{mode === "touch" ? '[data-density="touch"]' : ":root"}</Mono>}</span>
      </div>
      <div style={varsFor(mode)} className="flex flex-1 flex-col gap-(--page-gap) p-(--page-padding)">
        <div className="flex items-center gap-(--control-gap)">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute start-(--control-padding-x) top-1/2 size-(--control-icon-size) -translate-y-1/2 text-muted-foreground" />
            <Input placeholder={t({ ar: "ابحث عن مركبة", en: "Search vehicles" })} className="ps-[calc(var(--control-padding-x)+var(--control-icon-size)+var(--control-gap))]" />
          </div>
          <Button variant="outline" size="icon" className="size-(--control-height) rounded-(--control-radius)" aria-label={t({ ar: "تصفية", en: "Filter" })}>
            <SlidersHorizontal className="size-(--control-icon-size)" />
          </Button>
        </div>
        <div className="rounded-(--surface-radius) border border-border bg-background p-4">
          <div className="flex items-center gap-3">
            <span className="flex size-(--touch-target) items-center justify-center rounded-(--control-radius) bg-brand-subtle text-brand-text">
              <Truck className="size-(--control-icon-size)" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold">{t({ ar: "شاحنة ٤٢", en: "Truck 42" })}</div>
              <div className="text-xs text-muted-foreground">{t({ ar: "في الطريق · الدمام", en: "En route · Dammam" })}</div>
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

function DensityPage() {
  const t = useT();
  return (
    <Page
      kicker={{ ar: "الأسس · الكثافة", en: "Foundations · Density" }}
      title={{ ar: "الكثافة", en: "Density" }}
      description={{
        ar: "المكتب مدمج افتراضياً؛ واجهة السائق تختار وضع اللمس عبر ‎data-density=\"touch\"‎ على شجرة فرعية. المكونات تقرأ ‎--control-*‎ فلا تحتاج نسخاً منفصلة.",
        en: "The office is compact by default; the driver app opts into touch with data-density=\"touch\" on a subtree. Components read --control-*, so there are no separate touch variants.",
      }}
      collection={{ name: "Density", modes: ["Compact", "Touch"] }}
      sources={["src/styles/tokens/density.css"]}
    >
      <Section n="01" title={{ ar: "عيّنة حيّة", en: "Live sample" }} description={{ ar: "الزر والحقل الحقيقيان من ‎@/components/ui‎ في الوضعين.", en: "The real Button and Input from @/components/ui in both modes." }}>
        <div className="grid gap-6 md:grid-cols-2">
          <Sample mode="compact" />
          <Sample mode="touch" />
        </div>
      </Section>

      <Section n="02" title={{ ar: "القيم", en: "Values" }}>
        <Panel>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] text-sm">
              <thead className="bg-muted text-xs text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 text-start font-medium">{t({ ar: "الرمز", en: "Token" })}</th>
                  <th className="px-3 py-2 text-start font-medium">Compact</th>
                  <th className="px-3 py-2 text-start font-medium">Touch</th>
                  <th className="w-2/5 px-3 py-2 text-start font-medium">{t({ ar: "مقارنة", en: "Compare" })}</th>
                </tr>
              </thead>
              <tbody>
                {tokens.density.map((d) => (
                  <tr key={d.name} className="border-t border-border-subtle">
                    <td className="px-3 py-2">
                      <Mono className="font-medium">{d.name}</Mono>
                    </td>
                    <td className="px-3 py-2 text-foreground-secondary">
                      <Mono>{d.compact.px}px</Mono>
                    </td>
                    <td className="px-3 py-2">
                      <Mono className={d.touch.overridden ? "font-semibold text-brand-text" : "text-foreground-secondary"}>{d.touch.px}px</Mono>
                    </td>
                    <td className="px-3 py-2">
                      <div className="space-y-1">
                        <div className="h-1.5 rounded-full bg-neutral" style={{ width: `${((d.compact.px ?? 0) / max) * 100}%` }} />
                        <div className="h-1.5 rounded-full bg-primary" style={{ width: `${((d.touch.px ?? 0) / max) * 100}%` }} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <p className="mt-2 flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-neutral" /> Compact
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-primary" /> Touch
          </span>
        </p>
      </Section>
    </Page>
  );
}

const meta = {
  title: "Foundations/Semantic/Density",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

export const CompactVsTouch: StoryObj = { name: "Compact vs Touch", render: () => <DensityPage /> };
