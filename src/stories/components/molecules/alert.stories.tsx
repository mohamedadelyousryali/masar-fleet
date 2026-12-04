import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { CircleAlert, CircleCheck, Info, Lock, TriangleAlert } from "lucide-react";
import { Alert, ALERT_SIZES, ALERT_TONES, type AlertSize, type AlertTone } from "@/components/molecules/alert";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";

// Components › Molecules › alert. Doc: docs/design-system/03-components/molecules/alert.md.
// One page: pick the properties, the row shows the pick in every tone.

const DESCRIPTION = {
  ar: "رسالة لازم اليوزر ياخد باله منها، ملونة بالـ tone بتاعها: غلط في الدخول، «الصفحة دي للقراية بس»، تأكيد إن حاجة نجحت. بتفضل في الصفحة، مش toast.",
  en: "A message the user must notice, tinted with its tone: a sign-in error, \"you can only view this page\", a confirmation that something worked. It stays on the page; it is not a toast.",
};
const L = (ar: string, en: string) => ({ ar, en });
const ICON: Record<AlertTone, React.ReactNode> = {
  neutral: <Lock />,
  info: <Info />,
  success: <CircleCheck />,
  warning: <TriangleAlert />,
  danger: <CircleAlert />,
};

const meta = {
  title: "Components/Molecules/alert",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function AlertPage() {
  const [size, setSize] = useState<AlertSize>("md");
  const [icon, setIcon] = useState(true);
  const [text, setText] = useState("The email or password is wrong.");
  return (
    <ComponentPage name="alert" level="molecules" status="beta" description={DESCRIPTION}>
      <Section
        n="01"
        title={L("كل الـ tones", "Every tone")}
        description={L(
          "غيّر الـ properties، والصف كله يتغير. sm جنب control، و md في المكتب، و lg في تطبيق السواق. رسالة غلط ظهرت دلوقتي بتاخد role=\"alert\"، ونجاح ظهر دلوقتي بياخد role=\"status\".",
          "Change the properties and the whole row follows. sm sits beside a control, md in the office, lg in the driver app. An error that just appeared takes role=\"alert\", a success that just appeared role=\"status\"."
        )}
      >
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "size", kind: "select", options: ALERT_SIZES, value: size, onChange: (v) => setSize(v as AlertSize) },
              { name: "icon", kind: "boolean", value: icon, onChange: setIcon },
              { name: "text", kind: "text", value: text, onChange: setText },
            ]}
          />
          <Stage className="grid min-w-0 flex-1 grid-cols-1 content-center gap-y-6">
            {ALERT_TONES.map((tone) => (
              <Specimen key={tone} caption={tone}>
                <Alert tone={tone} size={size} icon={icon ? ICON[tone] : undefined} className="w-80">
                  {text}
                </Alert>
              </Specimen>
            ))}
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

export const Alert_: StoryObj = { name: "alert", render: () => <AlertPage /> };
