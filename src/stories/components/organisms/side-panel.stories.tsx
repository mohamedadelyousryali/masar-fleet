import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Skeleton } from "@/components/atoms/skeleton";
import { Badge } from "@/components/atoms/badge";
import { Button } from "@/components/atoms/button";
import { DescriptionList, DescriptionRow } from "@/components/molecules/description-list";
import { PanelHost, PanelShell, SidePanel, SidePanelClose } from "@/components/organisms/side-panel";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Organisms › side-panel. Doc: docs/design-system/03-components/organisms/side-panel.md.
// The host, the table it sits beside, and the panel, as on the Fuel and
// Maintenance pages. Below the laptop width the panel fills the screen.

const DESCRIPTION = {
  ar: "لوحة بتتفتح جنب الجدول لما تدوس على صف أو كارت، والـ URL بيقول إيه المفتوح. على الموبايل بتملا الشاشة. بتتفتح فاضية على طول وتتملا لما السيرفر يرد، وبتقفل بحركة قبل ما الـ URL يتغير.",
  en: "A panel that opens beside the table when a row or card is clicked; the URL says what is open. On a phone it fills the screen. It slides in empty at once and fills when the server answers, and slides out before the URL changes.",
};
const L = (ar: string, en: string) => ({ ar, en });

const meta = {
  title: "Components/Organisms/side-panel",
  tags: ["!autodocs"],
  parameters: { nextjs: { appDirectory: true, navigation: { segments: [["lang", "en"]] } } },
} satisfies Meta;
export default meta;

function SidePanelPage() {
  const [width, setWidth] = useState("420");
  const [state, setState] = useState("open");
  const [corner, setCorner] = useState(true);
  return (
    <ComponentPage name="side-panel" level="organisms" status="beta" description={DESCRIPTION}>
      <Section
        n="01"
        title={L("جنب الجدول", "Beside the table")}
        description={L(
          "PanelHost بيلف الجدول واللوحة ويحدد العرض (420 للوقود، 500 للصيانة). SidePanel هو اللوحة نفسها، وSidePanelClose هو الـ X بتاعها. loading هو الشكل اللي بيظهر لحد ما السيرفر يرد.",
          "PanelHost wraps the table and the panel and sets the width (420 on Fuel, 500 on Maintenance). SidePanel is the panel itself and SidePanelClose its X. loading is what shows until the server answers."
        )}
      >
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "width", kind: "select", options: ["420", "500"], value: width, onChange: setWidth },
              { name: "state", kind: "select", options: ["open", "loading"], value: state, onChange: setState },
              { name: "close in corner", kind: "boolean", value: corner, onChange: setCorner },
            ]}
          />
          <Stage fill="page" className="min-w-0 flex-1 flex-col items-stretch">
            <Specimen caption={`PanelHost width ${width}`}>
              <div className="flex h-[26rem] w-[44rem] max-w-full">
                <PanelHost key={`${width}-${state}`} hasPanel width={Number(width)}>
                  <div className="flex min-w-0 flex-1 flex-col gap-2 rounded-xl border border-default bg-surface p-4">
                    {Array.from({ length: 7 }, (_, i) => (
                      <Skeleton key={i} shape="text" className={i === 0 ? "w-40" : "w-full"} />
                    ))}
                  </div>
                  <PanelShell>
                    {state === "loading" ? (
                      <SidePanel aria-busy className="gap-3 overflow-y-visible p-4">
                        <Skeleton shape="text" textStyle="subtitle" className="w-40" />
                        <Skeleton shape="text" className="w-56 max-w-full" />
                        <Skeleton radius="lg" className="mt-4 h-24" />
                      </SidePanel>
                    ) : (
                      <SidePanel aria-label="WO-2001">
                        <header className="flex items-start justify-between gap-3 border-b p-4">
                          <div className="min-w-0">
                            <p className="text-caption text-tertiary">WO-2001</p>
                            <h2 className="mt-1 text-subtitle">Brake pads, front axle</h2>
                            <Badge dot tone="warning" className="mt-2">Waiting for parts</Badge>
                          </div>
                          {!corner && <SidePanelClose href="#" label="Close" />}
                        </header>
                        <div className="border-b p-4">
                          <DescriptionList>
                            <DescriptionRow label="Workshop">Al-Malqa Motors</DescriptionRow>
                            <DescriptionRow label="Ready by">Dec 8, 2026</DescriptionRow>
                            <DescriptionRow label="Quote">1,240 SAR</DescriptionRow>
                          </DescriptionList>
                        </div>
                        <div className="p-4">
                          <Button size="sm" variant="secondary" className="w-full">Open the work order</Button>
                        </div>
                        {corner && <SidePanelClose href="#" label="Close" corner />}
                      </SidePanel>
                    )}
                  </PanelShell>
                </PanelHost>
              </div>
            </Specimen>
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

export const SidePanel_: StoryObj = { name: "side-panel", render: () => <SidePanelPage /> };
