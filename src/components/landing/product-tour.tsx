"use client";

import { useState } from "react";
import Image from "next/image";
import { Check, CircleAlert, Fuel, ChartColumn, Wrench } from "lucide-react";
import type { Locale } from "@/i18n/config";
import type { LandingCopy } from "@/i18n/landing";

const ICON = { incidents: CircleAlert, fuel: Fuel, maintenance: Wrench, reports: ChartColumn } as const;

// A browser window around a real screen of the app.
export function BrowserFrame({ src, alt, url, priority = false }: { src: string; alt: string; url: string; priority?: boolean }) {
  return (
    <div className="lp-frame">
      <div className="flex h-9 items-center gap-3 border-b border-(--colors-brand-950)/8 bg-(--colors-brand-50) px-4" dir="ltr">
        <span className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-(--colors-brand-950)/15" />
          <span className="size-2.5 rounded-full bg-(--colors-brand-950)/15" />
          <span className="size-2.5 rounded-full bg-(--colors-brand-950)/15" />
        </span>
        <span className="mx-auto truncate rounded-md bg-(--colors-white) px-3 py-0.5 text-xs text-(--colors-brand-950)/55">{url}</span>
        <span className="w-[46px]" />
      </div>
      <Image src={src} alt={alt} width={2000} height={1250} priority={priority} sizes="(min-width: 1024px) 1100px, 100vw" className="block h-auto w-full" />
    </div>
  );
}

// Product tour: one tab per module, each a real screen with three points.
export function ProductTour({ t, locale }: { t: LandingCopy["tour"]; locale: Locale }) {
  const [i, setI] = useState(0);
  const tab = t.tabs[i];
  return (
    <div>
      <div role="tablist" aria-label={t.eyebrow} className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
        {t.tabs.map((x, k) => {
          const Icon = ICON[x.k as keyof typeof ICON];
          const on = k === i;
          return (
            <button
              key={x.k}
              role="tab"
              id={`tour-tab-${x.k}`}
              aria-selected={on}
              aria-controls="tour-panel"
              onClick={() => setI(k)}
              className={`flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition ${
                on ? "border-transparent lp-grad-bg text-white shadow-md" : "border-[var(--line-strong)] text-[var(--muted)] hover:text-[var(--fg)]"
              }`}
            >
              <Icon className="icon-size-md" />
              {x.label}
            </button>
          );
        })}
      </div>

      <div id="tour-panel" role="tabpanel" aria-labelledby={`tour-tab-${tab.k}`} className="mt-10 grid items-center gap-10 laptop:grid-cols-[0.8fr_1.6fr] laptop:gap-14">
        <div key={tab.k} className="animate-in fade-in slide-in-from-bottom-2 duration-500">
          <h3 className="font-display text-2xl leading-snug font-semibold [&:lang(en)]:tracking-tight tablet:text-3xl">{tab.title}</h3>
          <ul className="mt-6 space-y-4">
            {tab.points.map((p) => (
              <li key={p} className="flex gap-3 text-[var(--muted)]">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full lp-grad-bg text-white">
                  <Check className="size-3" strokeWidth={3} />
                </span>
                <span className="leading-relaxed">{p}</span>
              </li>
            ))}
          </ul>
        </div>
        <div key={`${tab.k}-shot`} className="animate-in fade-in zoom-in-[0.98] duration-500">
          <BrowserFrame src={`/landing/${tab.img}-${locale}.webp`} alt={tab.title} url={`masar.app/${tab.k}`} />
        </div>
      </div>
    </div>
  );
}
