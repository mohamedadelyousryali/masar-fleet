# Typography

Semantic · Figma: Typography · Modes: Arabic · Latin · Urdu · Hindi · Bengali

Text roles and the values that change per script. Each mode is one language; the page's `lang` picks it.

| Code | Storybook |
|---|---|
| [`src/styles/tokens/semantic/typography.css`](../../../src/styles/tokens/semantic/typography.css) | Foundations › Semantic › Typography |

## Tokens

### role

| Figma | Code | Size / line height (px) | Urdu line height |
|---|---|---|---|
| `role/heading` | `text-2xl` | 24 / 32 | 48 |
| `role/title` | `text-xl` | 20 / 28 | 40 |
| `role/lead` | `text-lg` | 18 / 28 | 36 |
| `role/body-lg` | `text-base` | 16 / 24 | 32 |
| `role/body` | `text-sm` | 14 / 20 | 28 |
| `role/caption` | `text-xs` | 12 / 16 | 24 |

### family

| Figma | Arabic · Latin | Urdu | Hindi | Bengali |
|---|---|---|---|---|
| `family/sans` | IBM Plex Sans Arabic | Noto Nastaliq Urdu | Noto Sans Devanagari | Noto Sans Bengali |
| `family/mono` | Geist Mono | Geist Mono | Geist Mono | Geist Mono |

### weight

A script without a weight falls back to the nearest one it has.

| Figma | Arabic · Latin | Urdu | Hindi · Bengali |
|---|---|---|---|
| `weight/normal` | 400 | 400 | 400 |
| `weight/medium` | 500 | 400 | 400 |
| `weight/semibold` | 600 | 700 | 600 |
| `weight/bold` | 700 | 700 | 600 |

## Rules

1. Modes switch by `lang` (`:lang(ur)`), never inside a component.
2. Urdu (Nastaliq) needs taller lines; the Urdu mode sets them.
3. Letter spacing is Latin only.
