import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Camera, LifeBuoy, ThumbsUp } from "lucide-react";
import { ChoiceTile, CHOICE_TILE_LAYOUTS, CHOICE_TILE_SIZES, CHOICE_TILE_TONES, type ChoiceTileLayout, type ChoiceTileSize, type ChoiceTileTone } from "@/components/molecules/choice-tile";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";
import { cn } from "@/lib/utils";

// Components › Molecules › choice-tile. Doc: docs/design-system/03-components/molecules/choice-tile.md.
// One page: pick the properties, the row shows every state of that pick.

const DESCRIPTION = {
  ar: "الزرار الكبير في تطبيق السواق: إجابة بيدوس عليها بصباعه، وساعات وهو لابس جوانتي. إيه المشكلة، صوّر، سجّل، أيوه أو لأ، إنت كويس؟",
  en: "The one big tap target of the driver app: an answer tapped with a thumb, often with gloves on. What's wrong, take a photo, hold to record, yes or no, are you OK?",
};
const L = (ar: string, en: string) => ({ ar, en });
const ICONS = { neutral: <Camera />, success: <ThumbsUp />, danger: <LifeBuoy />, inverse: <LifeBuoy /> };

const meta = {
  title: "Components/Molecules/choice-tile",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function ChoiceTilePage() {
  const [layout, setLayout] = useState<ChoiceTileLayout>("row");
  const [size, setSize] = useState<ChoiceTileSize>("md");
  const [tone, setTone] = useState<ChoiceTileTone>("neutral");
  const [fill, setFill] = useState(false);
  const [icon, setIcon] = useState(true);
  const [label, setLabel] = useState("Take a photo");
  const p = { layout, size, tone, fill, icon: icon ? ICONS[tone] : undefined, className: layout === "stack" ? "w-40" : "w-72" };
  // The inverse tone lives on a full-colour screen; the stage plays that screen.
  const screen = tone === "inverse" ? "bg-danger-solid text-on-danger [--tile-ink:var(--color-text-danger)]" : undefined;
  return (
    <ComponentPage name="choice-tile" level="molecules" status="beta" description={DESCRIPTION}>
      <Section
        n="01"
        title={L("كل الحالات", "Every state")}
        description={L("غيّر الـ properties، والصف كله يتغير.", "Change the properties and the whole row follows.")}
      >
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "layout", kind: "select", options: CHOICE_TILE_LAYOUTS, value: layout, onChange: (v) => setLayout(v as ChoiceTileLayout) },
              { name: "size", kind: "select", options: CHOICE_TILE_SIZES, value: size, onChange: (v) => setSize(v as ChoiceTileSize) },
              { name: "tone", kind: "select", options: CHOICE_TILE_TONES, value: tone, onChange: (v) => setTone(v as ChoiceTileTone) },
              { name: "fill", kind: "boolean", value: fill, onChange: setFill },
              { name: "icon", kind: "boolean", value: icon, onChange: setIcon },
              { name: "label", kind: "text", value: label, onChange: setLabel },
            ]}
          />
          <Stage className={cn("grid min-w-0 flex-1 grid-cols-1 content-center justify-items-center gap-y-8 tablet:grid-cols-2", screen)}>
            <Specimen caption="default"><ChoiceTile {...p}>{label}</ChoiceTile></Specimen>
            <Specimen caption="selected"><ChoiceTile {...p} selected>{label}</ChoiceTile></Specimen>
            <Specimen caption="focused"><ChoiceTile {...p} className={cn(p.className, "focus-ring!")}>{label}</ChoiceTile></Specimen>
            <Specimen caption="disabled"><ChoiceTile {...p} disabled>{label}</ChoiceTile></Specimen>
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

export const ChoiceTile_: StoryObj = { name: "choice-tile", render: () => <ChoiceTilePage /> };
