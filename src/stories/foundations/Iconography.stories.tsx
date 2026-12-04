import { useMemo, useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Check, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/atoms/input";
import { segmentClass, segmentedClass } from "@/components/atoms/segmented";
import { Callout, Mono, Page, Section } from "@/stories/kit/docs";
import { useStoryEnv, useT } from "@/stories/kit/env";
import { usedIcons } from "./generated/icons";
import { ICON_CATEGORIES } from "./icon-categories";
import { tokens } from "./tokens";

// The icon-size steps (dimension.css): xs 12 · sm 14 · md 16 · lg 20 · xl 24.
// lucide's own name for each icon (chart-column), as on lucide.dev. Code imports the PascalCase name (ChartColumn).
const LUCIDE: Record<string, string> = Object.fromEntries(tokens.icons.map((i) => [i.name, i.lucide ?? i.name]));

const SIZES = tokens.dimension.iconSize.steps.map((s) => ({ name: s.token.replace("--icon-size-", ""), px: s.px ?? 16 }));
// Icons that point somewhere read the other way in RTL.
const DIRECTIONAL = /(Left|Right|Back|Forward|Undo|Redo|Reply|Send|LogIn|LogOut|Navigation|ListIndent|Wrap)/;

function IconGrid() {
  const t = useT();
  const { dir } = useStoryEnv();
  const [q, setQ] = useState("");
  const [size, setSize] = useState(24);
  const [copied, setCopied] = useState<string | null>(null);
  // One section per category; icons not in icon-categories.ts go last.
  const groups = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const used = tokens.icons.map((i) => i.name).filter((n) => usedIcons[n]);
    const placed = new Set(ICON_CATEGORIES.flatMap((c) => c.icons));
    const all = [...ICON_CATEGORIES, { id: "other", title: { ar: "من غير تصنيف", en: "Uncategorized" }, icons: used.filter((n) => !placed.has(n)) }];
    return all.map((c) => ({ ...c, icons: c.icons.filter((n) => usedIcons[n] && (!needle || n.toLowerCase().includes(needle) || LUCIDE[n].includes(needle) || c.title.en.toLowerCase().includes(needle))) })).filter((c) => c.icons.length);
  }, [q]);
  const directional = tokens.icons.filter((i) => DIRECTIONAL.test(i.name)).length;

  return (
    <Page
      kicker={{ ar: "الأسس · Iconography", en: "Foundations · Iconography" }}
      title={{ ar: "Iconography", en: "Iconography" }}
      description={{
        ar: `أيقونات lucide اللي التطبيق بيستخدمها فعلًا (${tokens.icons.length})، متقسمة حسب معناها في مسار، وبنفس أساميها على lucide.dev. دوس على أيقونة عشان تنسخ سطر الـ import.`,
        en: `The lucide icons the app uses (${tokens.icons.length}), grouped by what they mean in Masar, with the same names as on lucide.dev. Click one to copy its import.`,
      }}
      sources={["lucide-react", "scripts/tokens-to-json.mjs"]}
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-56">
            <Search className="pointer-events-none absolute start-2.5 top-1/2 icon-size-md -translate-y-1/2 icon-tertiary" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t({ ar: "ابحث", en: "Search" })} className="ps-8" aria-label={t({ ar: "ابحث عن أيقونة", en: "Search icons" })} />
          </div>
          <div className={segmentedClass} role="group" aria-label={t({ ar: "المقاس", en: "Size" })}>
            {SIZES.map((s) => (
              <button key={s.name} type="button" className={segmentClass(size === s.px)} aria-pressed={size === s.px} onClick={() => setSize(s.px)}>
                <Mono>{s.name}</Mono>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="mb-8">
        <Callout title={t({ ar: "الاتجاه", en: "Direction" })}>
          {t({
            ar: `${directional} أيقونة ليها اتجاه، وعليها نقطة. بتتقلب في RTL بـ \`rtl:-scale-x-100\`، وانت شايفها هنا مقلوبة لما الاتجاه RTL.`,
            en: `${directional} directional icons carry a dot. They mirror in RTL with rtl:-scale-x-100, and show mirrored here when the direction is RTL.`,
          })}
        </Callout>
      </div>
      {groups.length === 0 ? (
        <p className="rounded-xl border border-dashed border-default p-10 text-center text-body text-tertiary">{t({ ar: "مفيش نتايج", en: "No matches" })}</p>
      ) : (
        groups.map((c, gi) => (
          <Section key={c.id} n={String(gi + 1).padStart(2, "0")} title={c.title} count={c.icons.length}>
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2">
              {c.icons.map((name) => {
                const Icon = usedIcons[name];
                const dirl = DIRECTIONAL.test(name);
                return (
                  <li key={name}>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(`import { ${name} } from "lucide-react";`).catch(() => {});
                        setCopied(name);
                        setTimeout(() => setCopied((x) => (x === name ? null : x)), 1200);
                      }}
                      className="group relative flex h-full w-full flex-col items-center gap-2 rounded-xl border border-default bg-surface px-2 pt-5 pb-3 text-center outline-none hover:border-strong hover:bg-surface-hover focus-visible:focus-ring"
                    >
                      {dirl && <span aria-label="directional" className="absolute top-2 start-2 size-1.5 rounded-full bg-brand-solid" />}
                      <span className="flex h-12 items-center justify-center">
                        <Icon style={{ width: size, height: size }} className={cn("icon-default", dirl && dir === "rtl" && "-scale-x-100")} strokeWidth={size <= 14 ? 2.25 : 2} />
                      </span>
                      <Mono className="w-full truncate text-label">{copied === name ? <Check className="mx-auto icon-size-sm icon-success" /> : LUCIDE[name]}</Mono>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Section>
        ))
      )}
    </Page>
  );
}

const meta = {
  title: "Foundations/Iconography",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

export const Iconography: StoryObj = { name: "Iconography", render: () => <IconGrid /> };
