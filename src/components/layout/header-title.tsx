"use client";

import { usePathname } from "next/navigation";

// The page title in the top bar instead of a heading above the content.
// Pilot: only the sections listed in `titles` (keyed by the first path
// segment after the locale) move up; the rest keep their own heading.
export function HeaderTitle({ titles }: { titles: Record<string, string> }) {
  const section = usePathname().split("/")[2] ?? "";
  const title = titles[section];
  if (!title) return null;
  return <h1 className="truncate text-sm font-semibold">{title}</h1>;
}
