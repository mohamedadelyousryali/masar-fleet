# Masar Design System — Tokens

Source of truth = **the code** in `src/styles/tokens/`. The tables in this folder are generated from it (`npm run tokens:docs`); Figma (`MxGb4AJrLqp2iw87yhY3Yt`) mirrors the same names once it's editable.

## Structure

```
Tier 1  Primitives   src/styles/tokens/primitives.css   --color-brand-700, --color-red-650 …   raw values, closed palette
   │ (aliased by)
Tier 2  Semantic     color.css      Light · Dark          --primary, --danger, --muted-foreground …
                     density.css    Compact · Touch       --control-height, --page-padding …
                     typography.css one mode per script   :lang(ur) line-heights, weights, fallback font
   │ (mapped to utilities in src/app/globals.css @theme inline)
Tier 3  Component    only where a component needs a value no semantic token expresses
                     today: --control-* (density.css), --map-marker-* (color.css)
```

| Figma collection | Modes | Code | Doc |
|---|---|---|---|
| Primitives | Value | `primitives.css` | [primitives-color.md](primitives-color.md) · [primitives.md](primitives.md) |
| Color | Light · Dark | `color.css` (`:root` / `.dark`) | [color.md](color.md) |
| Density *(was Responsive)* | Compact · Touch | `density.css` (`:root` / `[data-density="touch"]`) | [density.md](density.md) |
| Dimension | Value | Tailwind spacing + `--radius` scale | [dimension.md](dimension.md) |
| Typography | Arabic · Latin · Urdu · Hindi · Bengali | `typography.css` (`:lang()`) | [typography.md](typography.md) |

Brand rationale, contrast, do/don'ts: [../ux/identity.md](../ux/identity.md).

Live pages for each collection: [storybook.md](storybook.md) (`npm run storybook`, port 6006).

## Rules

1. **One name per meaning.** Figma `status/danger/subtle` ↔ CSS `--danger-subtle` ↔ utility `bg-danger-subtle`. No synonyms (the old `status-ok/warn/danger/info` are gone).
2. **Semantic aliases primitives.** No raw color outside `primitives.css`. Need a new shade → add a step to the ramp, then alias it.
3. **Components use semantic tokens only** (`bg-primary`, `text-danger`). Primitive utilities (`bg-brand-700`) are for brand art (logo, landing).
4. **Status set:** `<s>` fill/icon/text · `<s>-foreground` text on the fill · `<s>-subtle` tint · `<s>-subtle-foreground` text on the tint, for `success · warning · danger · info · neutral`. Warning is too light for text → `warning-text`.
5. **Modes are collections, not media queries.** Theme = `.dark`, density = `data-density`, script = `:lang()`. Components never branch on them.
6. **Component tokens are the exception.** Add one only when the same value must be shared by several components or switch per mode (control height) or must stay fixed across themes (map markers on a light basemap). Never `--button-bg`-style 1:1 copies of semantic tokens — variants live in the component (cva).
7. **Change order:** `src/styles/tokens/*.css` → `npm run tokens:docs` → Figma (when editable).

## Next collections
Elevation (shadows), Motion (durations/easing), z-index — add as `src/styles/tokens/<name>.css` with the same rules.

## Figma sync (pending edit access)
[`figma-sync-colors.js`](figma-sync-colors.js) predates the rename: update it to the names in [color.md](color.md) (`status/ok` → `status/success`, `Responsive` → `Density`, add `color/green|blue|amber|red|orange|violet|gold|magenta/*`) before running. `color/teal/*` is superseded by `color/brand/*`.
