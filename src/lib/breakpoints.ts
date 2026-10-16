// The breakpoints from semantic/responsive.css (--breakpoint-*), in px, for code
// that needs them in JS (matchMedia). A test keeps the two in step.
export const BREAKPOINT = {
  tablet: 768,
  laptop: 1024,
  desktop: 1280,
  wide: 1536,
} as const;

export type Breakpoint = keyof typeof BREAKPOINT;

/** Media query for screens from this breakpoint up: from("laptop") = 1024px and wider. */
export const from = (bp: Breakpoint) => `(min-width: ${BREAKPOINT[bp]}px)`;

/** Media query for screens below this breakpoint: below("laptop") = up to 1023px. */
export const below = (bp: Breakpoint) => `(max-width: ${BREAKPOINT[bp] - 1}px)`;
