// Masar's visual language, taken from the name: مسار = path.
// The pattern is a lattice of 45° route segments meeting at diamond
// waypoints. Read one way it's a road network; the other, Sadu weaving.

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden>
      <rect width="32" height="32" rx="9" fill="var(--route)" />
      <path d="M9 23V16l7-7h7" stroke="var(--ink)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="9" cy="23" r="2.4" fill="var(--ink)" />
      <path d="M23 6.2 25.8 9 23 11.8 20.2 9Z" fill="var(--ink)" />
    </svg>
  );
}

export function Wordmark({ name }: { name: string }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark className="size-8" />
      <span className="font-display text-xl font-semibold tracking-tight">{name}</span>
    </span>
  );
}

// Background texture. `id` must be unique per page.
export function MasarPattern({ id, className, opacity = 0.08 }: { id: string; className?: string; opacity?: number }) {
  return (
    <svg className={className} aria-hidden width="100%" height="100%">
      <defs>
        <pattern id={id} width="56" height="56" patternUnits="userSpaceOnUse">
          <path d="M0 28 28 0l28 28-28 28Z" fill="none" stroke="currentColor" strokeWidth="1" />
          <path d="M28 22.5 33.5 28 28 33.5 22.5 28Z" fill="currentColor" />
          <circle cx="0" cy="0" r="1.6" fill="currentColor" />
          <circle cx="56" cy="0" r="1.6" fill="currentColor" />
          <circle cx="0" cy="56" r="1.6" fill="currentColor" />
          <circle cx="56" cy="56" r="1.6" fill="currentColor" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} opacity={opacity} />
    </svg>
  );
}

// A Sadu-style band: zigzag route with waypoints, drawn in on scroll.
export function SaduBand({ className }: { className?: string }) {
  const W = 1200;
  const zig = Array.from({ length: W / 40 + 1 }, (_, i) => `${i * 40},${i % 2 ? 4 : 28}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} 32`} preserveAspectRatio="none" className={className} aria-hidden>
      <polyline data-draw points={zig} fill="none" stroke="var(--route)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      {Array.from({ length: W / 80 }, (_, i) => (
        <path key={i} data-diamond d={`M${i * 80 + 40} 10 ${i * 80 + 46} 16 ${i * 80 + 40} 22 ${i * 80 + 34} 16Z`} fill="var(--route)" />
      ))}
    </svg>
  );
}
