import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

// The one message box (docs/design-system/03-components/molecules/alert.md).
// A line or two that the user must notice, tinted with its tone: a sign-in
// error, "you can only view this page", a reset that worked. Not a toast (it
// stays on the page) and not an empty state (it sits beside content).
// - role: "alert" for an error that just appeared, "status" for a success
//   that just appeared; nothing for a note that is always there.
// - icon: a leading lucide icon; the box lays out icon and text in a row.

export const ALERT_TONES = ["neutral", "info", "success", "warning", "danger"] as const;
export const ALERT_SIZES = ["sm", "md", "lg"] as const;
export type AlertTone = (typeof ALERT_TONES)[number];
export type AlertSize = (typeof ALERT_SIZES)[number];

const TONE: Record<AlertTone, string> = {
  neutral: "bg-neutral-subtle text-tertiary",
  info: "bg-info-solid/10 text-info",
  success: "bg-success-solid/10 text-success",
  warning: "bg-warning-solid/10 text-warning",
  danger: "bg-danger-solid/10 text-danger",
};
// sm: beside a form control (caption text). md: office pages and forms.
// lg: the driver app, larger text on a phone.
const SIZE: Record<AlertSize, { box: string; icon: string }> = {
  sm: { box: "rounded-lg px-3 py-2 text-caption", icon: "[&>svg]:icon-size-sm" },
  md: { box: "rounded-lg px-3 py-2 text-body", icon: "[&>svg]:icon-size-md" },
  lg: { box: "rounded-2xl px-4 py-3", icon: "[&>svg]:icon-size-lg" },
};

export type AlertProps = Omit<ComponentProps<"div">, "children"> & {
  /** What it means: the color family. */
  tone?: AlertTone;
  /** sm beside a control · md office · lg driver app. */
  size?: AlertSize;
  /** A leading icon (lucide element). */
  icon?: ReactNode;
  /** The message, from the dictionary. */
  children: ReactNode;
};

export function Alert({ tone = "info", size = "md", icon, className, children, ...props }: AlertProps) {
  const s = SIZE[size];
  return (
    <div
      data-slot="alert"
      className={cn(s.box, TONE[tone], icon != null && cn("flex items-center gap-2 [&>svg]:shrink-0", s.icon), className)}
      {...props}
    >
      {icon}
      {children}
    </div>
  );
}
