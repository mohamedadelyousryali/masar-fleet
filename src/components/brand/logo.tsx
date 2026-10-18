import { Route } from "lucide-react";
import { cn } from "@/lib/utils";

// The one Masar mark, used everywhere: office app, demo picker, landing.
// A route glyph in a rounded square filled with the brand gradient
// (Petrol brand-800 → brand-600 → brand-500; same in both themes).
const BRAND_GRADIENT = "linear-gradient(135deg, var(--colors-brand-800) 0%, var(--colors-brand-600) 50%, var(--colors-brand-500) 100%)";
export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("grid size-8 shrink-0 place-items-center rounded-[28%] text-brand-50", className)}
      style={{ background: BRAND_GRADIENT }}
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
