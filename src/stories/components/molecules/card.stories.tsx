import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { MoreHorizontal } from "lucide-react";
import { Button } from "@/components/atoms/button";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, CARD_SIZES, type CardSize } from "@/components/molecules/card";
import { ComponentPage, PropControls, Specimen, Stage } from "@/stories/kit/component";
import { Section } from "@/stories/kit/docs";
import { cn } from "@/lib/utils";

// Components › Molecules › card. Doc: docs/design-system/03-components/molecules/card.md.
// One page: pick the properties, the row shows every state of that pick.

const DESCRIPTION = {
  ar: "السطح اللي المحتوى بيقعد عليه: حافة واحدة، وظل واحد، وزوايا بتكبر على الموبايل. هو slot container: المحتوى بيدخل من الأجزاء بتاعته. لما يبقى link أو button بياخد hover و focus.",
  en: "The surface content sits on: one edge, one shadow, corners that grow on mobile. It is a slot container: the content comes in through its parts. As a link or a button it gets hover and focus.",
};

const L = (ar: string, en: string) => ({ ar, en });

// Hover and pressed drawn without the pointer: the same tokens the card uses
// under :hover and :active when it is a link or a button.
const DRAWN = {
  hover: "border-strong shadow-surface-hover",
  pressed: "bg-surface-hover",
  focused: "focus-ring!",
};

const meta = {
  title: "Components/Molecules/card",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

function CardPage() {
  const [size, setSize] = useState<CardSize>("md");
  const [interactive, setInteractive] = useState(true);
  const [header, setHeader] = useState(true);
  const [title, setTitle] = useState("Truck 12");
  const [description, setDescription] = useState(true);
  const [descriptionText, setDescriptionText] = useState("Riyadh depot");
  const [action, setAction] = useState(false);
  const [content, setContent] = useState(true);
  const [contentText, setContentText] = useState("Next service in 1,200 km");
  const [footer, setFooter] = useState(false);
  const [footerText, setFooterText] = useState("Updated 5 min ago");

  const body = (
    <>
      {header && (
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription>{descriptionText}</CardDescription>}
          {action && !interactive && (
            <CardAction>
              <Button size="sm" variant="ghost" iconOnly aria-label="More">
                <MoreHorizontal />
              </Button>
            </CardAction>
          )}
        </CardHeader>
      )}
      {content && <CardContent className="text-secondary">{contentText}</CardContent>}
      {footer && <CardFooter className="text-caption text-tertiary">{footerText}</CardFooter>}
    </>
  );

  // A card that is a button gets hover, pressed and focus from the element;
  // a plain card can only be selected. An action button inside a card that is
  // a button would nest buttons, so interactive turns the action off.
  const states: { caption: string; className?: string; selected?: boolean; disabled?: boolean }[] = interactive
    ? [
        { caption: "default" },
        { caption: "hover", className: DRAWN.hover },
        { caption: "pressed", className: DRAWN.pressed },
        { caption: "focused", className: DRAWN.focused },
        { caption: "selected", selected: true },
        { caption: "disabled", disabled: true },
      ]
    : [{ caption: "default" }, { caption: "selected", selected: true }];

  return (
    <ComponentPage name="card" level="molecules" status="beta" description={DESCRIPTION}>
      <Section
        n="01"
        title={L("كل الحالات", "Every state")}
        description={L(
          "غيّر الـ properties، والصف كله يتغير. interactive بيرسم الكارت كـ button: ساعتها بس بياخد hover و pressed و focused، وبيقفل الـ action عشان مايبقاش فيه button جوه button. hover و pressed مرسومين بنفس الـ tokens.",
          "Change the properties and the whole row follows. interactive draws the card as a button: only then does it get hover, pressed and focused, and it turns the action off so a button never sits inside a button. Hover and pressed are drawn with the same tokens."
        )}
      >
        <div className="flex flex-col gap-4 laptop:flex-row-reverse">
          <PropControls
            controls={[
              { name: "size", kind: "select", options: CARD_SIZES, value: size, onChange: (v) => setSize(v as CardSize) },
              { name: "interactive", kind: "boolean", value: interactive, onChange: setInteractive },
              { name: "header", kind: "boolean", value: header, onChange: setHeader },
              ...(header
                ? [
                    { name: "title", kind: "text" as const, value: title, onChange: setTitle, nested: true },
                    { name: "description", kind: "boolean" as const, value: description, onChange: setDescription, nested: true },
                    ...(description ? [{ name: "text", kind: "text" as const, value: descriptionText, onChange: setDescriptionText, nested: true }] : []),
                    { name: "action", kind: "boolean" as const, value: action && !interactive, onChange: setAction, nested: true, disabled: interactive },
                  ]
                : []),
              { name: "content", kind: "boolean", value: content, onChange: setContent },
              ...(content ? [{ name: "text", kind: "text" as const, value: contentText, onChange: setContentText, nested: true }] : []),
              { name: "footer", kind: "boolean", value: footer, onChange: setFooter },
              ...(footer ? [{ name: "text", kind: "text" as const, value: footerText, onChange: setFooterText, nested: true }] : []),
            ]}
          />
          <Stage fill="page" className="grid min-w-0 flex-1 grid-cols-1 items-start gap-x-4 gap-y-8 tablet:grid-cols-2 laptop:grid-cols-3">
            {states.map((s) => (
              <Specimen key={s.caption} caption={s.caption}>
                {interactive ? (
                  <Card
                    size={size}
                    selected={s.selected}
                    className={cn("w-52", s.className)}
                    render={<button type="button" disabled={s.disabled} aria-disabled={s.disabled || undefined} />}
                  >
                    {body}
                  </Card>
                ) : (
                  <Card size={size} selected={s.selected} className="w-52">
                    {body}
                  </Card>
                )}
              </Specimen>
            ))}
          </Stage>
        </div>
      </Section>
    </ComponentPage>
  );
}

// Named like the title, so the sidebar shows one "card" entry, not a group.
export const Card_: StoryObj = { name: "card", render: () => <CardPage /> };
