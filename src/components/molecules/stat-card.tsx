import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/molecules/card";
import { Figure } from "@/components/atoms/figure";
import { InfoTip } from "@/components/molecules/info-tip";
import { cn } from "@/lib/utils";

export type StatTone = "ok" | "warn" | "danger" | "info" | "muted";

const ICON_TONE: Record<StatTone, string> = {
  ok: "bg-success-solid/10 text-success",
  warn: "bg-warning-solid/20 text-warning",
  danger: "bg-danger-solid/10 text-danger",
  info: "bg-brand-solid/10 text-brand",
  muted: "bg-neutral-subtle text-tertiary",
};
const VALUE_TONE: Record<StatTone, string> = {
  ok: "text-success",
  warn: "text-warning",
  danger: "text-danger",
  info: "",
  muted: "text-tertiary",
};

// The one stat card used across the app: icon, label, the number and an
// optional line under it. Start-aligned, one line each and a fixed height,
// so a row of cards always lines up whatever is in them.
export function StatCard({
  icon: Icon,
  label,
  value,
  tone = "info",
  sub,
  subTone,
  info,
  aside,
  href,
  active,
  testId,
  valueTestId,
  className,
}: {
  icon?: LucideIcon;
  label: string;
  value: React.ReactNode;
  // Colours the icon and the number. "info" keeps the number in plain ink.
  tone?: StatTone;
  sub?: React.ReactNode;
  subTone?: StatTone;
  // How the number is worked out, behind an "i" beside the label.
  info?: { text: string; label: string };
  // Something small at the end of the card, e.g. a sparkline.
  aside?: React.ReactNode;
  href?: string;
  // The card is a filter and it is on (click again to clear).
  active?: boolean;
  testId?: string;
  valueTestId?: string;
  className?: string;
}) {
  const body = (
    <CardContent className="flex h-full items-center gap-3">
      {Icon && (
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-lg", ICON_TONE[tone])} aria-hidden>
          <Icon className="icon-size-lg" />
        </span>
      )}
      <div className="min-w-0 flex-1 text-start">
        <p className="flex items-center gap-1.5 text-caption whitespace-nowrap text-tertiary">
          <span className="truncate" title={label}>
            {label}
          </span>
          {info && <InfoTip text={info.text} label={info.label} />}
        </p>
        <p className={cn("truncate text-heading leading-tight font-medium tabular-nums", VALUE_TONE[tone])} data-testid={valueTestId}>
          {typeof value === "string" ? <Figure value={value} /> : value}
        </p>
        {sub && (
          <p className={cn("truncate text-caption", subTone ? VALUE_TONE[subTone] || "text-tertiary" : "text-tertiary")}>{sub}</p>
        )}
      </div>
      {aside}
    </CardContent>
  );
  return (
    <Card
      size="sm"
      className={cn(
        "h-24 justify-center break-inside-avoid",
        href && "transition-colors hover:bg-neutral-subtle/50",
        active && "ring-medium ring-brand",
        className,
      )}
      data-testid={testId}
    >
      {href ? (
        <Link prefetch={false} href={href} className="h-full" aria-current={active ? "true" : undefined}>
          {body}
        </Link>
      ) : (
        body
      )}
    </Card>
  );
}
