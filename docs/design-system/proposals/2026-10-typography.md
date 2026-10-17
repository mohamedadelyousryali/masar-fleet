# Proposal: Typography (text styles, names, docs)

| | |
|---|---|
| **Status** | Audit done. To discuss |
| **Branch** | `ds/semantic` |
| **Tier** | 01 · Primitives › typography · 02 · Semantic › Typography |

---

## What we have today

### Primitives (`primitives/typography.css`)

| Group | Steps | Used in the app |
|---|---|---|
| Size + line height | `2xs` 11/16 · `xs` 12/16 · `sm` 14/20 · `base` 16/24 · `lg` 18/28 · `xl` 20/28 · `2xl` 24/32 · `4xl` 36/40 · `5xl` 48 · `6xl` 60 | `sm` 372 · `xs` 238 · `lg` 34 · `2xl` 31 · `base` 19 · `xl` 15 · `2xs` 13 · display 5 |
| Weight | `normal` 400 · `medium` 500 · `semibold` 600 · `bold` 700 | `medium` 249 · `semibold` 91 · `normal` 14 · `bold` 12 |
| Line height | `none` · `tight` · `relaxed` · `loose` | 21 |
| Letter spacing | `tight` · `normal` · `wide` (Latin only) | 17 |
| Family | IBM Plex Sans Arabic (Arabic + Latin), Geist Mono, a font per script | `font-mono` 14 · `font-heading` 2 |

### Semantic (`semantic/typography.css`)

Only the per-script modes: Arabic · Latin · Urdu · Hindi · Bengali change letter spacing, weights, line heights (Urdu) and the script font. The office app is Arabic and English; the other three scripts are for the driver app.

## Gaps

1. **No text styles in code.** The doc lists 6 roles (`role/heading` = `text-2xl` …), but nothing in the CSS defines them. Components write size and weight by hand, in 18 different pairs: `text-sm` 293 · `text-xs` 202 · `text-sm font-medium` 44 · `text-xs font-medium` 25 · `text-2xl font-semibold` 22 · `text-lg font-semibold` 21 · `text-xl font-semibold` 14 … Figma had 25 text styles. The roles live only in a markdown table and a list typed into the Storybook page.
2. **Names don't match.** `primitives/typography.css` says Figma `font/*`, the doc says `typography/*`. The semantic doc uses `role/*`, `family/*`, `weight/*`, but there's no CSS behind them.
3. **The two Typography docs are written by hand.** Color, Dimension and Responsive are generated from the CSS; Typography can drift.
4. **`leading-4` and `leading-5` slip through.** They read the spacing scale (16 and 20px) instead of the line-height list, and `check:scales` doesn't catch them (3 uses).
5. **`font-heading` is the same font as `font-sans`.** A token with no difference, used twice.
6. **11px (`text-2xs`) is small for Arabic.** 13 uses (counts, the plate, sidebar labels). Arabic letters are smaller than Latin at the same size.

## Proposal

### 1. Text styles as tokens (the semantic tier)

Tailwind lets one `text-*` token carry its size, line height and weight together, so a text style becomes one class, the same way it's one style in Figma:

| Text style (Figma) | Class | Size / line | Weight | Replaces (uses) |
|---|---|---|---|---|
| `text/display` | `text-display` | 36 / 40 | bold | `text-4xl font-bold` (3) |
| `text/heading` | `text-heading` | 24 / 32 | semibold | `text-2xl font-semibold` (22) |
| `text/title` | `text-title` | 20 / 28 | semibold | `text-xl font-semibold` (14) |
| `text/subtitle` | `text-subtitle` | 18 / 28 | semibold | `text-lg font-semibold` (21) |
| `text/body` | `text-body` | 14 / 20 | normal | `text-sm` (293) |
| `text/body-strong` | `text-body-strong` | 14 / 20 | medium | `text-sm font-medium` (44) |
| `text/caption` | `text-caption` | 12 / 16 | normal | `text-xs` (202) |
| `text/label` | `text-label` | 12 / 16 | medium | `text-xs font-medium` (25) |

- Each style aliases the primitives (`--text-sm`, `--font-weight-medium`), and the script modes still apply.
- The names don't clash with text colors (`text-default`, `text-secondary` …).
- The raw sizes stay as primitives; components use the styles.

### 2. One name everywhere

Figma `typography/*` for the primitives (size, weight, line-height, letter-spacing, family), `text/*` for the styles. CSS, doc, Storybook and Figma all use the same words.

### 3. Generated docs

Both Typography docs are generated from the CSS like the other collections, and the Storybook page reads the styles from the tokens.

### 4. Small fixes

- `check:scales` catches numbered line heights (`leading-4` → `leading-tight` or a style).
- Remove `font-heading`, or give it a different font if we want one.
- Decide on 11px: keep it for numbers and the plate only, or raise the minimum to 12px.

## To discuss

1. Text styles as one class each (`text-heading`), with these 8 names?
2. Minimum size: keep 11px, or 12px for Arabic?
3. `font-heading`: remove, or a different font for headings?
