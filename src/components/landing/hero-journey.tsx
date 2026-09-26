"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { CircleAlert, CircleCheck, Fuel, MessageCircle, Route, Truck, Wrench } from "lucide-react";
import type { LandingCopy } from "@/i18n/landing";

// The hero's story as a journey on the ground: a winding road laid on a
// tilted city plane (CSS 3D), a truck driving it into the distance, and at
// each stop the next thing Masar did, from the first fuel alert to
// "resolved". Cards and the truck are billboards: they stand up facing the
// viewer while their anchor points sit on the ground.

type Stop = LandingCopy["hero"]["journey"][number];

const ICON = { fuel: Fuel, incident: CircleAlert, workorder: Wrench, dispatch: Route, driver: MessageCircle, resolved: CircleCheck } as const;

// The ground plane, in its own pixels (the road is drawn 1:1 on it).
const W = 520;
const H = 880;
// From the near edge (bottom) winding away to the far edge (top).
const ROAD = "M300 860 C130 780 120 660 250 590 S430 440 290 350 S110 190 240 110 S380 40 330 0";
// How far the ground leans back (0 = facing you, 90 = flat). Lower feels
// closer, as if the road rises towards the viewer.
const TILT = 48;
// Where the stops sit along the road (fraction of its length).
const AT = [0.08, 0.25, 0.42, 0.59, 0.76, 0.93];
// City blocks on the ground, for a sense of place.
const BLOCKS = [
  [30, 40, 120, 70], [370, 60, 110, 90], [40, 250, 90, 120], [380, 230, 100, 60], [360, 420, 130, 110],
  [30, 440, 110, 80], [60, 640, 90, 110], [370, 640, 120, 80], [390, 760, 90, 90], [40, 790, 120, 60],
] as const;

function StopCard({ s, last }: { s: Stop; last: boolean }) {
  const Icon = ICON[s.k as keyof typeof ICON];
  return (
    <div
      className={`flex items-center gap-2.5 rounded-xl border bg-[var(--card)] px-3 py-2.5 shadow-lg shadow-[rgb(11_42_46/0.1)] ${
        last ? "border-[var(--route)]/40 shadow-[0_10px_40px_-10px_rgb(13_148_136/0.5)]" : "border-[var(--line-strong)]"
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
  // Tilt the ground so the far end of the road leans away from the copy
  // (the eye stays in the reading flow instead of being pulled across it).
  const rz = rtl ? -18 : 18;
  // Cards sit beside the truck, on the side away from the copy.
  const side = rtl ? -1 : 1;
  const ground = `scale(0.8) rotateX(${TILT}deg) rotateZ(${rz}deg)`;
  const billboard = `rotateZ(${-rz}deg) rotateX(-${TILT}deg)`;

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const path = q("[data-road]")[0] as unknown as SVGPathElement | undefined;
      const done = q("[data-road-done]")[0] as unknown as SVGPathElement | undefined;
      const truck = q("[data-truck]")[0] as HTMLElement | undefined;
      if (!path || !done || !truck) return;

      const total = path.getTotalLength();
      // The truck drives from the far end (top) towards the viewer, so trip
      // progress t runs backwards along the drawn path.
      const at = (t: number) => {
        const pt = path.getPointAtLength((1 - t) * total);
        return { left: `${pt.x}px`, top: `${pt.y}px` };
      };
      q("[data-stop]").forEach((el, i) => Object.assign((el as HTMLElement).style, at(AT[i])));
      done.style.strokeDasharray = `${total} ${total}`;

      const mm = gsap.matchMedia();
      mm.add({ motion: "(prefers-reduced-motion: no-preference)", still: "(prefers-reduced-motion: reduce)" }, (ctx) => {
        const cards = q("[data-stop-card]");
        const dots = q("[data-stop-dot]");
        const proxy = { p: 0 };
        const draw = () => {
          Object.assign(truck.style, at(proxy.p));
          // Paint only what's been driven: from the truck back to the far end.
          done.style.strokeDashoffset = `${-total * (1 - proxy.p)}`;
        };
        if (ctx.conditions?.still) {
          proxy.p = 1;
          draw();
          gsap.set(cards, { opacity: 0 });
          gsap.set(cards[cards.length - 1], { opacity: 1 });
          dots.forEach((d) => d.classList.add("is-reached"));
          return;
        }
        draw();
        gsap.set(cards, { opacity: 0 });
        gsap.to(q("[data-truck-body]"), { y: -4, duration: 0.5, ease: "sine.inOut", yoyo: true, repeat: -1 });
        const tl = gsap.timeline({ repeat: -1, delay: 0.8 });
        tl.set(proxy, { p: 0, onComplete: draw });
        AT.forEach((f, i) => {
          const from = i === 0 ? 0 : AT[i - 1];
          tl.to(proxy, { p: f, duration: 0.4 + (f - from) * 7, ease: "power1.inOut", onUpdate: draw })
            .call(() => dots[i]?.classList.add("is-reached"))
            // One card at a time: the last step makes way for the new one;
            // the lit dots on the road keep the trail.
            .to(cards[i - 1] ?? [], { opacity: 0, x: -side * 10, filter: "blur(4px)", duration: 0.35, ease: "power2.in" }, "<")
            .fromTo(
              cards[i],
              { opacity: 0, x: side * 16, scale: 0.96, filter: "blur(6px)" },
              { opacity: 1, x: 0, scale: 1, filter: "blur(0px)", duration: 0.6, ease: "power3.out" },
              "<0.15"
            )
            .to({}, { duration: 0.9 });
        });
        tl.to(proxy, { p: 1, duration: 0.5, ease: "power1.out", onUpdate: draw })
          .to({}, { duration: 2.6 })
          .to(cards[cards.length - 1], { opacity: 0, x: -side * 10, filter: "blur(4px)", duration: 0.4 })
          .call(() => dots.forEach((d) => d.classList.remove("is-reached")));
      });
    },
    { scope: root, dependencies: [rtl] }
  );

  return (
    <div ref={root}>
      {/* Desktop: the road on a tilted ground plane. */}
      <div className="relative hidden h-[600px] [perspective:1500px] lg:block" aria-hidden>
        <div
          // Pushed away from the copy into the open space: more on wide
          // screens, less on laptops so the first card stays on screen.
          className={`absolute top-1/2 left-1/2 [transform-style:preserve-3d] ${rtl ? "[--shift:-25px] 2xl:[--shift:-70px]" : "[--shift:25px] 2xl:[--shift:70px]"}`}
          style={{ width: W, height: H, marginLeft: `calc(${-W / 2}px + var(--shift))`, marginTop: -H / 2 - 40, transform: ground }}
        >
          {/* The ground: a soft mint field with a street grid and blocks, fading at the edges. */}
          <div className="absolute -inset-24 rounded-[48px] bg-[radial-gradient(closest-side,rgb(20_184_166/0.16),rgb(14_165_198/0.06)_60%,transparent)]" />
          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 overflow-visible">
            <defs>
              <pattern id="hj-streets" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M0 0H40M0 0V40" stroke="var(--route)" strokeOpacity="0.1" strokeWidth="1" fill="none" />
              </pattern>
              <radialGradient id="hj-fade" cx="50%" cy="50%" r="55%">
                <stop offset="0.55" stopColor="#fff" />
                <stop offset="1" stopColor="#fff" stopOpacity="0" />
              </radialGradient>
              <mask id="hj-mask">
                <rect x="-80" y="-80" width={W + 160} height={H + 160} fill="url(#hj-fade)" />
              </mask>
              <linearGradient id="hj-grad" x1="0" x2="0" y1="1" y2="0">
                <stop offset="0" stopColor="#00655c" />
                <stop offset="0.5" stopColor="#0f9d8f" />
                <stop offset="1" stopColor="#0ea5c6" />
              </linearGradient>
            </defs>
            <g mask="url(#hj-mask)">
              <rect x="-80" y="-80" width={W + 160} height={H + 160} fill="url(#hj-streets)" />
              {BLOCKS.map(([x, y, w, h]) => (
                <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} rx="10" fill="#ffffff" stroke="var(--route)" strokeOpacity="0.12" />
              ))}
            </g>
            {/* The road: asphalt band, kerbs, centre dashes, then the driven part. */}
            <path d={ROAD} fill="none" stroke="#ffffff" strokeWidth="52" strokeLinecap="round" />
            <path d={ROAD} fill="none" stroke="var(--route)" strokeOpacity="0.14" strokeWidth="52" strokeLinecap="round" />
            <path d={ROAD} fill="none" stroke="#ffffff" strokeWidth="44" strokeLinecap="round" />
            <path d={ROAD} fill="none" stroke="var(--route)" strokeOpacity="0.35" strokeWidth="2" strokeDasharray="12 12" />
            <path data-road d={ROAD} fill="none" stroke="none" />
            <path data-road-done d={ROAD} fill="none" stroke="url(#hj-grad)" strokeWidth="8" strokeLinecap="round" strokeOpacity="0.9" />
          </svg>

          {stops.map((s) => (
            <div key={s.t} data-stop className="absolute size-0 [transform-style:preserve-3d]">
              {/* On the ground. */}
              <span
                data-stop-dot
                className="absolute -top-3 -left-3 size-6 rounded-full border-[3px] border-[var(--route)] bg-white transition-all duration-300 [&.is-reached]:bg-[var(--route)] [&.is-reached]:shadow-[0_0_0_10px_rgb(13_148_136/0.18)]"
              />
            </div>
          ))}

          <div data-truck className="absolute size-0 [transform-style:preserve-3d]">
            <span className="absolute -top-5 -left-8 h-10 w-16 rounded-full bg-[rgb(11_42_46/0.18)] blur-md" />
            <div className="absolute top-0 left-0" style={{ transform: billboard, transformOrigin: "0 0" }}>
              {/* The current step, standing beside the truck and travelling with it. */}
              {stops.map((s, i) => (
                <div key={s.t} data-stop-card className={`absolute bottom-3 ${side < 0 ? "right-10" : "left-10"}`}>
                  {/* Undo most of the scene's 0.8 scale so the card reads clearly. */}
                  <div className={`scale-[1.25] ${side < 0 ? "origin-bottom-right" : "origin-bottom-left"}`}>
                    <StopCard s={s} last={i === stops.length - 1} />
                  </div>
                </div>
              ))}
              <div data-truck-body className="absolute bottom-1 -left-6">
                <span className="absolute inset-0 -m-3 rounded-full bg-[var(--aqua)]/30 blur-md" />
                <span className="relative grid size-12 place-items-center rounded-2xl lp-grad-bg text-white shadow-xl shadow-[rgb(13_148_136/0.45)]">
                  <Truck className="size-6 rtl:-scale-x-100" />
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile: the same journey as a vertical timeline. */}
      <ol className="relative space-y-3 lg:hidden">
        <span className="absolute inset-y-4 start-[15px] w-0.5 rounded-full bg-gradient-to-b from-[#00655c] via-[#0f9d8f] to-[#0ea5c6]" />
        {stops.map((s, i) => (
          <li key={s.t} data-reveal className="relative flex items-center gap-3">
            <span className="relative z-[1] ms-[9px] size-4 shrink-0 rounded-full border-2 border-[var(--route)] bg-[var(--route)]" />
            <StopCard s={s} last={i === stops.length - 1} />
          </li>
        ))}
      </ol>
    </div>
  );
}
