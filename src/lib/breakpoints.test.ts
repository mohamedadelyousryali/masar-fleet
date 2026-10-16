import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { BREAKPOINT } from "./breakpoints";

it("matches the --breakpoint-* tokens in responsive.css", () => {
  const css = readFileSync(join(process.cwd(), "src/styles/tokens/semantic/responsive.css"), "utf8");
  const tokens = Object.fromEntries([...css.matchAll(/--breakpoint-(\w+):\s*([\d.]+)rem/g)].map((m) => [m[1], Number(m[2]) * 16]));
  expect(tokens).toEqual(BREAKPOINT);
  // The @media lines that switch the modes use the same values.
  expect(css).toContain(`@media (width < ${BREAKPOINT.laptop / 16}rem)`);
  expect(css).toContain(`@media (width < ${BREAKPOINT.tablet / 16}rem)`);
});
