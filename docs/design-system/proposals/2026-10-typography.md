# Proposal: Typography (text styles, names, docs)

| | |
|---|---|
| **Status** | Done. [01-primitives/typography.md](../01-primitives/typography.md) and [02-semantic/typography.md](../02-semantic/typography.md) describe the result |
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

## Decisions

1. Text styles, one class each, keeping the names `heading`, `title`, `subtitle` (not h1–h6: the name says the role on the page, not the HTML tag). Yes, with a ninth style, `body-large`.
2. Minimum size 12px. Yes: `text-2xs` is gone, its 13 uses are now 12px.
3. Remove `font-heading`. Yes.
4. Weight follows the role: 400 reading, 500 emphasis and labels, 600 headings, 700 display only.

## Decided while building

- **Nine styles, not eight.** `body-large` (16 / 24, normal) covers the `text-base` uses: card titles, the driver app.
- **`@theme inline static`.** The class reads its token directly, not a value resolved once at `:root` (today `text-body` → `var(--font-size-body)`, see below), so a language mode that changes a line height or a weight reaches it (the driver app's Urdu needs both). With plain `static`, the alias was resolved once at `:root` and the Urdu link on the driver login lost its taller line.
- **A weight override stays when the place needs it.** 126 files moved: `text-sm` → `text-body` (289), `text-xs` → `text-caption` (199), `text-sm font-medium` → `text-body-strong`, `text-xs font-medium` → `text-label`, and so on. Where the old code had no weight (`text-lg` in the driver app), it keeps its look with `text-subtitle font-normal`. Bold on a heading became semibold (6 places).
- **Text inside a heavier parent.** A style sets its own weight, so text that used to inherit 500 from its parent got it back explicitly (the "of 40" on the overview, the switch count, the sidebar group labels).
- **`leading-4` and `leading-5` are gone.** The button's small size uses `text-label`; the sidebar badge and the switch count keep their 20px height with `py-0.5`.
- **`cn` knows the styles**, so `cn("text-body", "text-caption")` keeps the second and `text-body text-secondary` keeps both.
- **`check:scales`** fails on a raw `text-sm` … `text-4xl` or a numbered `leading-*` outside brand art (Storybook included). `text-5xl` and `text-6xl` (the driver score, the demo heading) have no style yet.
- **The landing page** keeps its own sizes, but its 11px became 12px with the rest.
- **Checked in the browser** on 11 pages (office in Arabic and English, driver login): the only change is 11px → 12px.
- **Two languages in the DS: Arabic and English.** The semantic Typography has one page per group: `text-styles`, then what a style is built from, named after the CSS property (`font-family`, `font-size`, `font-weight`, `line-height`, `letter-spacing`), each with an Arabic and an English column. Only letter-spacing differs today. The driver app's Urdu, Hindi and Bengali moved to `src/styles/driver-languages.css`, outside the DS, until we decide to build them.
- **Semantic tokens alias the primitives.** Each style reads four semantic tokens (`--font-size-heading`, `--line-height-heading`, `--font-weight-heading`, `--letter-spacing-heading`), and a language mode points them at other primitives. Before, the Arabic mode changed the primitive itself (`--tracking-tight: 0`), which broke the rule that primitives have no modes. The hand-written `tracking-tight` next to `text-heading` is gone: the style carries it.
- **Tokens are named after the CSS property.** `--font-size-sm`, `--line-height-sm`, `--letter-spacing-wide`, `--font-family-sans`, like `--font-weight-medium`. Tailwind's short words (`--text-sm`, `--leading-*`, `--tracking-*`) only make the classes, from a map at the end of `primitives/typography.css`.
- **Storybook** shows the styles on a sample Masar page, every text labelled with its style, size / line height and weight, in Arabic or English.
