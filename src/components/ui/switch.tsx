import { cn } from "@/lib/utils";

// One look for every on/off control: a small track + thumb, then the label
// and an optional count. The interactive element (button, Link or label)
// carries role="switch" + aria-checked; everything here styles off that, so
// the same pieces work whatever the element is.
export const switchClass =
  "group/switch inline-flex h-8 cursor-pointer select-none items-center gap-2 rounded-md px-1 text-xs font-medium text-tertiary outline-none transition-colors hover:text-default focus-visible:ring-3 focus-visible:ring-focus/30 aria-checked:text-default";

export function SwitchTrack({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative h-[18px] w-8 shrink-0 rounded-full bg-(--text-color-tertiary)/30 transition-colors duration-200 group-hover/switch:bg-(--text-color-tertiary)/50 group-aria-checked/switch:bg-brand-solid group-hover/switch:group-aria-checked/switch:bg-brand-solid/90",
        className,
      )}
    >
      <span className="absolute start-0.5 top-0.5 size-3.5 rounded-full bg-white shadow-[0_1px_2px_rgb(0_0_0/0.25)] transition-transform duration-200 ease-[cubic-bezier(.3,1.4,.6,1)] group-active/switch:scale-90 group-aria-checked/switch:translate-x-3.5 rtl:group-aria-checked/switch:-translate-x-3.5" />
    </span>
  );
}

export function SwitchLabel({ label, count }: { label: string; count?: string }) {
  return (
    <>
      <SwitchTrack />
      <span>{label}</span>
      {count != null && (
        <span className="-ms-1 rounded-full bg-neutral-subtle px-1.5 text-2xs leading-5 tabular-nums text-tertiary group-aria-checked/switch:bg-brand-solid/10 group-aria-checked/switch:text-brand">
          {count}
        </span>
      )}
    </>
  );
}
