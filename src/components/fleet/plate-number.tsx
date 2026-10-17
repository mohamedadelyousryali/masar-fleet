import { cn } from "@/lib/utils";

// Saudi letters and their official Latin equivalents on the plate.
const LATIN: Record<string, string> = {
  ا: "A", ب: "B", ح: "J", د: "D", ر: "R", س: "S", ص: "X", ط: "T", ع: "E",
  ق: "G", ك: "K", ل: "L", م: "Z", ن: "N", هـ: "H", و: "U", ى: "V",
};

const toArabicDigits = (s: string) => s.replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d]);

// The plate as one line of text in the UI language, for places that can't
// draw the badge (breadcrumb, titles): "ن و و ٢١٢١" or "UUN 2121".
export function plateText(letters: string, number: string, locale: string) {
  const ar = letters.split(" ");
  return locale === "ar"
    ? `${ar.join(" ")} ${toArabicDigits(number)}`
    : `${ar.map((l) => LATIN[l] ?? "?").reverse().join("")} ${number}`;
}

// Drawn like the physical plate: Arabic row on top, Latin row below,
// numbers and letters in separate halves. Always laid out the same way
// regardless of UI direction, because the real plate doesn't mirror.
// Colors come from the plate tokens, which follow the light/dark theme: a
// light rim and hairline dividers, so a column of plates in a table reads as
// data, not as a row of white or black boxes.
// `row` draws one row only, in the UI language: half the height, for tables.
// TODO(verify): Latin letter order vs. a photo of a real plate.
export function PlateNumber({
  letters,
  number,
  row,
  className,
}: {
  letters: string;
  number: string;
  row?: string;
  className?: string;
}) {
  const ar = letters.split(" ");
  const latin = ar.map((l) => LATIN[l] ?? "?").reverse().join(" ");
  if (row) {
    const arabic = row === "ar";
    return (
      <span
        dir="ltr"
        aria-label={`${number} ${latin}`}
        className={cn(
          "inline-grid w-max shrink-0 grid-cols-2 overflow-hidden whitespace-nowrap rounded-xs border border-(--plate-border) bg-(--plate-bg) text-caption leading-none font-semibold text-(--plate-text) tabular-nums",
          className
        )}
      >
        <span className={cn("border-e border-(--plate-divider) px-2 py-1.5 text-center", !arabic && "font-mono")}>{arabic ? toArabicDigits(number) : number}</span>
        <span dir={arabic ? "rtl" : undefined} className={cn("px-2 py-1.5 text-center", !arabic && "font-mono")}>
          {arabic ? ar.join(" ") : latin}
        </span>
      </span>
    );
  }
  return (
    <span
      dir="ltr"
      aria-label={`${number} ${latin}`}
      className={cn(
        "inline-grid w-max shrink-0 grid-cols-2 overflow-hidden whitespace-nowrap rounded-xs border border-(--plate-border) bg-(--plate-bg) text-caption leading-none font-semibold text-(--plate-text) tabular-nums",
        className
      )}
    >
      <span className="border-e border-b border-(--plate-divider) px-1.5 py-1 text-center">
        {toArabicDigits(number)}
      </span>
      <span dir="rtl" className="border-b border-(--plate-divider) px-1.5 py-1 text-center">
        {ar.join(" ")}
      </span>
      <span className="border-e border-(--plate-divider) px-1.5 py-1 text-center font-mono">
        {number}
      </span>
      <span className="px-1.5 py-1 text-center font-mono">{latin}</span>
    </span>
  );
}
