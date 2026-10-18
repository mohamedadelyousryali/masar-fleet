import type { CSSProperties } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Mono, Page, Panel, Section } from "@/stories/kit/docs";
import { useT } from "@/stories/kit/env";
import { tokens } from "../tokens";

type Mode = "light" | "dark";
type Role = (typeof tokens.elevation.groups)[number]["tokens"][number];

const roles = tokens.elevation.groups.flatMap((g) => g.tokens);
const color = (name: string) => tokens.color.groups.flatMap((g) => g.tokens).find((t) => t.name === name);
// Light and Dark side by side need fixed colors: color.css has no light reset
// selector, so a light panel can't sit inside a dark page with classes alone
// (the same reason as color-table.tsx). The shadows come from the JSON too.
const hex = (name: string, mode: Mode) => color(name)?.[mode].hex ?? (mode === "light" ? "#ffffff" : "#000000");
const overlay = (mode: Mode) => {
  const v = color("--color-bg-overlay")?.[mode];
  return v?.hex ? `color-mix(in oklab, ${v.hex} ${(v.alpha ?? 1) * 100}%, transparent)` : "transparent";
};
const name = (r: Role) => r.token.slice("--box-shadow-".length);

const USE: Record<string, { ar: string; en: string }> = {
  surface: { ar: "الكروت، صناديق الجداول، عناصر القوايم، فقاعات الشات، والـ panel الرئيسي للتطبيق", en: "Cards, table boxes, list items, chat bubbles, the app's main panel" },
  "surface-hover": { ar: "كارت بيتداس عليه وهو تحت الماوس", en: "A clickable card under the pointer" },
  control: { ar: "control صغير فوق surface أو الخريطة: زرار الحذف، الـ segment المختار، الـ switch thumb، زرار الـ SOS", en: "A small control on a surface or the map: remove button, selected segment, switch thumb, SOS button" },
  raised: { ar: "القوايم، الـ popovers، الـ tooltips بتاعة الـ charts، والـ panels اللي فوق الخريطة", en: "Menus, popovers, chart tooltips, panels over the map" },
  modal: { ar: "الـ dialogs والـ sheets، فوق الـ overlay", en: "Dialogs and sheets, above the overlay" },
};

/** One role on its own surface, drawn with the mode's colors and shadow. */
function Tile({ role, mode }: { role: Role; mode: Mode }) {
  const ink = hex("--color-text-default", mode);
  const muted = hex("--color-text-tertiary", mode);
  const surface = hex("--color-bg-surface", mode);
  const raised = hex("--color-bg-raised", mode);
  const line = hex("--color-border-default", mode);
  const shadow = role[mode].value;
  const label = (
    <span className="flex flex-col gap-0.5">
      <span className="text-label" style={{ color: ink }}>{name(role)}</span>
      <span className="font-mono text-caption" style={{ color: muted }}>shadow-{name(role)}</span>
    </span>
  );
  // Cards, menus and dialogs carry a 1px ring-default edge in the app; the tiles do too.
  const box: CSSProperties = { boxShadow: `0 0 0 1px ${line}, ${shadow}`, color: ink };
  const n = name(role);
  if (n === "control")
    return (
      <div className="flex h-28 flex-col justify-between rounded-xl p-3" style={{ background: surface, boxShadow: `0 0 0 1px ${line}` }}>
        {label}
        <span className="self-start rounded-full px-3 py-1 text-caption" style={{ boxShadow: shadow, color: ink, background: surface }}>
          Button
        </span>
      </div>
    );
  if (n === "modal")
    return (
      <div className="grid h-28 place-items-center rounded-xl p-3" style={{ background: overlay(mode) }}>
        <div className="w-full rounded-xl p-3" style={{ ...box, background: raised }}>{label}</div>
      </div>
    );
  return (
    <div className="flex h-28 items-start rounded-xl p-3" style={{ ...box, background: n === "raised" ? raised : surface }}>
      {label}
    </div>
  );
}

function Scene({ mode }: { mode: Mode }) {
  const t = useT();
  return (
    <div className="rounded-2xl p-4" style={{ background: hex("--color-bg-page", mode) }}>
      <p className="mb-3 text-label" style={{ color: hex("--color-text-tertiary", mode) }}>
        {mode === "light" ? t({ ar: "Light", en: "Light" }) : t({ ar: "Dark", en: "Dark" })}
      </p>
      <div className="grid grid-cols-2 gap-4 tablet:grid-cols-3 laptop:grid-cols-5">
        {roles.map((r) => (
          <Tile key={r.token} role={r} mode={mode} />
        ))}
      </div>
    </div>
  );
}

function ValueCell({ role, mode }: { role: Role; mode: Mode }) {
  if (mode === "dark" && !role.overridesInDark) return <Mono className="text-tertiary">=</Mono>;
  const v = role[mode];
  return <Mono className="text-secondary">{v.alias ? v.alias.slice(2) : v.value}</Mono>;
}

function ElevationPage() {
  const t = useT();
  return (
    <Page
      kicker={{ ar: "الأسس · المستوى ٢ · Elevation", en: "Foundations · Tier 2 · Elevation" }}
      title={{ ar: "box-shadow", en: "box-shadow" }}
      description={{
        ar: "الصندوق عالي قد إيه عن اللي تحته، حسب دوره: ‎surface‎ ← ‎control‎ ← ‎raised‎ ← ‎modal‎. الأدوار ماشية مع الأسطح: كارت ‎bg-surface‎ ياخد ‎shadow-surface‎، وقايمة ‎bg-raised‎ تاخد ‎shadow-raised‎. الـ class هو ‎shadow-‎ والدور.",
        en: "How far a box sits above what's beneath it, by role: surface → control → raised → modal. The roles follow the surfaces: a bg-surface card takes shadow-surface, a bg-raised menu takes shadow-raised. The class is shadow- and the role.",
      }}
      collection={{ name: "Elevation", modes: ["Light", "Dark"] }}
      sources={["src/styles/tokens/semantic/elevation.css", "docs/design-system/02-semantic/elevation.md"]}
    >
      <Section
        n="01"
        title={{ ar: "المستويات في Light وDark", en: "The levels in Light and Dark" }}
        description={{
          ar: "كل دور على السطح بتاعه. في الـ Dark الكروت مالهاش shadow: لون السطح نفسه بيعلى، وshadow أسود 5% مش بيبان على صفحة غامقة.",
          en: "Each role on its own surface. In Dark, cards have no shadow: the surface color already rises, and a 5% black shadow can't be seen on a dark page.",
        }}
      >
        <div className="space-y-4">
          <Scene mode="light" />
          <Scene mode="dark" />
        </div>
      </Section>
      <Section n="02" title={{ ar: "الـ tokens", en: "Tokens" }} count={roles.length} description={{ ar: "‎=‎ يعني الـ Dark نفس قيمة الـ Light.", en: "= means Dark uses the same value as Light." }}>
        <Panel>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] text-body">
              <thead className="bg-neutral-subtle text-label text-tertiary">
                <tr>
                  <th className="px-3 py-2 text-start">Token</th>
                  <th className="px-3 py-2 text-start">Light</th>
                  <th className="px-3 py-2 text-start">Dark</th>
                  <th className="px-3 py-2 text-start">{t({ ar: "بيُستخدم في", en: "Used for" })}</th>
                </tr>
              </thead>
              <tbody>
                {roles.map((r) => (
                  <tr key={r.token} className="border-t border-subtle">
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <Mono>{r.token}</Mono>
                      <div><Mono className="text-tertiary">{r.utility}</Mono></div>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap"><ValueCell role={r} mode="light" /></td>
                    <td className="px-3 py-2.5 whitespace-nowrap"><ValueCell role={r} mode="dark" /></td>
                    <td className="px-3 py-2.5 text-secondary">{t(USE[name(r)] ?? { ar: r.usedFor ?? "مش مستخدم لسه", en: r.usedFor ?? "Not used yet" })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </Section>
    </Page>
  );
}

const meta = {
  title: "Foundations/Semantic/Elevation",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

// Story names = the Figma groups = the ### sections in 02-semantic/elevation.md.
export const BoxShadow: StoryObj = { name: "box-shadow", render: () => <ElevationPage /> };
