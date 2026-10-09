import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

// A leading icon carries its own side bearing, so that side gets 2px less
// padding and the button reads even. A trailing icon opts in with
// data-icon="inline-end" (CSS can't see the text before it).
const variants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-[color,background-color,border-color,box-shadow,transform] outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/35 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-hover aria-expanded:bg-primary-hover data-popup-open:bg-primary-hover",
        outline:
          "border-foreground/12 bg-card text-foreground hover:border-foreground/20 hover:bg-accent active:bg-accent focus-visible:border-ring aria-expanded:bg-accent data-popup-open:bg-accent dark:border-foreground/15 dark:bg-transparent dark:hover:bg-accent/60",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
        ghost:
          "text-foreground hover:bg-accent active:bg-accent aria-expanded:bg-accent data-popup-open:bg-accent",
        destructive:
          "bg-danger-subtle text-danger-subtle-foreground hover:bg-[color-mix(in_oklch,var(--danger-subtle),var(--danger)_14%)] active:bg-[color-mix(in_oklch,var(--danger-subtle),var(--danger)_20%)] focus-visible:ring-danger",
        link: "text-brand-text underline-offset-4 hover:underline",
      },
      size: {
        default:
          "h-(--control-height) gap-(--control-gap) px-(--control-padding-x) has-[>svg:first-child:not([data-icon=inline-end])]:ps-2 has-[>svg[data-icon=inline-end]]:pe-2",
        xs: "h-6 gap-1 rounded-[min(var(--radius-md),10px)] px-2 text-xs in-data-[slot=button-group]:rounded-lg has-[>svg:first-child:not([data-icon=inline-end])]:ps-1.5 has-[>svg[data-icon=inline-end]]:pe-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "gap-1.5 px-2.5 py-[5px] text-xs leading-4 has-[>svg:first-child:not([data-icon=inline-end])]:ps-2 has-[>svg[data-icon=inline-end]]:pe-2 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-9 gap-1.5 px-2.5 has-[>svg:first-child:not([data-icon=inline-end])]:ps-2 has-[>svg[data-icon=inline-end]]:pe-2",
        icon: "size-8",
        "icon-xs":
          "size-6 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-3",
        "icon-sm":
          "size-7 rounded-md",
        "icon-lg": "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

// Merged, so a variant's border colour beats the base's border-transparent
// even when the classes land on a <Link>.
const buttonVariants = (...args: Parameters<typeof variants>) => cn(variants(...args))

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof variants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
