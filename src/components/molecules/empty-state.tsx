import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// The one empty box (docs/design-system/03-components/molecules/empty-state.md).
// Nothing to show here, and why: a dashed edge (it holds no content), an
// optional icon, a line or two of text, an optional way forward. Used for an
// empty list, a chart with no data, a missing record.

export const EMPTY_STATE_SIZES = ["sm", "md", "lg"] as const;
export const EMPTY_STATE_TONES = ["neutral", "success", "danger"] as const;
export type EmptyStateSize = (typeof EMPTY_STATE_SIZES)[number];
export type EmptyStateTone = (typeof EMPTY_STATE_TONES)[number];

// sm: inside a card or beside a chart. md: a list's whole area. lg: a whole page.
const SIZE: Record<EmptyStateSize, { box: string; icon: string; title: string; text: string; textAlone: string }> = {
  sm: { box: "rounded-lg py-10", icon: "icon-size-lg", title: "mt-2 text-body-strong", text: "mt-0.5 max-w-xs text-caption text-tertiary", textAlone: "text-body text-tertiary" },
  md: { box: "rounded-xl py-16", icon: "icon-size-xl", title: "mt-3 font-medium", text: "mt-1 max-w-sm text-body text-tertiary", textAlone: "mt-3 text-body text-tertiary" },
  lg: { box: "rounded-xl py-20", icon: "icon-size-xl", title: "mt-3 font-medium", text: "mt-1 max-w-sm text-body text-tertiary", textAlone: "mt-3 text-body text-tertiary" },
};
// neutral: nothing here yet. success: nothing here because all is well (no open incidents).
// danger: the page failed to load (page-error).
const TONE: Record<EmptyStateTone, string> = { neutral: "icon-tertiary", success: "icon-success", danger: "icon-danger" };

export type EmptyStateProps = Omit<React.ComponentProps<"div">, "title"> & {
  /** A lucide icon that says what is missing. */
  icon?: LucideIcon;
  /** neutral: nothing yet · success: nothing because all is well. */
  tone?: EmptyStateTone;
  /** One short line: what is empty. */
  title?: ReactNode;
  /** Why, or what to do next. Without a title it is the only line. */
  description?: ReactNode;
  /** A way forward: a button or a link. */
  action?: ReactNode;
  size?: EmptyStateSize;
  /** The title's element: h1 when the box is the whole page (no access). */
  titleAs?: "p" | "h1" | "h2";
  /** Extra lines after the description (an error's reference code). */
  children?: ReactNode;
};

export function EmptyState({ icon: Icon, tone = "neutral", title, description, action, size = "md", titleAs: Title = "p", className, children, ...props }: EmptyStateProps) {
  const s = SIZE[size];
  return (
    <div data-slot="empty-state" className={cn("grid place-items-center border border-dashed text-center", s.box, className)} {...props}>
      {Icon && <Icon className={cn(s.icon, TONE[tone])} />}
      {title && <Title className={Icon ? s.title : s.title.replace(/^mt-\S+ /, "")}>{title}</Title>}
      {description && <p className={title ? s.text : Icon ? s.textAlone : s.textAlone.replace(/^mt-\S+ /, "")}>{description}</p>}
      {children}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
