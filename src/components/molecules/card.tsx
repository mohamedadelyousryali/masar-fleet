import * as React from "react"
import { cn } from "@/lib/utils"

// The one surface box (docs/design-system/03-components/molecules/card.md).
// A card is a slot container: it draws the edge (border + shadow-surface +
// the surface radius) and the padding, and the content comes in through its
// parts. One look, so no `variant`.
// - Padding lives on the parts: the card pads top and bottom, each part pads
//   its sides. A table or list that runs edge to edge is a CardContent with
//   className="p-0".
// - Interactive: render={<Link />}, <button>, or any role="button" element.
//   Hover, pressed and focus come from the element, so a plain card never
//   looks clickable.
// - Selected: selected (or data-selected from a parent like PanelTrigger).

export const CARD_SIZES = ["sm", "md", "lg"] as const
export type CardSize = (typeof CARD_SIZES)[number]

// --card-padding is local to the card (not a token): the spacing step for
// the size. The corner radius is the Responsive surface token: 14 on
// desktop and tablet, 18 on mobile and in the driver app.
const SIZE: Record<CardSize, string> = {
  sm: "[--card-padding:var(--spacing-3)]",
  md: "[--card-padding:var(--spacing-4)]",
  lg: "[--card-padding:var(--spacing-6)]",
}

/** What a card hands to its `render` function: its data-* attributes, its className and the rest of its props. */
export type CardElementProps = React.HTMLAttributes<HTMLElement> & { className: string }

export type CardProps = React.ComponentProps<"div"> & {
  /** Padding density: sm 12 · md 16 · lg 24. */
  size?: CardSize
  /** The card is the chosen one in a list (an open work order). Same as data-selected. */
  selected?: boolean
  /**
   * Draw the card as another element: a link, a button, a form, a section.
   * An element gets the card's props merged in (its own className is added);
   * a function gets them and returns the element, for a component with
   * required props of its own (PanelTrigger).
   */
  render?: React.ReactElement<{ className?: string }> | ((props: CardElementProps) => React.ReactElement)
}

// No hooks (so not Base UI's useRender): pages use the card in server components.
function Card({ className, size = "md", selected, render, ...props }: CardProps) {
  const own = {
    "data-slot": "card",
    "data-size": size,
    "data-selected": selected || undefined,
    ...props,
    className: cn(
      "group/card flex flex-col gap-(--card-padding) overflow-hidden rounded-(--surface-border-radius) border border-default bg-surface py-(--card-padding) text-start text-body text-default shadow-surface has-data-[slot=card-footer]:pb-0 has-[>img:first-child]:pt-0",
      SIZE[size],
      // Interactive: only when the element itself is a link or a button.
      "[&:is(a,button,[role=button])]:cursor-pointer [&:is(a,button,[role=button])]:transition-[border-color,background-color,box-shadow] [&:is(a,button,[role=button])]:outline-none [&:is(a,button,[role=button])]:hover:border-strong [&:is(a,button,[role=button])]:hover:shadow-surface-hover [&:is(a,button,[role=button])]:active:bg-surface-hover [&:is(a,button,[role=button])]:focus-visible:focus-ring",
      // Disabled: aria-disabled keeps it focusable; no hover, no lift.
      "aria-disabled:pointer-events-none aria-disabled:text-disabled aria-disabled:shadow-none",
      // Selected: brand edge (2px with the ring, so nothing moves) and a brand tint.
      "data-selected:border-brand data-selected:bg-brand-solid/5 data-selected:shadow-none data-selected:ring-thin data-selected:ring-brand",
      className
    ),
  } as CardElementProps
  if (typeof render === "function") return render(own)
  if (render) return React.cloneElement(render, { ...own, ...render.props, className: cn(own.className, render.props.className) })
  return <div {...own} />
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        "group/card-header @container/card-header grid auto-rows-min items-start gap-1 px-(--card-padding) has-data-[slot=card-action]:grid-cols-[1fr_auto] has-data-[slot=card-description]:grid-rows-[auto_auto] [.border-b]:pb-(--card-padding)",
        className
      )}
      {...props}
    />
  )
}

function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-title"
      className={cn(
        "text-body-large leading-tight font-medium group-data-[size=sm]/card:text-body",
        className
      )}
      {...props}
    />
  )
}

function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-description"
      className={cn("text-body text-tertiary", className)}
      {...props}
    />
  )
}

function CardAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-action"
      className={cn(
        "col-start-2 row-span-2 row-start-1 self-start justify-self-end",
        className
      )}
      {...props}
    />
  )
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-content"
      className={cn("px-(--card-padding)", className)}
      {...props}
    />
  )
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-footer"
      className={cn(
        "flex items-center border-t border-default bg-neutral-subtle/50 p-(--card-padding)",
        className
      )}
      {...props}
    />
  )
}

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardAction,
  CardDescription,
  CardContent,
}
