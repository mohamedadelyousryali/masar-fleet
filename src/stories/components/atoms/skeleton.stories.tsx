import type { ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { PlateNumber } from "@/components/atoms/plate-number";
import {
  Skeleton,
  SKELETON_RADII,
  SKELETON_SHAPES,
  SKELETON_SIZES,
  SKELETON_TEXT_STYLES,
  SKELETON_WIDTHS,
  type SkeletonRadius,
  type SkeletonShape,
  type SkeletonSize,
  type SkeletonTextStyle,
  type SkeletonWidth,
} from "@/components/atoms/skeleton";
import { ComponentPage, Specimen, Stage } from "@/stories/kit/component";
import { Callout, Mono, Section } from "@/stories/kit/docs";
import { useT } from "@/stories/kit/env";

// Components › Atoms › skeleton. Doc: docs/design-system/03-components/atoms/skeleton.md.
// The five stories every component has (00-rules/components.md › 6).

const DESCRIPTION = {
  ar: "بيرسم شكل اللي جاي وهو بيحمّل، فمفيش حاجة بتتنطّ لما البيانات توصل. ديكور بس: مخفي عن قارئ الشاشة، والمنطقة اللي بتحمّل هي اللي بتقول.",
  en: "Draws the shape of what is coming while it loads, so nothing jumps when the data arrives. Decorative only: hidden from screen readers; the loading region says it.",
};

function Frame({ children }: { children: ReactNode }) {
  return (
    <ComponentPage name="skeleton" level="atoms" status="beta" description={DESCRIPTION}>
      {children}
    </ComponentPage>
  );
}

const CONTROL_PX: Record<SkeletonSize, string> = { xs: "24", sm: "28", md: "32 · 40 · 44", lg: "40 · 44 · 48", xl: "56" };
// The real text next to its placeholder line, to show they are the same height.
// The classes are written out in the atom, so Tailwind makes them.
const textClass = (s: SkeletonTextStyle) => `text-${s}`;

type PlaygroundArgs = {
  shape: SkeletonShape;
  textStyle: SkeletonTextStyle;
  lines: number;
  size: SkeletonSize;
  radius: SkeletonRadius;
  width: SkeletonWidth;
};

const meta = {
  title: "Components/Atoms/skeleton",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

export const Playground: StoryObj<PlaygroundArgs> = {
  name: "Playground",
  args: { shape: "text", textStyle: "body", lines: 3, size: "md", radius: "md", width: "full" },
  argTypes: {
    shape: { control: "inline-radio", options: SKELETON_SHAPES },
    textStyle: { control: "select", options: SKELETON_TEXT_STYLES, description: 'shape="text": the text style it stands in for' },
    lines: { control: { type: "number", min: 1, max: 8 }, description: 'shape="text": how many lines; the last of several is shorter' },
    size: { control: "inline-radio", options: SKELETON_SIZES, description: 'shape="control": the control size' },
    radius: { control: "inline-radio", options: SKELETON_RADII, description: 'shape="rect": corner radius' },
    width: { control: "inline-radio", options: SKELETON_WIDTHS, description: "A share of the parent's width" },
  },
  parameters: { controls: { disable: false } },
  render: (a) => (
    <Frame>
      <Section n="01" title={{ ar: "جرّب", en: "Try it" }} description={{ ar: "غيّر الـ props من Controls تحت.", en: "Change the props in Controls below." }}>
        <Stage className="block">
          <div className="w-full max-w-md">
            <Skeleton
              shape={a.shape}
              textStyle={a.textStyle}
              lines={a.lines}
              size={a.size}
              radius={a.radius}
              width={a.width}
              className={a.shape === "rect" ? "h-24" : a.shape === "circle" ? "size-10" : undefined}
            />
          </div>
        </Stage>
      </Section>
    </Frame>
  ),
};

export const Variants: StoryObj = {
  name: "Variants",
  render: () => (
    <Frame>
      <Section
        n="01"
        title={{ ar: "Shapes", en: "Shapes" }}
        description={{
          ar: "مفيش `variant` ولا `tone`: الـ skeleton شكل واحد ولون واحد. الـ `shape` بيختار هو واقف مكان إيه: نص، بلوك، دايرة، أو control.",
          en: "No `variant` or `tone`: the skeleton has one look and one color. `shape` picks what it stands in for: text, a block, a circle or a control.",
        }}
      >
        <Stage>
          <Specimen caption={`shape="text"`} note={{ ar: "lines={3}", en: "lines={3}" }}>
            <Skeleton shape="text" lines={3} className="w-48" />
          </Specimen>
          <Specimen caption={`shape="rect"`} note={{ ar: "كارت، chart، خريطة", en: "card, chart, map" }}>
            <Skeleton radius="xl" className="h-20 w-40" />
          </Specimen>
          <Specimen caption={`shape="circle"`} note={{ ar: "avatar، أيقونة", en: "avatar, icon" }}>
            <Skeleton shape="circle" className="size-10" />
          </Specimen>
          <Specimen caption={`shape="control"`} note={{ ar: "زرار، input", en: "button, input" }}>
            <Skeleton shape="control" className="w-28" />
          </Specimen>
        </Stage>
      </Section>
      <Section
        n="02"
        title={{ ar: "Radius", en: "Radius" }}
        description={{
          ar: 'لـ `shape="rect"`، من الـ `--border-radius-*` scale. اختار نفس radius الحاجة الحقيقية: `xl` للكارت، `full` للـ badge.',
          en: 'For `shape="rect"`, from the `--border-radius-*` scale. Pick the radius of the real thing: `xl` for a card, `full` for a badge.',
        }}
      >
        <Stage>
          {SKELETON_RADII.map((r) => (
            <Specimen key={r} caption={`radius="${r}"`}>
              <Skeleton radius={r} className="h-12 w-20" />
            </Specimen>
          ))}
        </Stage>
      </Section>
    </Frame>
  ),
};

export const Sizes: StoryObj = {
  name: "Sizes",
  render: () => (
    <Frame>
      <Section
        n="01"
        title={{ ar: "Text styles", en: "Text styles" }}
        description={{
          ar: "سطر الـ skeleton طوله `1lh` من الـ text style، والشريط جواه قد حجم الخط (`1em`). فالـ placeholder قد السطر الحقيقي بالظبط وماحدش بيتنطّ.",
          en: "A skeleton line is `1lh` of its text style tall, with a bar the font size (`1em`) inside. So the placeholder is exactly as tall as the real line and nothing jumps.",
        }}
      >
        <div className="overflow-hidden rounded-xl border border-default bg-surface">
          {SKELETON_TEXT_STYLES.map((s) => (
            <div key={s} className="grid grid-cols-[8rem_1fr_1fr] items-start gap-4 border-b border-subtle px-4 py-3 last:border-b-0">
              <Mono className="text-label">{`textStyle="${s}"`}</Mono>
              <span className={textClass(s)}>Masar 123</span>
              <Skeleton shape="text" textStyle={s} className="w-40 max-w-full" />
            </div>
          ))}
        </div>
      </Section>
      <Section
        n="02"
        title={{ ar: "Control sizes", en: "Control sizes" }}
        description={{
          ar: 'لـ `shape="control"`، نفس ارتفاعات الـ controls. `md` هو `--control-height`، فبيكبر على التابلت والموبايل زي الـ control الحقيقي.',
          en: 'For `shape="control"`, the controls\' heights. `md` is `--control-height`, so it grows on tablet and mobile like the real control.',
        }}
      >
        <Stage>
          {SKELETON_SIZES.map((size) => (
            <Specimen key={size} caption={`size="${size}"`} note={{ ar: `${CONTROL_PX[size]} px`, en: `${CONTROL_PX[size]} px` }}>
              <Skeleton shape="control" size={size} className="w-24" />
            </Specimen>
          ))}
        </Stage>
      </Section>
    </Frame>
  ),
};

function StatesPage() {
  const t = useT();
  return (
    <Frame>
      <Section
        n="01"
        title={{ ar: "States", en: "States" }}
        description={{
          ar: "الـ skeleton مش بيتضغط ومش بياخد focus، فمالوش hover ولا pressed ولا focused ولا disabled. حالاته هي إزاي بيتحرك.",
          en: "The skeleton can't be pressed or focused, so it has no hover, pressed, focused or disabled state. Its states are how it moves.",
        }}
      >
        <Stage>
          <Specimen caption="default" note={{ ar: "بينبض، ٢ ثانية", en: "pulses, 2s" }}>
            <Skeleton shape="text" lines={2} className="w-40" />
          </Specimen>
          <Specimen caption="motion-reduce" note={{ ar: "ثابت", en: "still" }}>
            {/* Drawn still here; in the app the OS setting does this. */}
            <span className="w-40 [&_*]:animate-none">
              <Skeleton shape="text" lines={2} />
            </span>
          </Specimen>
        </Stage>
      </Section>
      <Callout title={t({ ar: "مين بيقول «بيحمّل»؟", en: "Who says \"loading\"?" })}>
        {t({
          ar: "الـ skeleton دايمًا `aria-hidden`. المنطقة اللي بتحمّل عليها `aria-busy=\"true\"`، ولو الصفحة مفيهاش أي كلام ظاهر بيقول إنها بتحمّل، بتحط label مخفي بـ `role=\"status\"` من القاموس. `page-skeleton` بيعمل ده لوحده.",
          en: "The skeleton is always `aria-hidden`. The loading region gets `aria-busy=\"true\"`, and when the page shows no loading text, a visually hidden `role=\"status\"` label from the dictionary. `page-skeleton` does both for you.",
        })}
      </Callout>
    </Frame>
  );
}

export const States: StoryObj = { name: "States", render: () => <StatesPage /> };

function InContextPage() {
  const t = useT();
  return (
    <Frame>
      <Section
        n="01"
        title={{ ar: "صف في جدول", en: "A table row" }}
        description={{
          ar: "كل skeleton واقف مكان حاجة: اللوحة، الاسم، الـ badge. نفس الـ padding والـ gap بتوع الصف الحقيقي.",
          en: "Each skeleton stands in for one thing: the plate, the name, the badge. Same padding and gap as the real row.",
        }}
      >
        <div className="overflow-hidden rounded-xl border border-default bg-surface">
          <div className="flex items-center gap-4 px-4 py-3">
            <PlateNumber letters="ABC" number="1234" />
            <span className="flex-1 text-body">{t({ ar: "أحمد علي", en: "Ahmed Ali" })}</span>
            <span className="rounded-full bg-success-subtle px-2 py-0.5 text-label text-success">{t({ ar: "شغال", en: "Active" })}</span>
          </div>
          <div aria-busy="true" className="flex items-center gap-4 border-t border-subtle px-4 py-3">
            <Skeleton radius="xs" className="h-11 w-20" />
            <Skeleton shape="text" className="flex-1" />
            <Skeleton radius="full" className="h-5 w-16" />
          </div>
        </div>
      </Section>
      <Section
        n="02"
        title={{ ar: "كارت في تطبيق السواق", en: "A driver app card" }}
        description={{
          ar: "دايرة للأيقونة، سطرين نص، وزرار `xl`. الـ region عليها `aria-busy` وlabel مخفي.",
          en: "A circle for the icon, two text lines and an `xl` button. The region has `aria-busy` and a hidden label.",
        }}
      >
        <div aria-busy="true" className="max-w-sm rounded-2xl border border-default bg-surface p-4">
          <span role="status" className="sr-only">
            {t({ ar: "جارٍ التحميل…", en: "Loading…" })}
          </span>
          <div className="flex items-center gap-3">
            <Skeleton shape="circle" className="size-10" />
            <div className="flex-1">
              <Skeleton shape="text" textStyle="body-large" className="w-2/3" />
              <Skeleton shape="text" textStyle="caption" className="w-1/2" />
            </div>
          </div>
          <Skeleton shape="text" lines={2} className="mt-4" />
          <Skeleton shape="control" size="xl" className="mt-4" />
        </div>
      </Section>
    </Frame>
  );
}

export const InContext: StoryObj = { name: "In context", render: () => <InContextPage /> };
