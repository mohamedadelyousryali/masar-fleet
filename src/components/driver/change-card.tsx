"use client";


import { Button } from "@/components/atoms/button";
import { ChoiceTile } from "@/components/molecules/choice-tile";
import { Check, Coffee, Fuel, PackageMinus, PackagePlus, PackageX, Pencil, Phone, Receipt, TriangleAlert, Volume2, Wrench, type LucideIcon } from "lucide-react";
import { driverAckAction } from "@/server/actions";
import { useAction } from "@/lib/use-action";

const ICONS: Record<string, LucideIcon> = {
  wrench: Wrench,
  "package-plus": PackagePlus,
  "package-minus": PackageMinus,
  "package-x": PackageX,
  pencil: Pencil,
  phone: Phone,
  check: Check,
  receipt: Receipt,
  coffee: Coffee,
  fuel: Fuel,
  "triangle-alert": TriangleAlert,
};

// Full-screen until the driver confirms: a change in plan must never be
// missed or half-read. Icon first, few words, big button, read-aloud.
export function ChangeCard({
  messageId,
  text,
  icon,
  speechLang,
  rtl,
  labels,
}: {
  messageId: string;
  text: string;
  icon: string;
  speechLang: string;
  rtl: boolean;
  labels: { important: string; understood: string; listen: string };
}) {
  const { pending, run: act } = useAction();
  const Icon = ICONS[icon] ?? Wrench;
  const speak = () => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = speechLang;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  };
  return (
    <div role="alertdialog" aria-modal="true" className="fixed inset-0 z-50 flex flex-col bg-brand-solid text-on-brand [--tile-ink:var(--color-text-brand)]">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-8 p-6 text-center">
        <p className="text-body [&:lang(en)]:tracking-wide uppercase opacity-80">{labels.important}</p>
        <span className="grid size-28 place-items-center rounded-full bg-(--color-text-on-brand)/20">
          <Icon className="size-14" />
        </span>
        <p dir={rtl ? "rtl" : "ltr"} className="text-heading leading-relaxed">
          {text}
        </p>
        <Button variant="inverse" onClick={speak} leadingIcon={<Volume2 />} className="rounded-full">
          {labels.listen}
        </Button>
      </div>
      <div className="mx-auto w-full max-w-md p-6">
        <ChoiceTile tone="inverse" fill disabled={pending} onClick={() => act(() => driverAckAction(messageId))} className="w-full">
          {labels.understood}
        </ChoiceTile>
      </div>
    </div>
  );
}
