import { cn } from "@/lib/utils";

// Digits (Latin or Arabic-Indic) with their separators and sign.
const NUMBER = /([+\-−]?[\d٠-٩](?:[\d٠-٩.,٫٬]*[\d٠-٩])?)/;

// A headline value where only the number is big: "12,069 SAR", "0.34 SAR/km",
// "١٢٬٠٦٩ ر.س". The unit, symbol or suffix around it drops to a smaller,
// lighter size. Text without digits ("—", "None") stays as it is.
export function Figure({ value, className }: { value: string; className?: string }) {
  if (!/[\d٠-٩]/.test(value)) return <>{value}</>;
  return (
    <>
      {value.split(NUMBER).map((part, i) =>
        part === "" ? null : i % 2 === 1 ? (
          part
        ) : (
          <span key={i} className={cn("text-[0.6em] font-medium opacity-80", className)}>
            {part}
          </span>
        ),
      )}
    </>
  );
}
