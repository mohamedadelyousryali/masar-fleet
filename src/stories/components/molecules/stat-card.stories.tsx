import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Clock, Fuel, ShieldCheck, Truck, Wrench } from "lucide-react";
import { StatCard, type StatTone } from "@/components/molecules/stat-card";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Molecules › stat-card. Doc: docs/design-system/03-components/molecules/stat-card.md.

const DESCRIPTION = {
  ar: "الكارت الواحد للأرقام: أيقونة، label، الرقم، وسطر اختياري تحته. كله في سطر واحد وارتفاع ثابت، فصف كروت دايماً متساوي مهما كان اللي جواه. بيبقى لينك أو فلتر لو اتضغط.",
  en: "The one stat card: icon, label, the number and an optional line under it. One line each and a fixed height, so a row of cards always lines up. It can be a link or a filter.",
};
const L = (ar: string, en: string) => ({ ar, en });
const TONES: StatTone[] = ["info", "ok", "warn", "danger", "muted"];
const ICONS = { truck: Truck, fuel: Fuel, wrench: Wrench, clock: Clock, shield: ShieldCheck };

const meta = {
  title: "Components/Molecules/stat-card",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function StatCardPage() {
  const [label, setLabel] = useState("Fuel spend");
  const [value, setValue] = useState("19,701 SAR");
  const [sub, setSub] = useState(true);
  const [subText, setSubText] = useState("10,590 L");
  const [icon, setIcon] = useState(true);
  const [iconName, setIconName] = useState<keyof typeof ICONS>("fuel");
  const [info, setInfo] = useState(false);
  const [active, setActive] = useState(false);
  return (
    <ComponentPage name="stat-card" level="molecules" status="beta" description={DESCRIPTION}>
      <Section
        n="01"
        title={L("كل الـ tones", "Every tone")}
        description={L("غيّر الـ properties، والصف كله يتغير. الـ tone بيلوّن الأيقونة والرقم؛ info بيسيب الرقم بلون النص العادي.", "Change the properties and the whole row follows. The tone colours the icon and the number; info keeps the number in plain ink.")}
      >
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "label", kind: "text", value: label, onChange: setLabel },
              { name: "value", kind: "text", value, onChange: setValue },
              { name: "icon", kind: "boolean", value: icon, onChange: setIcon },
              ...(icon ? [{ name: "icon", kind: "select" as const, options: Object.keys(ICONS), value: iconName, onChange: (v: string) => setIconName(v as keyof typeof ICONS), nested: true }] : []),
              { name: "sub", kind: "boolean", value: sub, onChange: setSub },
              ...(sub ? [{ name: "text", kind: "text" as const, value: subText, onChange: setSubText, nested: true }] : []),
              { name: "info", kind: "boolean", value: info, onChange: setInfo },
              { name: "active filter", kind: "boolean", value: active, onChange: setActive },
            ]}
          />
          <Stage fill="page" className="grid min-w-0 flex-1 grid-cols-1 gap-4 tablet:grid-cols-2">
            {TONES.map((tone) => (
              <Specimen key={tone} caption={tone}>
                <StatCard
                  className="w-64"
                  tone={tone}
                  icon={icon ? ICONS[iconName] : undefined}
                  label={label}
                  value={value}
                  sub={sub ? subText : undefined}
                  info={info ? { text: "Sum of every fuel card charge in the period.", label: "How it's worked out" } : undefined}
                  active={active}
                />
              </Specimen>
            ))}
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

export const StatCard_: StoryObj = { name: "stat-card", render: () => <StatCardPage /> };
