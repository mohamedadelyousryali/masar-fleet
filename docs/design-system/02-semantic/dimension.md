# Dimension: collection `Dimension` (mode: Value)

Spacing and radius. Every value is an **alias** of a [number primitive](../01-primitives/number.md), the same as Figma.

Code: [`src/styles/tokens/dimension.css`](../../../src/styles/tokens/dimension.css) · Storybook: Foundations → Dimension

## How it maps

| Figma | CSS | Utility | Points at |
|---|---|---|---|
| `space/4` | `--spacing-4` | `p-4`, `gap-4`, `h-4`, `size-4` … | `number/16` |
| `radius/lg` | `--radius-lg` | `rounded-lg` | `number/10` |

**Both scales are closed.** Tailwind's defaults are cleared, so only the steps below get utilities. `p-13` or `rounded-3xl` produce nothing. A half step is written with `_` in CSS and `.` in the utility: `--spacing-1_5` ↔ `p-1.5`.

## space

Used for padding, margin and gap, and for sizes (`w`, `h`, `size`, `inset`). Step × 4 = px.

| Variable | Code syntax | Alias | px |
|---|---|---|---|
| `space/0` | `var(--spacing-0)` | `number/0` | 0 |
| `space/0-5` | `var(--spacing-0_5)` | `number/2` | 2 |
| `space/1` | `var(--spacing-1)` | `number/4` | 4 |
| `space/1-5` | `var(--spacing-1_5)` | `number/6` | 6 |
| `space/2` | `var(--spacing-2)` | `number/8` | 8 |
| `space/2-5` | `var(--spacing-2_5)` | `number/10` | 10 |
| `space/3` | `var(--spacing-3)` | `number/12` | 12 |
| `space/3-5` | `var(--spacing-3_5)` | `number/14` | 14 |
| `space/4` | `var(--spacing-4)` | `number/16` | 16 |
| `space/5` | `var(--spacing-5)` | `number/20` | 20 |
| `space/6` | `var(--spacing-6)` | `number/24` | 24 |
| `space/7` | `var(--spacing-7)` | `number/28` | 28 |
| `space/8` | `var(--spacing-8)` | `number/32` | 32 |
| `space/9` | `var(--spacing-9)` | `number/36` | 36 |
| `space/10` | `var(--spacing-10)` | `number/40` | 40 |
| `space/11` | `var(--spacing-11)` | `number/44` | 44 |
| `space/12` | `var(--spacing-12)` | `number/48` | 48 |
| `space/14` | `var(--spacing-14)` | `number/56` | 56 |
| `space/16` | `var(--spacing-16)` | `number/64` | 64 |
| `space/20` | `var(--spacing-20)` | `number/80` | 80 |
| `space/24` | `var(--spacing-24)` | `number/96` | 96 |

**Layout sizes only** (sidebar, panels, empty states), never padding or gap:

| Variable | Alias | px |
|---|---|---|
| `space/28` · `32` · `36` · `40` | `number/112` · `128` · `144` · `160` | 112 · 128 · 144 · 160 |
| `space/48` · `56` · `64` | `number/192` · `224` · `256` | 192 · 224 · 256 |
| `space/72` · `80` · `96` | `number/288` · `320` · `384` | 288 · 320 · 384 |

## radius

No multiplication: every step points at a number. (Until 2026-10 each step was `--radius × 0.6 … × 2.6`, the shadcn default.)

| Variable | Code syntax | Alias | px | Used for |
|---|---|---|---|---|
| `radius/none` | `var(--radius-none)` | `number/0` | 0 | |
| `radius/2xs` | `var(--radius-2xs)` | `number/2` | 2 | tiny marks: chart legend dots, tooltip arrow |
| `radius/xs` | `var(--radius-xs)` | `number/4` | 4 | inline chips, code, small inputs |
| `radius/sm` | `var(--radius-sm)` | `number/6` | 6 | |
| `radius/md` | `var(--radius-md)` | `number/8` | 8 | menu items, small buttons |
| `radius/lg` | `var(--radius-lg)` | `number/10` | 10 | controls (compact) |
| `radius/xl` | `var(--radius-xl)` | `number/14` | 14 | cards and panels |
| `radius/2xl` | `var(--radius-2xl)` | `number/18` | 18 | touch controls, driver cards |
| `radius/full` | `var(--radius-full)` | `number/9999` | pill | badges, avatars, dots |

Density aliases these too: `control/radius` = `radius/lg` (Compact) or `radius/2xl` (Touch), and `surface/radius` = `radius/xl` or `radius/2xl`. See [density.md](density.md).

## Not in code yet (Figma v1.5)

These Figma tokens have no CSS variable yet. Components use the spacing utility directly.

| Figma | px | In code today |
|---|---|---|
| `icon/xs` · `sm` · `md` · `lg` · `xl` · `2xl` · `3xl` · `4xl` | 12 · 14 · 16 · 20 · 24 · 28 · 48 · 56 | `size-3` … `size-14` |
| `layout/sidebar-width` · `sidebar-collapsed-width` | 256 · 48 | `--sidebar-width` · `--sidebar-width-icon`, set in `components/ui/sidebar.tsx` |
| `layout/phone-max-width` | 448 | `max-w-md` (driver layout) |
| `layout/aside-width` | 360 | not used |
| `border-width/default` · `strong` · `focus` | 1 · 2 · 3 | `border` · `border-2` · `ring-3` |
| `focus/offset` · `focus/ring-extent` | 2 · 4 | `ring-offset-2` |
| `opacity/disabled` · `opacity/done` | 50 · 60 | `opacity-50` · `opacity-60` (see [01-primitives/opacity.md](../01-primitives/opacity.md)) |
