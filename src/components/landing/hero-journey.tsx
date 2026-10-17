"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { CircleAlert, CircleCheck, Fuel, MessageSquare, Route, Wrench } from "lucide-react";
import type { LandingCopy } from "@/i18n/landing";

// The hero's story as a journey on the ground: a winding road laid on a
// tilted city plane (CSS 3D), a truck driving it into the distance, and at
// each stop the next thing Masar did, from the first fuel alert to
// "resolved". Cards and the truck are billboards: they stand up facing the
// viewer while their anchor points sit on the ground.

type Stop = LandingCopy["hero"]["journey"][number];

const ICON = { fuel: Fuel, incident: CircleAlert, workorder: Wrench, dispatch: Route, driver: MessageSquare, resolved: CircleCheck } as const;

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
      className={`flex items-center gap-2.5 rounded-xl border bg-[var(--color-bg-surface)] px-3 py-2.5 shadow-lg shadow-[color-mix(in_oklch,var(--ink)_10%,transparent)] ${
        last ? "border-[var(--route)]/40 shadow-[0_10px_40px_-10px_color-mix(in_oklch,var(--colors-brand-600)_50%,transparent)]" : "border-[var(--line-strong)]"
      }`}
    >
      <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${last ? "lp-grad-bg text-white" : "bg-[var(--route)]/10 text-[var(--route)]"}`}>
        <Icon className="icon-size-md" />
      </span>
      <span className="min-w-0">
        <span className="block font-mono text-caption text-[var(--color-bg-neutral-subtle)]" dir="ltr">{s.t}</span>
        <span className="block text-sm leading-tight font-semibold whitespace-nowrap">{s.label}</span>
      </span>
    </div>
  );
}

const WHEELS: [number, number][] = [
  [-24, -13], [-24, 9], [-13, -13], [-13, 9], [16, -13], [16, 9],
];

// One CSS 3D box on the ground plane: x/y is its corner, z its lift, l×w×h
// its size. c = [top, long sides, ends]. The truck's front is the +x end.
function Box({ x, y, z, l, w, h, c, stripe, cab }: {
  x: number; y: number; z: number; l: number; w: number; h: number;
  c: [string, string, string]; stripe?: boolean; cab?: boolean;
}) {
  const face = "absolute left-0 top-0 [backface-visibility:visible]";
  const side = stripe
    ? `linear-gradient(to top, transparent 22%, var(--colors-brand-600) 22%, var(--colors-brand-500) 38%, transparent 38%), ${c[1]}`
    : cab
      ? `linear-gradient(to right, transparent 55%, var(--colors-brand-100) 55%, var(--colors-brand-100) 85%, transparent 85%) top 3px left 0 / 100% 45% no-repeat, ${c[1]}`
      : c[1];
  return (
    <div
      className="absolute [transform-style:preserve-3d]"
      style={{ left: x, top: y, width: l, height: w, transform: `translateZ(${z}px)` }}
    >
      <div className={face} style={{ width: l, height: w, background: c[0], transform: `translateZ(${h}px)` }} />
      {[0, w].map((t) => (
        <div key={t} className={face} style={{ top: t, width: l, height: h, background: side, transform: "rotateX(90deg)", transformOrigin: "0 0" }} />
      ))}
      {[0, l].map((t) => (
        <div
          key={t}
          className={face}
          style={{
            left: t,
            width: h,
            height: w,
            background:
              cab && t === l
                ? `linear-gradient(to right, transparent 45%, var(--colors-brand-100) 45%, var(--colors-brand-100) 85%, transparent 85%) left 0 top 3px / 100% calc(100% - 6px) no-repeat, ${c[2]}`
                : c[2],
            transform: "rotateY(-90deg)",
            transformOrigin: "0 0",
          }}
        />
      ))}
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
      const car = q("[data-truck-car]")[0] as HTMLElement | undefined;
      if (!path || !done || !truck || !car) return;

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
          // Point the truck along the road, facing the way it drives.
          const len = (1 - proxy.p) * total;
          const a = path.getPointAtLength(Math.min(total, len + 2));
          const b = path.getPointAtLength(Math.max(0, len - 2));
          car.style.transform = `rotateZ(${Math.atan2(b.y - a.y, b.x - a.x)}rad)`;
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
        const tl = gsap.timeline({ repeat: -1, delay: 0.8 });
        tl.set(proxy, { p: 0, onComplete: draw });
        AT.forEach((f, i) => {
          const from = i === 0 ? 0 : AT[i - 1];
          tl.to(proxy, { p: f, duration: 0.4 + (f - from) * 7, ease: "power1.inOut", onUpdate: draw })
            .call(() => dots[i]?.classList.add("is-reached"))
            // One card at a time: the last step makes way for the new one;
            // the lit dots on the road keep the trail.
            .to(cards.filter((_, j) => j !== i), { opacity: 0, x: -side * 10, filter: "blur(4px)", duration: 0.35, ease: "power2.in" }, "<")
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
      <div className="relative hidden h-[600px] [perspective:1500px] laptop:block" aria-hidden>
        <div
          // Pushed away from the copy into the open space: more on wide
          // screens, less on laptops so the first card stays on screen.
          className={`absolute top-1/2 left-1/2 [transform-style:preserve-3d] ${rtl ? "[--shift:-25px] wide:[--shift:-70px]" : "[--shift:25px] wide:[--shift:70px]"}`}
          style={{ width: W, height: H, marginLeft: `calc(${-W / 2}px + var(--shift))`, marginTop: -H / 2 - 40, transform: ground }}
        >
          {/* The ground: a soft mint field with a street grid and blocks, fading at the edges. */}
          <div className="absolute -inset-24 rounded-[48px] bg-[radial-gradient(closest-side,color-mix(in_oklch,var(--colors-brand-400)_16%,transparent),color-mix(in_oklch,var(--colors-brand-500)_6%,transparent)_60%,transparent)]" />
          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 overflow-visible">
            <defs>
              <pattern id="hj-streets" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M0 0H40M0 0V40" stroke="var(--route)" strokeOpacity="0.1" strokeWidth="1" fill="none" />
              </pattern>
              <radialGradient id="hj-fade" cx="50%" cy="50%" r="55%">
                <stop offset="0.55" stopColor="var(--colors-white)" />
                <stop offset="1" stopColor="var(--colors-white)" stopOpacity="0" />
              </radialGradient>
              <mask id="hj-mask">
                <rect x="-80" y="-80" width={W + 160} height={H + 160} fill="url(#hj-fade)" />
              </mask>
              <linearGradient id="hj-grad" x1="0" x2="0" y1="1" y2="0">
                <stop offset="0" stopColor="var(--colors-brand-800)" />
                <stop offset="0.5" stopColor="var(--colors-brand-600)" />
                <stop offset="1" stopColor="var(--colors-brand-500)" />
              </linearGradient>
            </defs>
            <g mask="url(#hj-mask)">
              <rect x="-80" y="-80" width={W + 160} height={H + 160} fill="url(#hj-streets)" />
              {BLOCKS.map(([x, y, w, h]) => (
                <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} rx="10" fill="var(--colors-white)" stroke="var(--route)" strokeOpacity="0.12" />
              ))}
            </g>
            {/* The road: asphalt band, kerbs, centre dashes, then the driven part. */}
            <path d={ROAD} fill="none" stroke="var(--colors-white)" strokeWidth="52" strokeLinecap="round" />
            <path d={ROAD} fill="none" stroke="var(--route)" strokeOpacity="0.14" strokeWidth="52" strokeLinecap="round" />
            <path d={ROAD} fill="none" stroke="var(--colors-white)" strokeWidth="44" strokeLinecap="round" />
            <path d={ROAD} fill="none" stroke="var(--route)" strokeOpacity="0.35" strokeWidth="2" strokeDasharray="12 12" />
            <path data-road d={ROAD} fill="none" stroke="none" />
            <path data-road-done d={ROAD} fill="none" stroke="url(#hj-grad)" strokeWidth="8" strokeLinecap="round" strokeOpacity="0.9" />
          </svg>

          {stops.map((s) => (
            <div key={s.t} data-stop className="absolute size-0 [transform-style:preserve-3d]">
              {/* On the ground. */}
              <span
                data-stop-dot
                className="absolute -top-3 -left-3 size-6 rounded-full border-[3px] border-[var(--route)] bg-white transition-all duration-300 [&.is-reached]:bg-[var(--route)] [&.is-reached]:shadow-[0_0_0_10px_color-mix(in_oklch,var(--colors-brand-600)_18%,transparent)]"
              />
            </div>
          ))}

          <div data-truck className="absolute size-0 [transform-style:preserve-3d]">
            {/* A real 3D truck built from CSS boxes on the road, so it can turn
                through the curves. It points along +x; draw() rotates it. */}
            <div data-truck-car className="absolute top-0 left-0 size-0 [transform-style:preserve-3d]">
              <span className="absolute -top-4 -left-8 h-8 w-16 rounded-full bg-[color-mix(in_oklch,var(--ink)_28%,transparent)] blur-[6px]" />
              {WHEELS.map(([x, y]) => (
                <Box key={`${x}${y}`} x={x} y={y} z={0} l={9} w={4} h={9} c={["var(--colors-brand-950)", "var(--colors-brand-900)", "var(--colors-brand-950)"]} />
              ))}
              <Box x={-28} y={-11} z={4} l={56} w={22} h={4} c={["var(--colors-brand-900)", "var(--colors-brand-950)", "var(--colors-brand-900)"]} />
              <Box x={-28} y={-12} z={8} l={38} w={24} h={26} c={["var(--colors-white)", "var(--colors-brand-100)", "var(--colors-brand-200)"]} stripe />
              <Box x={12} y={-12} z={8} l={16} w={24} h={19} c={["var(--colors-brand-400)", "var(--colors-brand-600)", "var(--colors-brand-800)"]} cab />
            </div>
            <div className="absolute top-0 left-0" style={{ transform: billboard, transformOrigin: "0 0" }}>
              {/* The current step, standing beside the truck and travelling with it. */}
              {stops.map((s, i) => (
                <div key={s.t} data-stop-card className={`absolute bottom-3 ${side < 0 ? "right-14" : "left-14"}`}>
                  {/* Undo most of the scene's 0.8 scale so the card reads clearly. */}
                  <div className={`scale-[1.25] ${side < 0 ? "origin-bottom-right" : "origin-bottom-left"}`}>
                    <StopCard s={s} last={i === stops.length - 1} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile: the same journey as a vertical timeline. */}
      <ol className="relative space-y-3 laptop:hidden">
        <span className="absolute inset-y-4 start-[15px] w-0.5 rounded-full bg-gradient-to-b from-(--colors-brand-800) via-(--colors-brand-600) to-(--colors-brand-500)" />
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
