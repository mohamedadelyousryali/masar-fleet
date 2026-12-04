import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import {
  Skeleton,
  SKELETON_RADII,
  SKELETON_SIZES,
  SKELETON_TEXT_STYLES,
  SKELETON_WIDTHS,
  type SkeletonRadius,
  type SkeletonSize,
  type SkeletonTextStyle,
  type SkeletonWidth,
} from "@/components/atoms/skeleton";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Atoms › skeleton. Doc: docs/design-system/03-components/atoms/skeleton.md.
// One page: pick the properties, the row shows every shape with them. A
// placeholder isn't interactive, so it has no states to draw; each property
// only reaches the shapes it means something for.

const DESCRIPTION = {
  ar: "بيرسم شكل اللي جاي وهو بيحمّل، فمفيش حاجة بتتنطط لما الداتا توصل. لو مش عارف الشكل استخدم `spinner`.",
  en: "Draws the shape of what is coming while it loads, so nothing jumps when the data arrives. When you don't know the shape, use `spinner`.",
};

const L = (ar: string, en: string) => ({ ar, en });
const LINES = ["1", "2", "3", "4"] as const;

const meta = {
  title: "Components/Atoms/skeleton",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function SkeletonPage() {
  const [textStyle, setTextStyle] = useState<SkeletonTextStyle>("body");
  const [lines, setLines] = useState<(typeof LINES)[number]>("3");
  const [size, setSize] = useState<SkeletonSize>("md");
  const [radius, setRadius] = useState<SkeletonRadius>("lg");
  const [width, setWidth] = useState<SkeletonWidth>("full");

  return (
    <ComponentPage name="skeleton" level="atoms" status="beta" description={DESCRIPTION}>
      <Section
        n="01"
        title={L("كل الأشكال", "Every shape")}
        description={L(
          "غيّر الـ properties، والصف كله يتغير. كل property بتأثر بس على الشكل اللي ليها معنى فيه: textStyle و lines على text، و size على control، و radius على rect، و width على text و rect. الحركة بتقف مع reduced motion.",
          "Change the properties and the whole row follows. Each property only reaches the shape it means something for: textStyle and lines for text, size for control, radius for rect, width for text and rect. The shimmer stops under reduced motion."
        )}
      >
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "textStyle", kind: "select", options: SKELETON_TEXT_STYLES, value: textStyle, onChange: (v) => setTextStyle(v as SkeletonTextStyle) },
              { name: "lines", kind: "select", options: LINES, value: lines, onChange: (v) => setLines(v as (typeof LINES)[number]) },
              { name: "size", kind: "select", options: SKELETON_SIZES, value: size, onChange: (v) => setSize(v as SkeletonSize) },
              { name: "radius", kind: "select", options: SKELETON_RADII, value: radius, onChange: (v) => setRadius(v as SkeletonRadius) },
              { name: "width", kind: "select", options: SKELETON_WIDTHS, value: width, onChange: (v) => setWidth(v as SkeletonWidth) },
            ]}
          />
          <Stage className="grid min-w-0 flex-1 grid-cols-1 items-center gap-x-6 gap-y-10 tablet:grid-cols-2">
            <Specimen caption={`shape="text"`}>
              <div className="w-56">
                <Skeleton shape="text" textStyle={textStyle} lines={Number(lines)} width={width} />
              </div>
            </Specimen>
            <Specimen caption={`shape="rect"`}>
              <div className="w-56">
                <Skeleton shape="rect" radius={radius} width={width} className="h-24" />
              </div>
            </Specimen>
            <Specimen caption={`shape="circle"`}>
              <Skeleton shape="circle" />
            </Specimen>
            <Specimen caption={`shape="control"`}>
              <Skeleton shape="control" size={size} className="w-28" />
            </Specimen>
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

// Named like the title, so the sidebar shows one "skeleton" entry, not a group.
export const Skeleton_: StoryObj = { name: "skeleton", render: () => <SkeletonPage /> };
