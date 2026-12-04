import { cn } from "@/lib/utils";

// The one avatar (docs/design-system/03-components/atoms/avatar.md).
// A person as a circle: their photo, or the first letters of their name on
// the brand color. Decorative next to the name it belongs to (aria-hidden);
// the name itself is always written beside it.

export const AVATAR_SIZES = ["sm", "md", "lg"] as const;
export const AVATAR_VARIANTS = ["subtle", "solid"] as const;
export type AvatarSize = (typeof AVATAR_SIZES)[number];
export type AvatarVariant = (typeof AVATAR_VARIANTS)[number];

const SIZE: Record<AvatarSize, string> = {
  sm: "size-6 text-label",
  md: "size-8 text-body-strong",
  lg: "size-9 text-body-strong",
};
// subtle: a list of people (message threads). solid: the signed-in user.
const VARIANT: Record<AvatarVariant, string> = {
  subtle: "bg-brand-subtle text-brand",
  solid: "bg-brand-solid text-on-brand",
};

/** The first letter of the first `count` words: "Ahmed Ali" → "AA", «أحمد علي» → «أع». */
export function initials(name: string, count = 2) {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, count)
    .map((w) => w[0])
    .join("");
}

export type AvatarProps = {
  /** The person's name, in the page's language. Its first letters show when there is no photo. */
  name: string;
  /** A photo URL. */
  src?: string;
  /** How many letters: 2 for a list of people, 1 where space is tight. */
  letters?: 1 | 2;
  /** sm 24 · md 32 · lg 36. */
  size?: AvatarSize;
  /** subtle for lists of people; solid for the signed-in user. */
  variant?: AvatarVariant;
  className?: string;
};

function Avatar({ name, src, letters = 2, size = "md", variant = "subtle", className }: AvatarProps) {
  return (
    <span
      data-slot="avatar"
      aria-hidden
      className={cn("grid shrink-0 place-items-center overflow-hidden rounded-full select-none", SIZE[size], VARIANT[variant], className)}
    >
      {/* A plain img: avatars are tiny and decorative, next/image adds nothing here. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img src={src} alt="" className="size-full object-cover" /> : initials(name, letters)}
    </span>
  );
}

export { Avatar };
