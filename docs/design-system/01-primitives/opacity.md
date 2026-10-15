# opacity

Primitives · Figma: Primitives › `opacity/*` · Modes: Value

How see-through something is. 0 = invisible, 100 = solid.

| Code | Storybook |
|---|---|
| [`src/styles/tokens/primitives/opacity.css`](../../../src/styles/tokens/primitives/opacity.css) | Foundations › Primitives › opacity |

## Tokens

| Token | Value | Used for |
|---|---|---|
| `--opacity-0` | `0%` | Hidden, revealed on hover or focus |
| `--opacity-5` | `5%` | Faintest hover wash |
| `--opacity-10` | `10%` | Light tint behind a badge or icon |
| `--opacity-20` | `20%` | Stronger status tint, soft borders |
| `--opacity-30` | `30%` | Colored borders |
| `--opacity-40` | `40%` | Soft colored borders, hover on a neutral surface |
| `--opacity-50` | `50%` | Disabled controls, overlays |
| `--opacity-60` | `60%` | Done rows, faded text |
| `--opacity-80` | `80%` | Secondary text on color |
| `--opacity-90` | `90%` | Hover on a solid button, near-solid surface |
| `--opacity-100` | `100%` | Fully solid |

## Rules

1. Only these 11 values. `opacity-50` reads the token; a color modifier (`bg-primary/10`) uses the same numbers.
2. Tailwind accepts any number, so the list is enforced by the off-scale check, not by the theme.
3. Black or white at an opacity is a color plus an opacity (`bg-black/50`), not a separate token.
