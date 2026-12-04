import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Bell, Clock, Sparkles, TriangleAlert, Wrench } from "lucide-react";
import { Badge, BADGE_SIZES, BADGE_TONES, BADGE_VARIANTS, type BadgeSize, type BadgeVariant } from "@/components/atoms/badge";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";
import { useStoryEnv } from "@/stories/kit/env";

// Components › Atoms › badge. Doc: docs/design-system/03-components/atoms/badge.md.
// One page: pick the properties, the row shows the pick in every tone. A badge
// is read-only, so it has no hover, pressed or focused state to draw.

const DESCRIPTION = {
  ar: "كلمة قصيرة للقراية بس، بتقول الحاجة في أنهي حالة («شغالة»، «متأخرة») أو عددها كام. مش بتتضغط: الـ pill اللي بيتضغط هو `filter-chip`.",
  en: "A short, read-only label that says what state something is in (\"Active\", \"Overdue\") or how many there are. It can't be clicked: a pill you can press is a `filter-chip`.",
};

const L = (ar: string, en: string) => ({ ar, en });

// The icons to pick from, like Figma's instance swap. None of them point a
// direction, so none flip in Arabic.
const ICONS = {
  alert: <TriangleAlert />,
  clock: <Clock />,
  wrench: <Wrench />,
  bell: <Bell />,
  sparkles: <Sparkles />,
};
type IconName = keyof typeof ICONS;
const ICON_NAMES = Object.keys(ICONS) as IconName[];

const meta = {
  title: "Components/Atoms/badge",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function BadgePage() {
  const { locale } = useStoryEnv();
  const [variant, setVariant] = useState<BadgeVariant>("subtle");
  const [size, setSize] = useState<BadgeSize>("md");
  const [isCount, setIsCount] = useState(false);
  const [count, setCount] = useState("12");
  const [max, setMax] = useState("99");
  const [dot, setDot] = useState(true);
  const [pulse, setPulse] = useState(false);
  const [icon, setIcon] = useState(false);
  const [iconName, setIconName] = useState<IconName>("alert");
  const [label, setLabel] = useState(locale === "ar" ? "شغالة" : "Active");

  const n = Number.parseInt(count, 10);
  const m = Number.parseInt(max, 10);
  return (
    <ComponentPage name="badge" level="atoms" status="beta" description={DESCRIPTION}>
      <Section
        n="01"
        title={L("كل الـ tones", "Every tone")}
        description={L(
          "غيّر الـ properties، والصف كله يتغير. الـ badge للقراية بس، فمالوش hover ولا focused: الصف بيوريك الاختيار بتاعك في كل tone. count بيقفل الـ label والـ dot والأيقونة، وبيسألك عن الرقم والـ max.",
          "Change the properties and the whole row follows. A badge is read-only, so it has no hover or focused state: the row shows your pick in every tone. count turns off the label, the dot and the icon, and asks for the number and the max."
        )}
      >
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "variant", kind: "select", options: BADGE_VARIANTS, value: variant, onChange: (v) => setVariant(v as BadgeVariant) },
              { name: "size", kind: "select", options: BADGE_SIZES, value: size, onChange: (v) => setSize(v as BadgeSize) },
              { name: "count", kind: "boolean", value: isCount, onChange: setIsCount },
              ...(isCount
                ? [
                    { name: "value", kind: "text" as const, value: count, onChange: setCount, nested: true },
                    { name: "max", kind: "text" as const, value: max, onChange: setMax, nested: true },
                  ]
                : []),
              { name: "dot", kind: "boolean", value: dot, onChange: setDot, disabled: isCount || icon },
              ...(dot && !isCount && !icon ? [{ name: "pulse", kind: "boolean" as const, value: pulse, onChange: setPulse, nested: true }] : []),
              { name: "leadingIcon", kind: "boolean", value: icon, onChange: setIcon, disabled: isCount },
              ...(icon && !isCount
                ? [{ name: "icon", kind: "select" as const, options: ICON_NAMES, value: iconName, onChange: (v: string) => setIconName(v as IconName), nested: true }]
                : []),
              { name: "label", kind: "text", value: label, onChange: setLabel, disabled: isCount },
            ]}
          />
          <Stage className="grid min-w-0 flex-1 grid-cols-3 place-items-center content-center gap-x-4 gap-y-10">
            {BADGE_TONES.map((tone) => (
              <Specimen key={tone} caption={tone}>
                {isCount ? (
                  <Badge tone={tone} variant={variant} size={size} count={Number.isNaN(n) ? 0 : n} max={Number.isNaN(m) ? 99 : m} locale={locale} />
                ) : (
                  <Badge
                    tone={tone}
                    variant={variant}
                    size={size}
                    dot={dot && !icon}
                    pulse={dot && !icon && pulse}
                    leadingIcon={icon ? ICONS[iconName] : undefined}
                  >
                    {label}
                  </Badge>
                )}
              </Specimen>
            ))}
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

// Named like the title, so the sidebar shows one "badge" entry, not a group.
export const Badge_: StoryObj = { name: "badge", render: () => <BadgePage /> };
