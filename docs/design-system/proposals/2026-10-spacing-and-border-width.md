# Proposal: a SaaS spacing scale, and border widths with names

| | |
|---|---|
| **Status** | Done. Built on `ds/semantic`; [02-semantic/dimension.md](../02-semantic/dimension.md) describes the result. Two decisions changed while building: see the end |
| **Branch** | `ds/semantic` |
| **Tier** | 02 · Semantic › Dimension |
| **Follows** | [2026-10-semantic-dimension.md](2026-10-semantic-dimension.md) |

---

## In one minute

**Spacing has 31 steps, and that's too many to choose from.** But half of them aren't spacing at all. Counted in the code, by property:

| Steps | Padding, margin, gap | Width, height |
|---|---|---|
| `0` `0.5` `1` `1.5` `2` `2.5` `3` `4` `5` `6` `8` | 30 to 408 uses each | some |
| `10` `12` `16` `20` | 4 to 10 uses each (page and empty-state padding) | some |
| `3.5` `7` `11` `24` | 1 to 6 uses each | yes |
| `9` `14` `28` `32` `36` `40` `48` `56` `64` `72` `80` `96` | **never** | only here |

Tailwind puts spacing and sizes in one list (`p-4` and `w-4` read the same token). That's why the list is long.

**Border width is named `0` `1` `2` `3` `4`.** The name is the px value, so it says nothing about how the line looks.

## 1. Spacing: 15 steps, and sizes in their own group

| Group | Steps | Used for |
|---|---|---|
| **`spacing`** | `0` `0.5` `1` `1.5` `2` `2.5` `3` `4` `5` `6` `8` `10` `12` `16` `20` → 0, 2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 64, 80px | Padding, margin, gap. Width and height can use them too |
| **`size`** *(new)* | `3.5` `7` `9` `11` `14` `24` `28` `32` `36` `40` `48` `56` `64` `72` `80` `96` | Width and height only: small controls (`h-7`), touch targets (`h-11`), avatars, sidebar and panel widths |

- The classes don't change: `p-4`, `w-64`, `h-11`.
- `check:scales` fails when padding, margin or gap use a `size` step (`p-28`).
- In Figma: `spacing/*` applies to gap and padding, and `size/*` to width and height (variable scoping).
- This is the same scale shape SaaS systems use: dense steps from 2 to 12px for UI, then a few big steps for page rhythm.

**Visible changes:** 9 places use a spacing step that leaves the scale, each one moves 2–4px:

| Today | After | Where |
|---|---|---|
| `ps-7` (28px) | `ps-8` (32px) | Dropdown items with a check mark (5) |
| `gap-7` | `gap-8` | New work order form (1) |
| `ps-11` · `pe-11` (44px) | `ps-12` · `pe-12` (48px) | Room for the button inside sign-in and PIN inputs (3) |
| `mx-3.5` | `mx-3` | Sidebar group label (1) |
| `py-24` | `py-20` | Demo page (1) |

## 2. Border width: thin · medium · thick

| Token | Value | Class | Used for |
|---|---|---|---|
| `--border-width-thin` | `number/1` · 1px | `border-thin` (and plain `border`) | Every default border and divider |
| `--border-width-medium` | `number/2` · 2px | `border-medium` · `ring-medium` · `outline-medium` | Selected tab underline, strong outline, focus ring, invalid input |
| `--border-width-thick` | `number/4` · 4px | `border-thick` | Colored edge stripe on alerts and cards |

- **thin · medium · thick** are the words CSS itself uses for border width, so they read the same to a designer and a developer.
- They don't clash with border colors (`border-default`, `border-strong`, `border-focus`).
- `0` goes away: `border-0` stays a plain Tailwind class for "no border".
- `focus/width` aliases `border-width/medium`.
- `check:scales` fails on numbered widths (`border-2`, `ring-3`), so only the names are used.

**Visible change:** the invalid-input ring goes from 3px to 2px (`medium`), the same as focus.

## Decisions

1. **Spacing:** yes, 15 steps, but no `size` group: the layout numbers stay plain classes for now (parked in the README).
2. **Border width:** yes, `thin` · `medium` · `thick`.

## How it gets built

1. `semantic/dimension.css`: `spacing` keeps its 15 steps; the other 16 move to `size` (`--size-28: var(--number-112)`) with a connection line so `w-28` keeps working. Border width becomes `thin` · `medium` · `thick`, connected to `ring-*`, `outline-*` and `divide-*`.
2. Codemod: the 9 spacing moves; every `border-1/2/4`, `ring-1/2/3`, `outline-1/2`, `divide-*-2` to its name.
3. `check:scales`: spacing steps only on padding, margin and gap; named border widths only.
4. Docs, Storybook (`size` story) and `check:names`, as usual.
5. Check: computed sizes on the app pages before and after; only the 10 places above may change.

## Decided while building

- **No `size` group.** The 16 width/height steps were a second list of numbers with no meaning (chart heights, column widths, `max-w-*`). They aren't tokens: their classes (`h-7`, `w-64`) keep working through connection lines to `number`, and they're not in Figma. A size that means something gets a named token instead: `icon-size`, `--control-height`, a component token.
- **border-radius: 9 → 6.** `sm` (6px) and `2xs` (2px) became `xs` (4px): the number plate, chart legend marks, the tooltip arrow and the message bubble corner. `none` isn't a token: `rounded-none` is a Tailwind class that needs none.
- **`number/3` is gone.** Nothing uses 3px anymore.
- **icon-size and Responsive alias `number`.** `--icon-size-sm` (14px) and the 44px control height aren't spacing steps, so they alias `number` directly. `--control-icon-size` aliases `icon-size`.
- **`cn()` everywhere.** 15 components imported `cn` from the package and never got Masar's merge rules (that dropped `ring-thin` next to `ring-default`). They import `@/lib/utils` now, and a test fails if one doesn't.
- **Tailwind no longer reads `docs/`.** Class names written in the docs were turning into unused CSS.
