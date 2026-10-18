import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { cn } from "./utils";

// cn() must know Masar's own utilities, or tailwind-merge drops the wrong class.
describe("cn", () => {
  it("keeps a named border width next to a border color", () => {
    expect(cn("border-thin border-default")).toBe("border-thin border-default");
    expect(cn("border-b-medium border-strong")).toBe("border-b-medium border-strong");
    expect(cn("ring-medium ring-focus")).toBe("ring-medium ring-focus");
    expect(cn("outline-medium outline-focus")).toBe("outline-medium outline-focus");
  });

  it("lets the later width win", () => {
    expect(cn("border-medium", "border-thick")).toBe("border-thick");
    expect(cn("ring-thin", "ring-medium")).toBe("ring-medium");
  });

  it("treats icon-size like size, and icon-* like text-*", () => {
    expect(cn("icon-size-md", "size-5")).toBe("size-5");
    expect(cn("size-4", "icon-size-lg")).toBe("icon-size-lg");
    expect(cn("icon-size-md icon-brand", "icon-size-sm")).toBe("icon-brand icon-size-sm");
    expect(cn("icon-brand", "text-default")).toBe("text-default");
  });

  it("treats a text style as a size, not a color", () => {
    expect(cn("text-body", "text-caption")).toBe("text-caption");
    expect(cn("text-body-strong text-secondary", "text-label")).toBe("text-secondary text-label");
    expect(cn("text-heading", "text-default")).toBe("text-heading text-default");
  });

  it("keeps one focus ring", () => {
    expect(cn("focus-visible:focus-ring", "focus-visible:focus-ring-inset")).toBe("focus-visible:focus-ring-inset");
  });
});

// The cn package doesn't know Masar's utilities; only @/lib/utils does.
it("every file imports cn from @/lib/utils", () => {
  const files: string[] = [];
  (function walk(dir: string) {
    for (const e of readdirSync(dir)) {
      const p = join(dir, e);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.tsx?$/.test(e)) files.push(p);
    }
  })(join(process.cwd(), "src"));
  const direct = files.filter((f) => /from ["']cn["']/.test(readFileSync(f, "utf8")));
  expect(direct).toEqual([]);
});
