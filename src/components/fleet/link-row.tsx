"use client";

import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

// A table row that opens a page, like the Users rows: the whole row is the
// target (pointer cursor, hover tint, Enter from the keyboard). Links and
// buttons inside it keep their own click.
export function LinkRow({ href, label, className, children }: { href: string; label: string; className?: string; children: React.ReactNode }) {
  const router = useRouter();
  return (
    <tr
      tabIndex={0}
      aria-label={label}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("a,button")) return;
        router.push(href);
      }}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && e.key === "Enter") router.push(href);
      }}
      className={cn(
        "group cursor-pointer outline-none hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
        className,
      )}
    >
      {children}
    </tr>
  );
}
