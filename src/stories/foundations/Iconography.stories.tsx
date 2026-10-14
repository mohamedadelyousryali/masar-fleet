import { useMemo, useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Check, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { segmentClass, segmentedClass } from "@/components/ui/segmented";
import { Callout, Mono, Page, Section } from "@/stories/kit/docs";
import { useStoryEnv, useT } from "@/stories/kit/env";
import { usedIcons } from "./generated/icons";
import { tokens } from "./tokens";

const SIZES = [12, 14, 16, 20, 24, 28, 48] as const;
// Icons that point somewhere read the other way in RTL.
const DIRECTIONAL = /(Left|Right|Back|Forward|Undo|Redo|Reply|Send|LogIn|LogOut|Navigation|ListIndent|Wrap)/;

function IconGrid() {
  const t = useT();
  const { dir } = useStoryEnv();
  const [q, setQ] = useState("");
  const [size, setSize] = useState<(typeof SIZES)[number]>(24);
  const [copied, setCopied] = useState<string | null>(null);
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return tokens.icons.filter((i) => usedIcons[i.name] && (!needle || i.name.toLowerCase().includes(needle)));
  }, [q]);
  const directional = tokens.icons.filter((i) => DIRECTIONAL.test(i.name)).length;

  return (
    <Page
      kicker={{ ar: "الأسس · الأيقونات", en: "Foundations · Icons" }}
      title={{ ar: "الأيقونات", en: "Iconography" }}
      description={{
        ar: `أيقونات lucide التي يستوردها التطبيق فعلاً (${tokens.icons.length})، مستخرجة من ‎src/‎. انقر أيقونة لنسخ سطر الاستيراد.`,
        en: `The lucide icons the app actually imports (${tokens.icons.length}), scanned from src/. Click one to copy its import.`,
      }}
      sources={["lucide-react", "scripts/tokens-to-json.mjs"]}
    >
      <Section
        n="01"
        title={{ ar: "المستخدمة في التطبيق", en: "Used in the app" }}
        aside={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-56">
              <Search className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t({ ar: "ابحث", en: "Search" })} className="ps-8" aria-label={t({ ar: "ابحث عن أيقونة", en: "Search icons" })} />
            </div>
            <div className={segmentedClass} role="group" aria-label={t({ ar: "المقاس", en: "Size" })}>
              {SIZES.map((s) => (
                <button key={s} type="button" className={segmentClass(size === s)} aria-pressed={size === s} onClick={() => setSize(s)}>
                  <Mono>{s}</Mono>
                </button>
              ))}
            </div>
          </div>
        }
      >
        <div className="mb-4">
          <Callout title={t({ ar: "الاتجاه", en: "Direction" })}>
            {t({
              ar: `${directional} أيقونة اتجاهية معلّمة بنقطة. تُعكس في RTL بـ ‎rtl:-scale-x-100‎، وهي معروضة هنا معكوسة حين يكون الاتجاه RTL.`,
              en: `${directional} directional icons carry a dot. They mirror in RTL with rtl:-scale-x-100, and show mirrored here when the direction is RTL.`,
            })}
          </Callout>
        </div>
        {list.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">{t({ ar: "لا نتائج", en: "No matches" })}</p>
        ) : (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2">
            {list.map((i) => {
              const Icon = usedIcons[i.name];
              const dirl = DIRECTIONAL.test(i.name);
              return (
                <li key={i.name}>
                  <button
                    type="button"
                    title={i.files.join("\n")}
                    onClick={() => {
                      void navigator.clipboard?.writeText(`import { ${i.name} } from "lucide-react";`).catch(() => {});
                      setCopied(i.name);
                      setTimeout(() => setCopied((c) => (c === i.name ? null : c)), 1200);
                    }}
                    className="group relative flex h-full w-full flex-col items-center gap-2 rounded-xl border border-border bg-card px-2 pt-5 pb-3 text-center outline-none hover:border-border-strong hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/35"
                  >
                    {dirl && <span aria-label="directional" className="absolute top-2 start-2 size-1.5 rounded-full bg-primary" />}
                    <span className="flex h-12 items-center justify-center">
                      <Icon style={{ width: size, height: size }} className={cn("text-foreground", dirl && dir === "rtl" && "-scale-x-100")} strokeWidth={size <= 14 ? 2.25 : 2} />
                    </span>
                    <Mono className="w-full truncate text-[11px] font-medium">{copied === i.name ? <Check className="mx-auto size-3.5 text-success" /> : i.name}</Mono>
                    <span className="text-[10px] text-muted-foreground">
                      {t({ ar: `${i.files.length} ملف`, en: `${i.files.length} file${i.files.length === 1 ? "" : "s"}` })}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Section>
    </Page>
  );
}

const meta = {
  title: "Foundations/Iconography",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

export const UsedIcons: StoryObj = { name: "Used icons", render: () => <IconGrid /> };
