import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Fuel, Gauge, House, Map, Siren, Truck, Users, Wrench, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/atoms/badge";
import { LogoMark } from "@/components/brand/logo";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "@/components/organisms/sidebar";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Organisms › sidebar. Doc: docs/design-system/03-components/organisms/sidebar.md.
// The office navigation, drawn in place (collapsible="none") so it sits in
// the stage; in the app it is fixed to the side and folds to icons.

const DESCRIPTION = {
  ar: "القايمة الجانبية للمكتب: الشعار، «الرئيسية»، وبعدين الصفحات متجمعة حسب الشغل (متابعة، تشغيل، أسطول، صيانة). بتتقفل لأيقونات بس، وعلى الموبايل بتطلع sheet. في العربي بتبقى على اليمين.",
  en: "The office navigation: the logo, Home, then the pages grouped by the job (monitor, operate, fleet, maintain). It folds to icons, and on a phone it opens as a sheet. In Arabic it sits on the right.",
};
const L = (ar: string, en: string) => ({ ar, en });

const meta = {
  title: "Components/Organisms/sidebar",
  tags: ["!autodocs"],
  parameters: { nextjs: { appDirectory: true, navigation: { segments: [["lang", "en"]] } } },
} satisfies Meta;
export default meta;

const GROUPS: { label: string; items: { name: string; icon: LucideIcon; count?: number }[] }[] = [
  { label: "Monitor", items: [{ name: "Overview", icon: Gauge }, { name: "Live map", icon: Map }, { name: "Incidents", icon: Siren, count: 2 }] },
  { label: "Fleet", items: [{ name: "Vehicles", icon: Truck }, { name: "Drivers", icon: Users }] },
  { label: "Maintain", items: [{ name: "Maintenance", icon: Wrench, count: 10 }, { name: "Fuel", icon: Fuel }] },
];
const PAGES = ["Home", ...GROUPS.flatMap((g) => g.items.map((i) => i.name))];

function SidebarPage() {
  const [active, setActive] = useState("Fuel");
  const [counts, setCounts] = useState(true);
  const [labels, setLabels] = useState(true);
  return (
    <ComponentPage name="sidebar" level="organisms" status="beta" description={DESCRIPTION}>
      <Section
        n="01"
        title={L("القايمة", "The menu")}
        description={L(
          "الصفحة المفتوحة بتنور. العدّاد الأحمر بيقول فيه كام حاجة مستنية (حوادث، صيانة) وبيختفي لما القايمة تتقفل لأيقونات.",
          "The open page lights up. The red count says how many things are waiting (incidents, maintenance) and hides when the menu folds to icons."
        )}
      >
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "active", kind: "select", options: PAGES, value: active, onChange: setActive },
              { name: "counts", kind: "boolean", value: counts, onChange: setCounts },
              { name: "group labels", kind: "boolean", value: labels, onChange: setLabels },
            ]}
          />
          <Stage fill="page" className="min-w-0 flex-1">
            <Specimen caption='collapsible="none"'>
              <SidebarProvider className="min-h-0">
                <Sidebar collapsible="none" className="h-[30rem] rounded-xl border border-default">
                  <SidebarHeader className="h-11 shrink-0 justify-center py-0">
                    <div className="flex items-center gap-2 px-2 text-body font-semibold">
                      <LogoMark className="size-6" />
                      <span>Masar</span>
                    </div>
                  </SidebarHeader>
                  <SidebarContent>
                    <SidebarGroup className="pt-2 pb-0">
                      <SidebarMenu>
                        <SidebarMenuItem>
                          <SidebarMenuButton className="h-7 text-body" isActive={active === "Home"}>
                            <House />
                            <span>Home</span>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      </SidebarMenu>
                    </SidebarGroup>
                    {GROUPS.map((g) => (
                      <SidebarGroup key={g.label} className="py-1">
                        {labels && <SidebarGroupLabel className="h-7">{g.label}</SidebarGroupLabel>}
                        <SidebarMenu>
                          {g.items.map(({ name, icon: Icon, count }) => (
                            <SidebarMenuItem key={name}>
                              <SidebarMenuButton className="h-7 text-body" isActive={active === name}>
                                <Icon />
                                <span>{name}</span>
                                {counts && count ? <Badge tone="danger" variant="solid" count={count} locale="en" className="ms-auto" /> : null}
                              </SidebarMenuButton>
                            </SidebarMenuItem>
                          ))}
                        </SidebarMenu>
                      </SidebarGroup>
                    ))}
                  </SidebarContent>
                </Sidebar>
              </SidebarProvider>
            </Specimen>
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

export const Sidebar_: StoryObj = { name: "sidebar", render: () => <SidebarPage /> };
