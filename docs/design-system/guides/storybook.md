# Storybook

Code and Storybook are the source of truth for the design system. Figma ([MxGb4AJrLqp2iw87yhY3Yt](https://www.figma.com/design/MxGb4AJrLqp2iw87yhY3Yt)) mirrors the same collections under the same names. It is linked from every story through `parameters.design`, in place of Code Connect.

## Run it

```bash
npm run storybook          # dev server on http://localhost:6006
npm run build-storybook    # static build into storybook-static/ (git-ignored)
```

Both scripts run `npm run tokens:json` first, through the `pre*` hooks. Storybook 10 uses `@storybook/nextjs-vite`, and Tailwind v4 runs through `@tailwindcss/vite` (see `.storybook/main.ts`).

## Toolbar

Every story is wrapped by the `withMasar` decorator (`.storybook/preview.tsx`). It flips the same switches the app uses.

| Global | Values | What it sets |
|---|---|---|
| Theme | Light · Dark | `.dark` + `data-theme` on `<html>` |
| Locale | ar (RTL, default) · en (LTR) | `<html lang dir>` + base-ui `DirectionProvider` |
| Viewport | 360 · 768 · 1280 · 1440 | `parameters.viewport.options`. Below 1024px the Responsive tokens switch to Mobile |

Stories read the active values with `useStoryEnv()`, and pick ar/en copy with `useT()` (both in `src/stories/kit/env.ts`). Iframe URLs accept `&globals=theme:dark;locale:en`.

## Sidebar

The groups match the Figma variable collections:

| Page | Story id | Shows |
|---|---|---|
| Introduction | `introduction--welcome` | Toolbar, page links, token sources, drift notes |
| Foundations/Primitives | `foundations-primitives--colors` | oklch ramps with their hex values |
| Foundations/Semantic/Color | `foundations-semantic-color--background` · `--text` · `--icon` · `--border` · `--chart` | One page per Figma group, Light and Dark side by side |
| Foundations/Semantic/Color | `foundations-semantic-color--contrast-pairs` | WCAG ratios for every fg/bg pair, with a failures filter |
| Foundations/Semantic/Typography | `foundations-semantic-typography--type-scale` | Arabic and Latin scale, weights, per-language overrides |
| Foundations/Semantic/Dimension | `foundations-semantic-dimension--spacing-radius-shadow` | Spacing, radius, shadows |
| Foundations/Semantic/Responsive | `foundations-semantic-responsive--desktop-vs-mobile` | Real `Button`/`Input` in both modes, value table |
| Foundations/Iconography | `foundations-iconography--used-icons` | The lucide icons imported in `src/`, RTL mirroring |

## How tokens reach the stories

```
src/styles/tokens/{primitives,semantic,components}/*.css, src/app/globals.css, lucide imports in src/
        │  scripts/tokens-to-json.mjs   (npm run tokens:json)
        ▼
src/stories/foundations/generated/tokens.json   values, hex, contrast, drift
src/stories/foundations/generated/icons.ts      named imports of the used icons
```

- Stories never hard-code token values. They read `tokens.json` (typed by `src/stories/foundations/tokens.ts`), or use the live CSS variables.
- Light and Dark render side by side from the generated hex values, because the app has no light-reset selector. Responsive panels set their variables inline, so both modes show at any viewport.
- `npm run tokens:json -- --check` exits 1 when the committed output is stale. Use it in CI.
- The generator writes **drift notes** (unaliased primitives, out-of-gamut colours, docs that disagree with the code) into `tokens.json`. The Introduction page lists them. Storybook reports drift; it never changes token values.

## Adding stories

- Put stories under `src/stories/`, in the same tree as `docs/design-system` and `src/styles/tokens`: token pages go in `foundations/primitives/` or `foundations/semantic/`. Use `title: "Foundations/Primitives"` or `"Foundations/Semantic/<Collection>"` for token pages, and `Components/<Name>` for components.
- Use the kit in `src/stories/kit/docs.tsx` (`Page`, `Section`, `Panel`, `Mono`, `TokenName`, `ContrastBadge`, `Callout`). Don't add `"use client"` to story or kit files.
- Write Tailwind classes as literal strings. Use a static map when a class depends on data, so the scanner sees it (`@source` lives in `.storybook/storybook.css`).
- Write copy in both languages: `t({ ar, en })`. Check RTL and Dark before merging.
