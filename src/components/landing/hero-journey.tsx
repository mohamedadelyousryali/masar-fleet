"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { CircleAlert, CircleCheck, Fuel, MessageCircle, Route, Truck, Wrench } from "lucide-react";
import type { LandingCopy } from "@/i18n/landing";

// The hero's story as a journey: one road across the page, a truck driving
// it, and at each stop the next thing Masar did, from the first fuel alert
// to "resolved". Reading direction decides which way the truck drives.

type Stop = LandingCopy["hero"]["journey"][number];

const ICON = { fuel: Fuel, incident: CircleAlert, workorder: Wrench, dispatch: Route, driver: MessageCircle, resolved: CircleCheck } as const;

// Road in its own 1200×300 box; stretched to the container (non-scaling strokes).
const ROAD = "M20 150 C160 50 290 50 410 150 S650 250 800 150 S1050 50 1180 150";
const W = 1200;
const H = 300;
// Where the stops sit along the road (fraction of its length).
const AT = [0.05, 0.23, 0.41, 0.59, 0.77, 0.95];

function StopCard({ s, last }: { s: Stop; last: boolean }) {
  const Icon = ICON[s.k as keyof typeof ICON];
  return (
    <div
      className={`flex items-center gap-2.5 rounded-xl border bg-[var(--card)] px-3 py-2.5 shadow-lg shadow-[rgb(11_42_46/0.08)] ${
        last ? "border-[var(--route)]/40 shadow-[0_10px_40px_-10px_rgb(13_148_136/0.45)]" : "border-[var(--line-strong)]"
      }`}
    >
      <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${last ? "lp-grad-bg text-white" : "bg-[var(--route)]/12 text-[var(--route)]"}`}>
        <Icon className="size-4" />
      </span>
      <span className="min-w-0">
        <span className="block font-mono text-[11px] text-[var(--muted)]" dir="ltr">{s.t}</span>
        <span className="block text-sm leading-snug font-semibold whitespace-nowrap">{s.label}</span>
      </span>
    </div>
  );
}

export function HeroJourney({ stops, rtl }: { stops: Stop[]; rtl: boolean }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const path = q("[data-road]")[0] as unknown as SVGPathElement | undefined;
      const done = q("[data-road-done]")[0] as unknown as SVGPathElement | undefined;
      const truck = q("[data-truck]")[0];
      if (!path || !done || !truck) return;

      const total = path.getTotalLength();
      const pos = (p: number) => {
        const pt = path.getPointAtLength(p * total);
        const x = (pt.x / W) * 100;
        return { left: `${rtl ? 100 - x : x}%`, top: `${(pt.y / H) * 100}%` };
      };
      // Place stops (and their cards) on the road.
      q("[data-stop]").forEach((el, i) => Object.assign((el as HTMLElement).style, pos(AT[i])));
      done.style.strokeDasharray = `${total}`;

      const mm = gsap.matchMedia();
      mm.add(
        { motion: "(prefers-reduced-motion: no-preference)", still: "(prefers-reduced-motion: reduce)" },
        (ctx) => {
          const cards = q("[data-stop-card]");
          const dots = q("[data-stop-dot]");
          const proxy = { p: 0 };
          const draw = () => {
            Object.assign((truck as HTMLElement).style, pos(proxy.p));
            done.style.strokeDashoffset = `${total * (1 - proxy.p)}`;
          };
          if (ctx.conditions?.still) {
            proxy.p = 1;
            draw();
            gsap.set(cards, { opacity: 1, y: 0 });
            dots.forEach((d) => d.classList.add("is-reached"));
            return;
          }
          gsap.set(cards, { opacity: 0, y: 10 });
          const tl = gsap.timeline({ repeat: -1, delay: 0.8 });
          tl.set(proxy, { p: 0, onComplete: draw });
          AT.forEach((f, i) => {
            const from = i === 0 ? 0 : AT[i - 1];
            tl.to(proxy, { p: f, duration: 0.4 + (f - from) * 6, ease: "power1.inOut", onUpdate: draw })
              .call(() => dots[i]?.classList.add("is-reached"))
              .to(cards[i], { opacity: 1, y: 0, duration: 0.45, ease: "back.out(1.7)" }, "<")
              .to({}, { duration: 0.35 });
          });
          tl.to(proxy, { p: 1, duration: 0.4, ease: "power1.out", onUpdate: draw })
            .to({}, { duration: 2.6 })
            .to(cards, { opacity: 0, y: -6, duration: 0.4, stagger: 0.04 })
            .call(() => dots.forEach((d) => d.classList.remove("is-reached")));
        }
      );
    },
    { scope: root, dependencies: [rtl] }
  );

  return (
    <div ref={root}>
      {/* Desktop: the road across the hero. */}
      <div className="relative hidden h-[300px] lg:block">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full rtl:-scale-x-100" aria-hidden>
          <defs>
            <linearGradient id="hj-grad" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0" stopColor="#00655c" />
              <stop offset="0.5" stopColor="#0f9d8f" />
              <stop offset="1" stopColor="#0ea5c6" />
            </linearGradient>
          </defs>
          <path d={ROAD} fill="none" stroke="var(--route)" strokeOpacity="0.1" strokeWidth="26" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          <path d={ROAD} fill="none" stroke="var(--route)" strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="8 10" vectorEffect="non-scaling-stroke" />
          <path data-road d={ROAD} fill="none" stroke="none" />
          <path data-road-done d={ROAD} fill="none" stroke="url(#hj-grad)" strokeWidth="4" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>

        {stops.map((s, i) => (
          <div key={s.t} data-stop className="absolute size-0">
            <span
              data-stop-dot
              className="absolute -top-2 -left-2 size-4 rounded-full border-2 border-[var(--route)] bg-[var(--bg)] transition-all duration-300 [&.is-reached]:scale-125 [&.is-reached]:bg-[var(--route)] [&.is-reached]:shadow-[0_0_0_6px_rgb(13_148_136/0.15)]"
            />
            <div data-stop-card className={`absolute left-0 -translate-x-1/2 ${i % 2 ? "top-7" : "bottom-7"}`}>
              <StopCard s={s} last={i === stops.length - 1} />
            </div>
          </div>
        ))}

        <div data-truck className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: rtl ? "98%" : "2%", top: "50%" }}>
          <span className="absolute inset-0 -m-3 rounded-full bg-[var(--aqua)]/25 blur-md" />
          <span className="relative grid size-11 place-items-center rounded-full lp-grad-bg text-white shadow-lg shadow-[rgb(13_148_136/0.4)]">
            <Truck className="size-5 rtl:-scale-x-100" />
          </span>
        </div>
      </div>

      {/* Mobile: the same journey as a vertical timeline. */}
      <ol className="relative space-y-3 lg:hidden">
        <span className="absolute inset-y-4 start-[15px] w-0.5 rounded-full bg-gradient-to-b from-[#00655c] via-[#0f9d8f] to-[#0ea5c6]" />
        {stops.map((s, i) => (
          <li key={s.t} data-reveal className="relative flex items-center gap-3">
            <span className="relative z-[1] size-4 shrink-0 translate-x-0 rounded-full border-2 border-[var(--route)] bg-[var(--route)] ms-[9px]" />
            <StopCard s={s} last={i === stops.length - 1} />
          </li>
        ))}
      </ol>
    </div>
  );
}
