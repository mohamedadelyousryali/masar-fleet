# Dimension

Semantic · Figma: Dimension · Modes: Value

Spacing and radius. Every step aliases a [number primitive](../01-primitives/number.md).

| Code | Storybook |
|---|---|
| [`src/styles/tokens/semantic/dimension.css`](../../../src/styles/tokens/semantic/dimension.css) | Foundations › Semantic › Dimension |

## Tokens

### spacing

Padding, margin, gap, and sizes (`w`, `h`, `size`, `inset`). Step × 4 = px.

| Figma | CSS | Utility | Alias |
|---|---|---|---|
| `spacing/0` | `--spacing-0` | `p-0` | `number/0` |
| `spacing/0-5` | `--spacing-0_5` | `p-0.5` | `number/2` |
| `spacing/1` | `--spacing-1` | `p-1` | `number/4` |
| `spacing/1-5` | `--spacing-1_5` | `p-1.5` | `number/6` |
| `spacing/2` | `--spacing-2` | `p-2` | `number/8` |
| `spacing/2-5` | `--spacing-2_5` | `p-2.5` | `number/10` |
| `spacing/3` | `--spacing-3` | `p-3` | `number/12` |
| `spacing/3-5` | `--spacing-3_5` | `p-3.5` | `number/14` |
| `spacing/4` | `--spacing-4` | `p-4` | `number/16` |
| `spacing/5` | `--spacing-5` | `p-5` | `number/20` |
| `spacing/6` | `--spacing-6` | `p-6` | `number/24` |
| `spacing/7` | `--spacing-7` | `p-7` | `number/28` |
| `spacing/8` | `--spacing-8` | `p-8` | `number/32` |
| `spacing/9` | `--spacing-9` | `p-9` | `number/36` |
| `spacing/10` | `--spacing-10` | `p-10` | `number/40` |
| `spacing/11` | `--spacing-11` | `p-11` | `number/44` |
| `spacing/12` | `--spacing-12` | `p-12` | `number/48` |
| `spacing/14` | `--spacing-14` | `p-14` | `number/56` |
| `spacing/16` | `--spacing-16` | `p-16` | `number/64` |
| `spacing/20` | `--spacing-20` | `p-20` | `number/80` |
| `spacing/24` | `--spacing-24` | `p-24` | `number/96` |

Layout sizes only (`w-64`, never padding): `spacing/28 · 32 · 36 · 40 · 48 · 56 · 64 · 72 · 80 · 96` → `number/112 · 128 · 144 · 160 · 192 · 224 · 256 · 288 · 320 · 384`.

### radius

| Figma | CSS | Utility | Alias | Used for |
|---|---|---|---|---|
| `radius/none` | `--radius-none` | `rounded-none` | `number/0` | |
| `radius/2xs` | `--radius-2xs` | `rounded-2xs` | `number/2` | Chart legend dots, tooltip arrow |
| `radius/xs` | `--radius-xs` | `rounded-xs` | `number/4` | Inline chips, code, small inputs |
| `radius/sm` | `--radius-sm` | `rounded-sm` | `number/6` | |
| `radius/md` | `--radius-md` | `rounded-md` | `number/8` | Menu items, small buttons |
| `radius/lg` | `--radius-lg` | `rounded-lg` | `number/10` | Controls on Desktop |
| `radius/xl` | `--radius-xl` | `rounded-xl` | `number/14` | Cards and panels |
| `radius/2xl` | `--radius-2xl` | `rounded-2xl` | `number/18` | Cards on Mobile |
| `radius/full` | `--radius-full` | `rounded-full` | `number/9999` | Badges, avatars, dots |

## Rules

1. Both scales are closed: `p-13` or `rounded-3xl` produce nothing.
2. A half step is `_` in CSS and `.` in the class: `--spacing-1_5` = `p-1.5`.
3. Control and surface radius change with the screen width. See [responsive](responsive.md).
