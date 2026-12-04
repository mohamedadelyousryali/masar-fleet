import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Badge } from "@/components/atoms/badge";
import { tabClass } from "@/components/molecules/tabs";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";
import { useStoryEnv } from "@/stories/kit/env";
import { cn } from "@/lib/utils";

// Components › Molecules › tabs. Doc: docs/design-system/03-components/molecules/tabs.md.
// One page: pick the properties, the row shows every state of a tab.

const DESCRIPTION = {
  ar: "أقسام نفس الصفحة تحت خط واحد: الجاري · الصيانة الدورية · السجل. التاب المختار عليه خط brand. ده classes مش component، فالتاب يبقى `<Link>` لو القسم في الـ URL.",
  en: "Sections of the same page under one line: Active · Preventive · History. The selected tab sits on a brand underline. It is classes, not a component, so a tab is a `<Link>` when the section lives in the URL.",
};
const L = (ar: string, en: string) => ({ ar, en });
const NAMES = ["Active", "Preventive", "History", "Reports"];
const COUNT = ["2", "3", "4"] as const;

const meta = {
  title: "Components/Molecules/tabs",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function Bar({ count, selected, onSelect, badge, drawn, locale }: { count: number; selected: number; onSelect: (i: number) => void; badge: boolean; drawn?: (i: number) => string | undefined; locale: "ar" | "en" }) {
  return (
    <nav className="flex gap-1 border-b" aria-label="Sections">
      {NAMES.slice(0, count).map((name, i) => (
        <button key={name} type="button" aria-current={i === selected ? "page" : undefined} onClick={() => onSelect(i)} className={cn(tabClass(i === selected), drawn?.(i))}>
          {name}
          {badge && i === 1 && <Badge tone="warning" count={3} locale={locale} size="sm" className="ms-1.5" />}
        </button>
      ))}
    </nav>
  );
}

function TabsPage() {
  const { locale } = useStoryEnv();
  const [count, setCount] = useState<(typeof COUNT)[number]>("3");
  const [selected, setSelected] = useState(0);
  const [badge, setBadge] = useState(true);
  const n = Number(count);
  const sel = Math.min(selected, n - 1);
  const off = sel === 0 ? 1 : 0;
  const p = { count: n, selected: sel, onSelect: setSelected, badge, locale };
  return (
    <ComponentPage name="tabs" level="molecules" status="beta" description={DESCRIPTION}>
      <Section
        n="01"
        title={L("كل الحالات", "Every state")}
        description={L(
          "غيّر الـ properties، والصف كله يتغير. الحالة مرسومة على تاب مش مختار، بنفس الـ tokens. اضغط على أي تاب يبقى هو المختار.",
          "Change the properties and the whole row follows. The state is drawn on a tab that is not selected, with the same tokens. Press any tab to select it."
        )}
      >
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "tabs", kind: "select", options: COUNT, value: count, onChange: (v) => setCount(v as (typeof COUNT)[number]) },
              { name: "selected", kind: "select", options: NAMES.slice(0, n), value: NAMES[sel], onChange: (v) => setSelected(NAMES.indexOf(v)) },
              { name: "count badge", kind: "boolean", value: badge, onChange: setBadge },
            ]}
          />
          <Stage className="grid min-w-0 flex-1 grid-cols-1 content-center gap-y-10">
            <Specimen caption="default">
              <Bar {...p} />
            </Specimen>
            <Specimen caption="hover">
              <Bar {...p} drawn={(i) => (i === off ? "text-default" : undefined)} />
            </Specimen>
            <Specimen caption="focused">
              <Bar {...p} drawn={(i) => (i === off ? "focus-ring-inset!" : undefined)} />
            </Specimen>
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

export const Tabs_: StoryObj = { name: "tabs", render: () => <TabsPage /> };
