import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ComponentPage, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";
import { cn } from "@/lib/utils";

// Components › Atoms › link-pending. Doc: docs/design-system/03-components/atoms/link-pending.md.
// The dot reads Next's link status, so it only moves inside the app; here it
// is drawn in both states with the same classes.

const DESCRIPTION = {
  ar: "نقطة صغيرة على اللينك اللي اتضغط لحد ما الصفحة الجديدة تفتح، للنت البطيء. دايماً موجودة (بس شفافيتها اللي بتتغير)، فمفيش حاجة بتتحرك، ومستنية 100ms عشان التنقل السريع مايومضش.",
  en: "A small dot on the link that was just clicked, until the next page opens, for slow networks. Always rendered (only its opacity changes), so nothing shifts, and delayed 100 ms so fast navigations don't flash it.",
};
const L = (ar: string, en: string) => ({ ar, en });
const DOT = "size-1.5 shrink-0 rounded-full bg-brand-solid transition-opacity";

const meta = {
  title: "Components/Atoms/link-pending",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function LinkPendingPage() {
  return (
    <ComponentPage name="link-pending" level="atoms" status="beta" description={DESCRIPTION}>
      <Section n="01" title={L("الحالتين", "Both states")} description={L("في الـ sidebar، جنب اسم الصفحة.", "In the sidebar, beside the page's name.")}>
        <Stage className="justify-center gap-16">
          <Specimen caption="idle">
            <span className="flex items-center gap-2 text-body">Vehicles<span aria-hidden className={cn(DOT, "opacity-0")} /></span>
          </Specimen>
          <Specimen caption="pending">
            <span className="flex items-center gap-2 text-body">Vehicles<span aria-hidden className={cn(DOT, "animate-pulse opacity-100")} /></span>
          </Specimen>
        </Stage>
      </Section>
    </ComponentPage>
  );
}

export const LinkPending_: StoryObj = { name: "link-pending", render: () => <LinkPendingPage /> };
