# Storybook

Code and Storybook are the source of truth for the design system. Figma ([MxGb4AJrLqp2iw87yhY3Yt](https://www.figma.com/design/MxGb4AJrLqp2iw87yhY3Yt)) gets the same collections under the same names at the next sync (it is out of date today, see [README › Figma](../README.md#6-figma)). It is linked from every story through `parameters.design`, in place of Code Connect.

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
| Viewport | 390 · 820 · 1280 · 1440 | `parameters.viewport.options`. Below 1024px the Responsive tokens switch to Tablet, below 768px to Mobile |

Stories read the active values with `useStoryEnv()`, and pick ar/en copy with `useT()` (both in `src/stories/kit/env.ts`). Iframe URLs accept `&globals=theme:dark;locale:en`.

## Sidebar

Every story is named after a Figma group, so its name is the same as the `###` section in its doc, and a story id is `<page>--<group>`:

| Page | Story ids | Doc | Shows |
|---|---|---|---|
| Introduction | `introduction--welcome` | `README.md` | Toolbar, page links, token sources, drift notes |
| Foundations/Rules/Naming | `foundations-rules-naming--naming` | `00-rules/naming.md` | The tiers, the anatomy of a name, the words, the rules, a name checker |
| Foundations/Primitives | `--colors` · `--number` · `--opacity` · `--typography` · `--box-shadow` | `01-primitives/<group>.md` | One page per group |
| Foundations/Semantic/Color | `--bg` · `--text` · `--icon` · `--border` · `--chart` · `--contrast` | `02-semantic/color.md` | Light and Dark side by side; `contrast` checks every pair |
| Foundations/Semantic/Dimension | `--spacing` · `--border-radius` · `--border-width` · `--icon-size` · `--focus` | `02-semantic/dimension.md` | Each step and the number it aliases |
| Foundations/Semantic/Responsive | `--breakpoint` · `--control` · `--surface` · `--grid` | `02-semantic/responsive.md` | Desktop, Tablet and Mobile side by side, the grid |
| Foundations/Semantic/Typography | `--text-styles` · `--font-size` · `--line-height` · `--font-weight` · `--letter-spacing` | `02-semantic/typography.md` | The text styles, then one token per style for each property, with the primitive each mode points at |
| Foundations/Semantic/Elevation | `--box-shadow` | `02-semantic/elevation.md` | Each role on its surface, Light and Dark side by side |
| Foundations/Component tokens | `--map-marker` · `--plate` | `03-components/<level>/<name>.md` | Component tokens, Light and Dark |
| Foundations/Iconography | `--iconography` | `iconography.md` | The product's lucide icons by category, RTL mirroring |
| Components/Atoms/Overview | `components-atoms-overview--overview` | `03-components/README.md` | The atoms in `src/components/atoms/` and which have a story |
| Components/Molecules/Overview | `components-molecules-overview--overview` | `03-components/README.md` | The same for molecules |
| Components/Organisms/Overview | `components-organisms-overview--overview` | `03-components/README.md` | The same for organisms |
| Components/&lt;Level&gt;/&lt;name&gt; | `components-atoms-button--…` | `03-components/<level>/<name>.md` | One page per component *(none yet)* |

## How tokens reach the stories

```
src/styles/tokens/{primitives,semantic}/*.css, components/<level>/*.css, src/app/globals.css, lucide imports in src/
        │  scripts/tokens-to-json.mjs   (npm run tokens:json)
        ▼
src/stories/foundations/generated/tokens.json   values, hex, contrast, drift
src/stories/foundations/generated/icons.ts      named imports of the used icons
```

- Stories never hard-code token values. They read `tokens.json` (typed by `src/stories/foundations/tokens.ts`), or use the live CSS variables.
- Light and Dark render side by side from the generated hex values, because the app has no light-reset selector. Responsive panels set their variables inline, so the three modes show at any viewport.
- `npm run tokens:json -- --check` exits 1 when the committed output is stale. Use it in CI.
- The generator writes **drift notes** (unaliased primitives, out-of-gamut colours, docs that disagree with the code) into `tokens.json`. The Introduction page lists them. Storybook reports drift; it never changes token values.

## Adding stories

- Put stories under `src/stories/`, in the same tree as `docs/design-system` and `src/styles/tokens`: token pages go in `foundations/primitives/`, `foundations/semantic/` or `foundations/component-tokens/`. Use `title: "Foundations/Primitives"`, `"Foundations/Semantic/<Collection>"` or `"Foundations/Component tokens"` for token pages.
- A component's stories go in `components/<level>/<name>.stories.tsx`, named after its file in `src/components/<level>/`, with `title: "Components/<Level>/<name>"` (`Components/Atoms/status-badge`). The level's `Overview` lists it on its own. `npm run check:names` checks the folder, the file name and the title.
- Use the kit in `src/stories/kit/docs.tsx` (`Page`, `Section`, `Panel`, `Mono`, `TokenName`, `ContrastBadge`, `Callout`). Don't add `"use client"` to story or kit files.
- Write Tailwind classes as literal strings. Use a static map when a class depends on data, so the scanner sees it (`@source` lives in `.storybook/storybook.css`).
- Write copy in both languages: `t({ ar, en })`. Check RTL and Dark before merging.
