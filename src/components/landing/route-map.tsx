// The hero's background: a dark, living city map (loosely Riyadh: two ring
// roads, a north–south spine, an east–west highway). Active routes glow and
// flow, vehicles travel along them, and alerts ping where things happen.
// Pure SVG + SMIL/CSS animation, so it costs no JavaScript.

const ROADS = {
  outerRing: "M1000 110 C1330 110 1560 270 1560 500 C1560 730 1330 890 1000 890 C670 890 440 730 440 500 C440 270 670 110 1000 110 Z",
  innerRing: "M1000 290 C1170 290 1290 380 1290 500 C1290 620 1170 710 1000 710 C830 710 710 620 710 500 C710 380 830 290 1000 290 Z",
  spine: "M860 -40 C900 200 960 380 1000 500 C1040 620 1100 820 1150 1040",
  highway: "M-40 620 C300 600 620 540 1000 500 C1320 466 1520 420 1640 390",
  north: "M1000 500 C1060 380 1180 220 1260 -40",
  west: "M1000 500 C860 470 640 330 420 170",
  south: "M1000 500 C930 640 780 820 700 1040",
};

// Routes the vehicles actually drive (subsets of the roads above).
const ROUTES = [
  { id: "r1", d: "M-40 620 C300 600 620 540 1000 500 C1320 466 1520 420 1640 390", dur: 14 },
  { id: "r2", d: "M860 -40 C900 200 960 380 1000 500 C1040 620 1100 820 1150 1040", dur: 11 },
  { id: "r3", d: "M1000 290 C1170 290 1290 380 1290 500 C1290 620 1170 710 1000 710 C830 710 710 620 710 500 C710 380 830 290 1000 290 Z", dur: 18 },
  { id: "r4", d: "M420 170 C640 330 860 470 1000 500 C1060 380 1180 220 1260 -40", dur: 12 },
];

const PINGS = [
  { x: 1290, y: 500, delay: 0 },
  { x: 760, y: 560, delay: 1.6 },
  { x: 1090, y: 790, delay: 3.1 },
  { x: 930, y: 300, delay: 4.4 },
];

export function RouteMap({ className, ...rest }: { className?: string } & React.SVGProps<SVGSVGElement>) {
  return (
    <svg {...rest} className={className} viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <pattern id="rm-streets" width="46" height="46" patternUnits="userSpaceOnUse" patternTransform="rotate(-18)">
          <path d="M0 0H46M0 0V46" stroke="var(--ink)" strokeOpacity="0.05" strokeWidth="1" fill="none" />
        </pattern>
        <radialGradient id="rm-fade" cx="62.5%" cy="50%" r="36%">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.7" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <mask id="rm-mask">
          <rect width="1600" height="1000" fill="url(#rm-fade)" />
        </mask>
        <radialGradient id="rm-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="var(--route)" stopOpacity="0.28" />
          <stop offset="1" stopColor="var(--route)" stopOpacity="0" />
        </radialGradient>
        <filter id="rm-blur" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>

      <g mask="url(#rm-mask)">
        {/* City fabric: a faint street grid, then the main roads. */}
        <rect width="1600" height="1000" fill="url(#rm-streets)" />
        {Object.entries(ROADS).map(([k, d]) => (
          <g key={k}>
            <path d={d} fill="none" stroke="var(--ink)" strokeOpacity="0.07" strokeWidth={k.includes("Ring") ? 14 : 10} strokeLinecap="round" />
            <path d={d} fill="none" stroke="var(--ink)" strokeOpacity="0.14" strokeWidth="1.2" strokeDasharray="10 12" />
          </g>
        ))}

        {/* Active routes: a soft glow, a flowing teal line, and a vehicle. */}
        {ROUTES.map((r, i) => (
          <g key={r.id}>
            <path d={r.d} fill="none" stroke="var(--route)" strokeOpacity="0.35" strokeWidth="6" filter="url(#rm-blur)" />
            <path
              d={r.d}
              fill="none"
              stroke="var(--route)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="2 14"
              className="rm-flow"
              style={{ animationDuration: `${6 + i * 1.5}s` }}
            />
            <g>
              <circle r="14" fill="url(#rm-glow)" />
              <circle r="4.5" fill="var(--route)" />
              <circle r="2" fill="#fff" />
              <animateMotion dur={`${r.dur}s`} repeatCount="indefinite" rotate="auto" path={r.d} begin={`${-i * 2.3}s`} />
            </g>
          </g>
        ))}

        {/* Alerts pinging on the map. */}
        {PINGS.map((p) => (
          <g key={`${p.x}-${p.y}`} transform={`translate(${p.x} ${p.y})`}>
            <circle r="4" fill="var(--route)" />
            <circle r="4" fill="none" stroke="var(--route)" strokeWidth="1.5">
              <animate attributeName="r" values="4;34" dur="2.8s" begin={`${p.delay}s`} repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.8;0" dur="2.8s" begin={`${p.delay}s`} repeatCount="indefinite" />
            </circle>
          </g>
        ))}
      </g>
    </svg>
  );
}
