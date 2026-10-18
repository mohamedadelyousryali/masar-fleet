"use client";

import Link from "next/link";
import { FlaskConical, Play, RadioTower, RotateCcw, Signal, Smartphone, Truck } from "lucide-react";
import { toast } from "sonner";
import { cutWaslAction, hardImpactAction, playHeroAction, resetDemoAction, restoreWaslAction } from "@/server/actions";
import {
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/molecules/dropdown-menu";
import type { Dictionary } from "@/i18n/dictionary";
import { fill } from "@/i18n/fill";
import { useAction } from "@/lib/use-action";

// Portfolio-only: lets a reviewer trigger the case-study story on demand,
// instead of waiting for something to go wrong in the simulation. Lives in
// the name menu so it stays out of the way of the real app. Each item's
// hint shows on hover.
export function DemoMenu({ locale, labels }: { locale: string; labels: Dictionary["demo"] }) {
  const { pending, run } = useAction();
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        <FlaskConical />
        {labels.title}
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="w-64">
        <DropdownMenuItem title={labels.playHint} disabled={pending} onClick={() => run(() => playHeroAction(locale), { success: "done" })}>
          <Play />
          {labels.play.replace(/^▶\s*/, "")}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem title={labels.cutWaslHint} disabled={pending} onClick={() => run(() => cutWaslAction(locale), { success: "done" })}>
          <RadioTower />
          {labels.cutWasl}
        </DropdownMenuItem>
        <DropdownMenuItem disabled={pending} onClick={() => run(() => restoreWaslAction(locale), { success: "done" })}>
          <Signal />
          {labels.restoreWasl}
        </DropdownMenuItem>
        <DropdownMenuItem
          title={labels.hardImpactHint}
          disabled={pending}
          onClick={() =>
            run(() => hardImpactAction(), {
              failure: () => labels.hardImpactNone,
              onDone: (r) => {
                if (!r.ok) return;
                const driver = locale === "ar" ? r.driver.nameAr : r.driver.nameEn;
                toast.success(fill(labels.hardImpactSent, { driver, plate: r.plate }));
              },
            })
          }
        >
          <Truck />
          {labels.hardImpact}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link prefetch={false} href={`/${locale}/driver/login`} target="_blank" />}>
          <Smartphone />
          {labels.openDriver}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem title={labels.resetHint} disabled={pending} onClick={() => run(() => resetDemoAction(locale), { success: "done" })}>
          <RotateCcw />
          {labels.reset}
        </DropdownMenuItem>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}
