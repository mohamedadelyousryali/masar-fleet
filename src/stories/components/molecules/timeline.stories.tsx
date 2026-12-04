import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Timeline, TimelineItem, TIMELINE_TONES, type TimelineTone } from "@/components/molecules/timeline";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Molecules › timeline. Doc: docs/design-system/03-components/molecules/timeline.md.
// One page: pick the properties, the stage shows a history with them.

const DESCRIPTION = {
  ar: "اللي حصل، الأقدم الأول، على خط في البداية ونقطة لكل حدث: محطات الشحنة، تصعيد البلاغ. لون النقطة بيقول نوع الحدث، والكلام والوقت بيقولوا الباقي.",
  en: "What happened, oldest first, on a line at the start edge with a dot per event: a shipment's stops, an incident's escalations. The dot's tone says what kind of event it is; the text and the time say the rest.",
};
const L = (ar: string, en: string) => ({ ar, en });
const EVENTS: { tone: TimelineTone; text: string; at: string }[] = [
  { tone: "warning", text: "Opened: tracker offline", at: "10:41 PM" },
  { tone: "brand", text: "Assigned to Operations Manager", at: "10:43 PM" },
  { tone: "danger", text: "Escalated to the Admin", at: "11:12 PM" },
  { tone: "neutral", text: "Note added by the driver", at: "11:20 PM" },
  { tone: "success", text: "Resolved: tracker back online", at: "11:31 PM" },
];
const COUNT = ["2", "3", "4", "5"] as const;

const meta = {
  title: "Components/Molecules/timeline",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function TimelinePage() {
  const [count, setCount] = useState<(typeof COUNT)[number]>("5");
  const [one, setOne] = useState(false);
  const [tone, setTone] = useState<TimelineTone>("brand");
  return (
    <ComponentPage name="timeline" level="molecules" status="beta" description={DESCRIPTION}>
      <Section
        n="01"
        title={L("كل الـ tones", "Every tone")}
        description={L(
          "غيّر الـ properties والسجل يتغير. كل حدث بياخد tone حسب نوعه؛ شغّل one tone عشان تشوف tone واحد على كل النقط.",
          "Change the properties and the history follows. Each event takes the tone of its kind; turn on one tone to see one tone on every dot."
        )}
      >
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "events", kind: "select", options: COUNT, value: count, onChange: (v) => setCount(v as (typeof COUNT)[number]) },
              { name: "one tone", kind: "boolean", value: one, onChange: setOne },
              ...(one ? [{ name: "tone", kind: "select" as const, options: TIMELINE_TONES, value: tone, onChange: (v: string) => setTone(v as TimelineTone), nested: true }] : []),
            ]}
          />
          <Stage className="min-w-0 flex-1 justify-center">
            <Specimen caption="timeline">
              <Timeline className="w-80 text-body">
                {EVENTS.slice(0, Number(count)).map((e) => (
                  <TimelineItem key={e.text} tone={one ? tone : e.tone}>
                    <p>{e.text}</p>
                    <time className="text-caption text-tertiary">{e.at}</time>
                  </TimelineItem>
                ))}
              </Timeline>
            </Specimen>
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

export const Timeline_: StoryObj = { name: "timeline", render: () => <TimelinePage /> };
