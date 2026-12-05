import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Skeleton } from "@/components/atoms/skeleton";
import { DetailSkeleton, ListSkeleton, LoadingRegion, PageSkeleton } from "@/components/organisms/page-skeleton";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Organisms › page-skeleton. Doc: docs/design-system/03-components/organisms/page-skeleton.md.
// One page: pick the page shape; the stage shows it as the app does while loading.

const DESCRIPTION = {
  ar: "شكل الصفحة وهي بتحمّل: dashboard أو list أو detail، مش spinner، عشان مفيش حاجة تنط لما الأرقام توصل. الـ region بيقول «بيحمّل…» لقارئ الشاشة.",
  en: "The loading shape of a whole page: dashboard, list or detail, not a spinner, so nothing jumps when the numbers arrive. The region says \"Loading…\" to a screen reader.",
};
const L = (ar: string, en: string) => ({ ar, en });
const SHAPES = ["dashboard", "list", "detail", "custom"] as const;
type Shape = (typeof SHAPES)[number];

const meta = {
  title: "Components/Organisms/page-skeleton",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function PageSkeletonPage() {
  const [shape, setShape] = useState<Shape>("list");
  const [kpis, setKpis] = useState("6");
  const [rows, setRows] = useState("8");
  return (
    <ComponentPage name="page-skeleton" level="organisms" status="beta" description={DESCRIPTION}>
      <Section
        n="01"
        title={L("كل الأشكال", "Every shape")}
        description={L(
          "PageSkeleton للـ dashboard (KPIs ثم panels)، ListSkeleton لصفحات الجداول، DetailSkeleton لصفحة واحدة. صفحة ليها شكل خاص (الخريطة، تطبيق السواق) بتلف الـ skeletons بتاعتها في LoadingRegion.",
          "PageSkeleton for a dashboard (KPIs, then panels), ListSkeleton for table pages, DetailSkeleton for one record. A page with its own shape (the map, the driver app) wraps its skeletons in LoadingRegion."
        )}
      >
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "shape", kind: "select", options: SHAPES, value: shape, onChange: (v) => setShape(v as Shape) },
              { name: "kpis", kind: "select", options: ["0", "3", "6"], value: kpis, onChange: setKpis, disabled: shape !== "dashboard" },
              { name: "rows", kind: "select", options: ["4", "8", "12"], value: rows, onChange: setRows, disabled: shape !== "list" },
            ]}
          />
          <Stage fill="page" className="min-w-0 flex-1 flex-col items-stretch">
            <Specimen caption={shape}>
              <div className="w-[44rem] max-w-full">
                {shape === "dashboard" && <PageSkeleton label="Loading…" kpis={Number(kpis)} />}
                {shape === "list" && <ListSkeleton label="Loading…" rows={Number(rows)} />}
                {shape === "detail" && <DetailSkeleton label="Loading…" />}
                {shape === "custom" && (
                  <LoadingRegion label="Loading…" className="flex flex-col gap-4">
                    <Skeleton radius="2xl" className="h-20" />
                    <Skeleton radius="2xl" className="h-56" />
                  </LoadingRegion>
                )}
              </div>
            </Specimen>
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

export const PageSkeleton_: StoryObj = { name: "page-skeleton", render: () => <PageSkeletonPage /> };
