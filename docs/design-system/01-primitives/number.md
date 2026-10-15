# Primitives · number (mode: Value)

The raw sizes of the system, like the `number/*` group in Figma's Primitives collection. Nothing uses them directly. The semantic tier ([02-semantic/dimension.md](../02-semantic/dimension.md)) aliases them as spacing and radius.

Other primitive groups: [color](color.md) · [opacity](opacity.md) · [typography](typography.md)

Code: [`src/styles/tokens/primitives.css`](../../../src/styles/tokens/primitives.css) · Storybook: Foundations → Dimension → *Number scale*

## Naming

| Figma | CSS | Value |
|---|---|---|
| `number/16` | `--number-16` | `1rem` |

The **name** is the px value, so it reads the same as Figma. The **value** is in rem (px ÷ 16), so spacing and radius grow with the user's browser font size. `number` isn't a Tailwind namespace, so these get no utilities: nobody can write `p-number-16`.

## Scale (px)

`0 · 1 · 2 · 3 · 4 · 6 · 8 · 10 · 12 · 14 · 16 · 18 · 20 · 24 · 28 · 32 · 36 · 40 · 44 · 48 · 56 · 64 · 80 · 96 · 9999`

**Layout sizes only** (sidebar, panels, empty states):

`112 · 128 · 144 · 160 · 192 · 224 · 256 · 288 · 320 · 384`

`9999` is the pill radius (`radius/full`).

## Rules

1. **Closed.** A value that isn't here doesn't exist. Need a new size → add it here first, then alias it in the semantic tier.
2. **Never used by components.** Components use `p-4`, `rounded-lg` and so on, which alias these.
