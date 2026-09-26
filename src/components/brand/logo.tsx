import { Route } from "lucide-react";
import { cn } from "@/lib/utils";

// The one Masar mark, used everywhere: office app, demo picker, landing.
// A route glyph in a rounded square, in the brand primary (teal).
export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("grid size-8 shrink-0 place-items-center rounded-[28%] bg-primary text-primary-foreground", className)}
    >
      <Route className="size-[55%]" />
    </span>
  );
}

export function Logo({ name, className, markClassName }: { name: string; className?: string; markClassName?: string }) {
  return (
    <span className={cn("flex items-center gap-2 font-semibold", className)}>
      <LogoMark className={markClassName} />
      <span className="truncate">{name}</span>
    </span>
  );
}
