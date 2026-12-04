import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { CalendarDays, List, Map } from "lucide-react";
import { segmentClass, segmentedClass } from "@/components/atoms/segmented";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";
import { cn } from "@/lib/utils";

// Components › Atoms › segmented. Doc: docs/design-system/03-components/atoms/segmented.md.
// One page: pick the properties, the row shows every state of a segment.

const DESCRIPTION = {
  ar: "بيبدّل بين اتنين أو تلاتة views لنفس الحاجة: «خريطة | لستة». segment واحد بس شغال دايماً. ده classes مش component، فالـ segment يبقى `<button>` أو `<Link>`.",
  en: "Switches between two or three views of the same thing: \"Map | List\". One segment is always on. It is classes, not a component, so a segment can be a `<button>` or a `<Link>`.",
};

const L = (ar: string, en: string) => ({ ar, en });
const COUNT = ["2", "3"] as const;
const OPTIONS = [
  { icon: <Map />, label: "Map" },
  { icon: <List />, label: "List" },
  { icon: <CalendarDays />, label: "Week" },
];

const meta = {
  title: "Components/Atoms/segmented",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function Switcher({ count, icons, selected, onSelect, segmentClassName, disabled }: { count: number; icons: boolean; selected: number; onSelect: (i: number) => void; segmentClassName?: (i: number) => string | undefined; disabled?: boolean }) {
  return (
    <div role="group" aria-label="View" className={segmentedClass}>
      {OPTIONS.slice(0, count).map((o, i) => (
        <button
          key={o.label}
          type="button"
          aria-pressed={i === selected}
          disabled={disabled}
          onClick={() => onSelect(i)}
          className={cn(segmentClass(i === selected), segmentClassName?.(i))}
        >
          {icons && o.icon}
          {o.label}
        </button>
      ))}
    </div>
  );
}

function SegmentedPage() {
  const [count, setCount] = useState<(typeof COUNT)[number]>("2");
  const [icons, setIcons] = useState(true);
  const [selected, setSelected] = useState(0);

  const n = Number(count);
  const sel = Math.min(selected, n - 1);
  // The state is drawn on the segment that is off (the second, or the first
  // when the second is on): hover and focus mean something there.
  const off = sel === 0 ? 1 : 0;
  const p = { count: n, icons, selected: sel, onSelect: setSelected };
  return (
    <ComponentPage name="segmented" level="atoms" status="beta" description={DESCRIPTION}>
      <Section
        n="01"
        title={L("كل الحالات", "Every state")}
        description={L(
          "غيّر الـ properties، والصف كله يتغير. الحالة مرسومة على الـ segment اللي مش شغال، بنفس الـ tokens. اضغط على أي segment يبقى هو الشغال.",
          "Change the properties and the whole row follows. The state is drawn on the segment that is off, with the same tokens. Press any segment to make it the one that is on."
        )}
      >
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "segments", kind: "select", options: COUNT, value: count, onChange: (v) => setCount(v as (typeof COUNT)[number]) },
              { name: "selected", kind: "select", options: OPTIONS.slice(0, n).map((o) => o.label), value: OPTIONS[sel].label, onChange: (v) => setSelected(OPTIONS.findIndex((o) => o.label === v)) },
              { name: "icon", kind: "boolean", value: icons, onChange: setIcons },
            ]}
          />
          <Stage className="grid min-w-0 flex-1 grid-cols-1 place-items-center content-center gap-x-4 gap-y-10 tablet:grid-cols-2">
            <Specimen caption="default">
              <Switcher {...p} />
            </Specimen>
            <Specimen caption="hover">
              <Switcher {...p} segmentClassName={(i) => (i === off ? "text-default" : undefined)} />
            </Specimen>
            <Specimen caption="focused">
              <Switcher {...p} segmentClassName={(i) => (i === off ? "focus-ring!" : undefined)} />
            </Specimen>
            <Specimen caption="disabled">
              <Switcher {...p} disabled />
            </Specimen>
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

// Named like the title, so the sidebar shows one "segmented" entry, not a group.
export const Segmented_: StoryObj = { name: "segmented", render: () => <SegmentedPage /> };
