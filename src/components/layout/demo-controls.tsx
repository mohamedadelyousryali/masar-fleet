"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { FlaskConical, Play, RadioTower, RotateCcw, Smartphone, X } from "lucide-react";
import { cutWaslAction, playHeroAction, resetDemoAction, restoreWaslAction } from "@/server/actions";
import { Button } from "@/components/ui/button";

type Labels = {
  title: string;
  hint: string;
  play: string;
  playHint: string;
  reset: string;
  resetHint: string;
  openDriver: string;
  cutWasl: string;
  cutWaslHint: string;
  restoreWasl: string;
};

// Portfolio-only panel: lets a reviewer trigger the case-study story on
// demand, instead of waiting for something to go wrong in the simulation.
export function DemoControls({ locale, labels }: { locale: string; labels: Labels }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  return (
    <div className="relative">
      <Button variant="outline" size="sm" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <FlaskConical className="size-4" />
        {labels.title}
      </Button>
      {open && (
        <div className="absolute end-0 top-10 z-50 w-80 rounded-xl border bg-popover p-4 shadow-xl">
          <div className="mb-3 flex items-start justify-between gap-2">
            <p className="text-sm text-muted-foreground">{labels.hint}</p>
            <button onClick={() => setOpen(false)} className="rounded p-0.5 hover:bg-muted" aria-label="close">
              <X className="size-4" />
            </button>
          </div>
          <div className="flex flex-col gap-3">
            <div>
              <Button className="w-full" disabled={pending} onClick={() => start(async () => void (await playHeroAction(locale)))}>
                <Play className="size-4" />
                {labels.play}
              </Button>
              <p className="mt-1.5 text-xs text-muted-foreground">{labels.playHint}</p>
            </div>
            <div className="border-t pt-3">
              <div className="flex flex-col gap-1.5">
                <Button variant="outline" size="sm" className="w-full" disabled={pending} onClick={() => start(async () => void (await cutWaslAction(locale)))}>
                  <RadioTower className="size-4" />
                  {labels.cutWasl}
                </Button>
                <Button variant="ghost" size="sm" className="w-full" disabled={pending} onClick={() => start(async () => void (await restoreWaslAction(locale)))}>
                  {labels.restoreWasl}
                </Button>
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground">{labels.cutWaslHint}</p>
            </div>
            <Link
              href={`/${locale}/driver/login`}
              target="_blank"
              className="flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-muted"
            >
              <Smartphone className="size-4" />
              {labels.openDriver}
            </Link>
            <div className="border-t pt-3">
              <Button variant="ghost" size="sm" className="w-full" disabled={pending} onClick={() => start(async () => void (await resetDemoAction(locale)))}>
                <RotateCcw className="size-4" />
                {labels.reset}
              </Button>
              <p className="mt-1 text-center text-xs text-muted-foreground">{labels.resetHint}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
