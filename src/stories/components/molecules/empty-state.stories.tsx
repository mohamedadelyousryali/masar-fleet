import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ChartColumn, CircleCheck, Inbox, SearchX } from "lucide-react";
import { Button } from "@/components/atoms/button";
import { EmptyState, EMPTY_STATE_SIZES, EMPTY_STATE_TONES, type EmptyStateSize, type EmptyStateTone } from "@/components/molecules/empty-state";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Molecules › empty-state. Doc: docs/design-system/03-components/molecules/empty-state.md.
// One page: pick the properties, the stage shows the box.

const DESCRIPTION = {
  ar: "مفيش حاجة تتعرض هنا، وليه: حافة متقطعة، أيقونة اختيارية، سطر أو اتنين، وطريقة للخروج لو فيه. لستة فاضية، chart من غير داتا، سجل مش موجود.",
  en: "Nothing to show here, and why: a dashed edge, an optional icon, a line or two, and a way forward when there is one. An empty list, a chart with no data, a missing record.",
};
const L = (ar: string, en: string) => ({ ar, en });
const ICONS = { inbox: Inbox, chart: ChartColumn, check: CircleCheck, search: SearchX };
type IconName = keyof typeof ICONS;

const meta = {
  title: "Components/Molecules/empty-state",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function EmptyStatePage() {
  const [size, setSize] = useState<EmptyStateSize>("md");
  const [tone, setTone] = useState<EmptyStateTone>("neutral");
  const [icon, setIcon] = useState(true);
  const [iconName, setIconName] = useState<IconName>("inbox");
  const [title, setTitle] = useState(true);
  const [titleText, setTitleText] = useState("No work orders yet");
  const [description, setDescription] = useState("New ones show here when a driver reports a problem.");
  const [action, setAction] = useState(false);
  return (
    <ComponentPage name="empty-state" level="molecules" status="beta" description={DESCRIPTION}>
      <Section
        n="01"
        title={L("الصندوق", "The box")}
        description={L(
          "غيّر الـ properties والصندوق يتغير. sm جوه card أو جنب chart، و md مساحة لستة كاملة، و lg صفحة كاملة. success يعني مفيش حاجة عشان كله تمام (مفيش بلاغات مفتوحة).",
          "Change the properties and the box follows. sm sits inside a card or beside a chart, md fills a list's area, lg a whole page. success means nothing is here because all is well (no open incidents)."
        )}
      >
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "size", kind: "select", options: EMPTY_STATE_SIZES, value: size, onChange: (v) => setSize(v as EmptyStateSize) },
              { name: "tone", kind: "select", options: EMPTY_STATE_TONES, value: tone, onChange: (v) => setTone(v as EmptyStateTone) },
              { name: "icon", kind: "boolean", value: icon, onChange: setIcon },
              ...(icon ? [{ name: "icon", kind: "select" as const, options: Object.keys(ICONS), value: iconName, onChange: (v: string) => setIconName(v as IconName), nested: true }] : []),
              { name: "title", kind: "boolean", value: title, onChange: setTitle },
              ...(title ? [{ name: "text", kind: "text" as const, value: titleText, onChange: setTitleText, nested: true }] : []),
              { name: "description", kind: "text", value: description, onChange: setDescription },
              { name: "action", kind: "boolean", value: action, onChange: setAction },
            ]}
          />
          <Stage className="min-w-0 flex-1">
            <Specimen caption={`size="${size}"`}>
              <EmptyState
                className="w-[28rem] max-w-full"
                size={size}
                tone={tone}
                icon={icon ? ICONS[iconName] : undefined}
                title={title ? titleText : undefined}
                description={description}
                action={action ? <Button size="sm" variant="secondary">New work order</Button> : undefined}
              />
            </Specimen>
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

export const EmptyState_: StoryObj = { name: "empty-state", render: () => <EmptyStatePage /> };
