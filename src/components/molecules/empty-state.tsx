import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// The one empty box (docs/design-system/03-components/molecules/empty-state.md).
// Nothing to show here, and why: a dashed edge (it holds no content), an
// optional icon, a line or two of text, an optional way forward. Used for an
// empty list, a chart with no data, a missing record.

export const EMPTY_STATE_SIZES = ["sm", "md", "lg"] as const;
export const EMPTY_STATE_TONES = ["neutral", "success"] as const;
export type EmptyStateSize = (typeof EMPTY_STATE_SIZES)[number];
export type EmptyStateTone = (typeof EMPTY_STATE_TONES)[number];

// sm: inside a card or beside a chart. md: a list's whole area. lg: a whole page.
const SIZE: Record<EmptyStateSize, { box: string; icon: string; title: string; text: string; textAlone: string }> = {
  sm: { box: "rounded-lg py-10", icon: "icon-size-lg", title: "mt-2 text-body-strong", text: "mt-0.5 max-w-xs text-caption text-tertiary", textAlone: "text-body text-tertiary" },
  md: { box: "rounded-xl py-16", icon: "icon-size-xl", title: "mt-3 font-medium", text: "mt-1 max-w-sm text-body text-tertiary", textAlone: "mt-3 text-body text-tertiary" },
  lg: { box: "rounded-xl py-20", icon: "icon-size-xl", title: "mt-3 font-medium", text: "mt-1 max-w-sm text-body text-tertiary", textAlone: "mt-3 text-body text-tertiary" },
};
// neutral: nothing here yet. success: nothing here because all is well (no open incidents).
const TONE: Record<EmptyStateTone, string> = { neutral: "icon-tertiary", success: "icon-success" };

export type EmptyStateProps = {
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
  className?: string;
  style?: React.CSSProperties;
};

export function EmptyState({ icon: Icon, tone = "neutral", title, description, action, size = "md", className, style }: EmptyStateProps) {
  const s = SIZE[size];
  return (
    <div data-slot="empty-state" className={cn("grid place-items-center border border-dashed text-center", s.box, className)} style={style}>
      {Icon && <Icon className={cn(s.icon, TONE[tone])} />}
      {title && <p className={Icon ? s.title : s.title.replace(/^mt-\S+ /, "")}>{title}</p>}
      {description && <p className={title ? s.text : Icon ? s.textAlone : s.textAlone.replace(/^mt-\S+ /, "")}>{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
