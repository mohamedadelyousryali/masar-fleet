"use client";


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
    <div role="alertdialog" aria-modal="true" className="fixed inset-0 z-50 flex flex-col bg-brand-solid text-on-brand">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-8 p-6 text-center">
        <p className="text-sm tracking-wide uppercase opacity-80">{labels.important}</p>
        <span className="grid size-28 place-items-center rounded-full bg-(--color-text-on-brand)/20">
          <Icon className="size-14" />
        </span>
        <p dir={rtl ? "rtl" : "ltr"} className="text-2xl leading-relaxed font-semibold">
          {text}
        </p>
        <button onClick={speak} className="flex items-center gap-2 rounded-full border border-(--color-text-on-brand)/40 px-4 py-2 text-sm">
          <Volume2 className="icon-size-md" />
          {labels.listen}
        </button>
      </div>
      <div className="mx-auto w-full max-w-md p-6">
        <button
          disabled={pending}
          onClick={() => act(() => driverAckAction(messageId))}
          className="h-16 w-full rounded-2xl bg-(--color-text-on-brand) text-lg font-semibold text-brand disabled:opacity-60"
        >
          {labels.understood}
        </button>
      </div>
    </div>
  );
}
