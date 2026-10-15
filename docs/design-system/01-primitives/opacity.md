# Primitives · opacity (mode: Value)

How see-through something is, like the `opacity/*` group in Figma's Primitives collection. 0 = invisible, 100 = solid.

Code: not built yet. It's step 2b of the [primitives proposal](../proposals/2026-10-primitives.md).

## Where opacity is used

| Use | Example in code | Typical value |
|---|---|---|
| Disabled controls | `disabled:opacity-50` | 50 |
| Done / past rows | delivered trip rows `opacity-60` | 60 |
| Tinted fills | `bg-primary/10`: brand color at 10% | 5 · 10 · 20 |
| Overlays | `bg-black/50` behind a dialog | 50 |
| Hover / ring tints | `ring-primary/40` | 30 · 40 |

## Today

There's no list. Tailwind accepts any number (`/15`, `/70` …), so 12 different values are in use (counts are approximate, from a search of `src/`):

| Value | Uses | | Value | Uses |
|---|---|---|---|---|
| 50 | 63 | | 20 | 13 |
| 10 | 48 | | 15 | 11 |
| 60 | 41 | | 0 | 18 |
| 40 | 31 | | 100 | 13 |
| 5 | 21 | | 80 | 6 |
| 30 | 14 | | 70 | 6 |

## Proposed

A closed list of 10 values:

`0 · 5 · 10 · 20 · 30 · 40 · 50 · 60 · 80 · 100`

| Removed | Moves to |
|---|---|
| `15` | 10 or 20, picked per place and checked in Storybook |
| `70` | 60 or 80 |

**How it's enforced:** Tailwind can't close opacity in the theme, because it accepts any number after `/`. A check that fails the build on values outside the list does it instead (Decision C in the proposal).

## Naming

| Figma | Code |
|---|---|
| `opacity/50` | `opacity-50` · `bg-primary/50` |

## Related: `color/alpha/*` (Figma only)

Figma v1.5 had black and white at fixed opacities: `color/alpha/black/5 · 10 · 50` and `color/alpha/white/5 · 10 · 15`. Code doesn't need separate tokens for them. It uses a color plus an opacity from this list (`bg-black/50`), so these Figma variables become `color/black` + `opacity/50`.
