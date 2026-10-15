# Typography

Semantic · Figma: Typography · Modes: Arabic · Latin · Urdu · Hindi · Bengali

Text roles and the values that change per script. Each mode is one language; the page's `lang` picks it.

| Code | Storybook |
|---|---|
| [`src/styles/tokens/semantic/typography.css`](../../../src/styles/tokens/semantic/typography.css) | Foundations › Semantic › Typography |

## Tokens

### Roles

| Figma | Code | Size / line height (px) | Urdu line height |
|---|---|---|---|
| `type/heading` | `text-2xl` | 24 / 32 | 48 |
| `type/title` | `text-xl` | 20 / 28 | 40 |
| `type/lead` | `text-lg` | 18 / 28 | 36 |
| `type/body-lg` | `text-base` | 16 / 24 | 32 |
| `type/body` | `text-sm` | 14 / 20 | 28 |
| `type/caption` | `text-xs` | 12 / 16 | 24 |

### Family per script

| Figma | Arabic · Latin | Urdu | Hindi | Bengali |
|---|---|---|---|---|
| `font/family/sans` | IBM Plex Sans Arabic | Noto Nastaliq Urdu | Noto Sans Devanagari | Noto Sans Bengali |
| `font/family/mono` | Geist Mono | Geist Mono | Geist Mono | Geist Mono |

### Weight per script

A script without a weight falls back to the nearest one it has.

| Figma | Arabic · Latin | Urdu | Hindi · Bengali |
|---|---|---|---|
| `font/weight/regular` | 400 | 400 | 400 |
| `font/weight/medium` | 500 | 400 | 400 |
| `font/weight/semibold` | 600 | 700 | 600 |
| `font/weight/bold` | 700 | 700 | 600 |

## Rules

1. Modes switch by `lang` (`:lang(ur)`), never inside a component.
2. Urdu (Nastaliq) needs taller lines; the Urdu mode sets them.
3. Letter spacing is Latin only.
