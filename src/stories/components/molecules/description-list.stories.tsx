import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Fuel, Gauge, MapPin, User } from "lucide-react";
import { DescriptionList, DescriptionRow } from "@/components/molecules/description-list";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Molecules › description-list. Doc: docs/design-system/03-components/molecules/description-list.md.
// One page: pick the properties, the stage shows the list both ways.

const DESCRIPTION = {
  ar: "قايمة حقايق: الاسم في البداية والقيمة في الآخر، وخط رفيع بين كل صف. بيانات المركبة، عميل الشحنة وميعادها، رقم الوثيقة وتاريخ انتهائها.",
  en: "A list of facts: the label at the start, the value at the end, a hairline between rows. A vehicle's details, a shipment's customer and window, a document's number and expiry.",
};
const L = (ar: string, en: string) => ({ ar, en });
const ROWS = [
  { icon: User, label: "Driver", value: "Abdullah Al-Qahtani" },
  { icon: Gauge, label: "Speed", value: "64 km/h" },
  { icon: Fuel, label: "Fuel", value: "87%" },
  { icon: MapPin, label: "VIN", value: "JHMCM56557C404453", ltr: true },
];
const COUNT = ["2", "3", "4"] as const;

const meta = {
  title: "Components/Molecules/description-list",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function DescriptionListPage() {
  const [icons, setIcons] = useState(false);
  const [count, setCount] = useState<(typeof COUNT)[number]>("4");
  const [code, setCode] = useState(true);
  const rows = ROWS.slice(0, Number(count));
  return (
    <ComponentPage name="description-list" level="molecules" status="beta" description={DESCRIPTION}>
      <Section
        n="01"
        title={L("الشكلين", "Both forms")}
        description={L(
          "غيّر الـ properties والقايمة تتغير. من غير أيقونات الصف compact (تفاصيل صفحة)؛ بالأيقونات الصف ارتفاعه 44 (panel الخريطة). القيم اللي ماتتقلبش زي الـ VIN بتاخد valueDir=\"ltr\" وخط mono.",
          "Change the properties and the list follows. Without icons a row is compact (a detail page); with icons it is 44 tall (the map panel). Values that never mirror, like a VIN, take valueDir=\"ltr\" and the mono font."
        )}
      >
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "rows", kind: "select", options: COUNT, value: count, onChange: (v) => setCount(v as (typeof COUNT)[number]) },
              { name: "icon", kind: "boolean", value: icons, onChange: setIcons },
              { name: "code value ltr", kind: "boolean", value: code, onChange: setCode },
            ]}
          />
          <Stage className="min-w-0 flex-1 justify-center">
            <Specimen caption={icons ? "icon" : "default"}>
              <DescriptionList className="w-96 text-body">
                {rows.map((r) => (
                  <DescriptionRow
                    key={r.label}
                    label={r.label}
                    icon={icons ? r.icon : undefined}
                    valueDir={code && r.ltr ? "ltr" : undefined}
                    valueClassName={code && r.ltr ? "font-mono text-caption" : undefined}
                  >
                    {r.value}
                  </DescriptionRow>
                ))}
              </DescriptionList>
            </Specimen>
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

export const DescriptionList_: StoryObj = { name: "description-list", render: () => <DescriptionListPage /> };
