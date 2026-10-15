import { Truck } from "lucide-react";
import { TokenName, Mono } from "@/stories/kit/docs";
import { useT } from "@/stories/kit/env";
import { tokens, type SemanticToken } from "./tokens";

// Light and Dark are shown from the generated hex values rather than by
// nesting `.dark`: color.css has no light reset selector, so a light panel
// inside a dark page can't be done with classes alone.

/** How a token is previewed: as a fill, text, an icon or a border. */
export type Sample = "bg" | "text" | "icon" | "border" | "chart";
const all = tokens.color.groups.flatMap((g) => g.tokens as SemanticToken[]);
const find = (name: string) => all.find((t) => t.name === name);
const SURFACE = { light: find("--color-bg-surface")?.light.hex ?? "#ffffff", dark: find("--color-bg-surface")?.dark.hex ?? "#000000" };
const INK = { light: find("--color-text-default")?.light.hex ?? "#000000", dark: find("--color-text-default")?.dark.hex ?? "#ffffff" };
const step = (v: SemanticToken["light"]) => (v.primitive?.replace("--colors-", "") ?? v.value) + (v.alpha != null ? ` · ${Math.round(v.alpha * 100)}%` : "");

/** One mode's preview: the token used the way its group is used. */
function Swatch({ group, token, mode }: { group: Sample; token: SemanticToken; mode: "light" | "dark" }) {
  const v = token[mode];
  const color = v.hex ?? "transparent";
  const fill = v.alpha != null ? `color-mix(in oklab, ${color} ${v.alpha * 100}%, transparent)` : color;
  return (
    <div className="flex items-center gap-3 rounded-lg p-1.5 pe-3" style={{ background: SURFACE[mode], color: INK[mode] }}>
      {group === "text" ? (
        <span className="grid size-9 shrink-0 place-items-center text-lg font-semibold" style={{ color }}>
          Aa
        </span>
      ) : group === "icon" ? (
        <span className="grid size-9 shrink-0 place-items-center" style={{ color }}>
          <Truck className="icon-size-lg" />
        </span>
      ) : group === "border" ? (
        <span className="size-9 shrink-0 rounded-md" style={{ boxShadow: `inset 0 0 0 2px ${color}` }} />
      ) : (
        <span className="size-9 shrink-0 rounded-md" style={{ background: fill, boxShadow: `inset 0 0 0 1px ${mode === "light" ? "rgb(0 0 0 / 0.08)" : "rgb(255 255 255 / 0.1)"}` }} />
      )}
      <span className="min-w-0 leading-tight">
        <Mono className="block truncate text-xs font-medium">{step(v)}</Mono>
        <Mono className="block text-2xs uppercase opacity-60">{v.hex ?? "—"}</Mono>
      </span>
    </div>
  );
}

export function GroupTable({ sample, list }: { sample: (token: SemanticToken) => Sample; list: SemanticToken[] }) {
  const t = useT();
  return (
    <div className="overflow-x-auto rounded-xl border">
      <table className="w-full min-w-[44rem] text-start text-xs">
        <thead className="bg-neutral-subtle text-tertiary">
          <tr>
            {["Token", t({ ar: "فاتح", en: "Light" }), t({ ar: "داكن", en: "Dark" }), t({ ar: "بيُستخدم في", en: "Used for" })].map((c) => (
              <th key={c} className="px-3 py-2 text-start font-medium">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {list.map((tok) => (
            <tr key={tok.name} className="border-t">
              <td className="w-px px-3 py-3 whitespace-nowrap">
                <TokenName name={tok.name} className="text-sm" />
              </td>
              <td className="w-px px-3 py-3">
                <Swatch group={sample(tok)} token={tok} mode="light" />
              </td>
              <td className="w-px px-3 py-3">
                <Swatch group={sample(tok)} token={tok} mode="dark" />
              </td>
              <td className="px-3 py-3 text-tertiary">{tok.comment ? tok.comment.charAt(0).toUpperCase() + tok.comment.slice(1) : t({ ar: "مش مستخدم لسه", en: "Not used yet" })}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

