# Masar Design System

The design system for Masar's office and driver apps: tokens, components and the rules that tie them together.

| | |
|---|---|
| **Source of truth** | The code: `src/styles/tokens/` |
| **See it live** | Storybook: `npm run storybook` → http://localhost:6006 |
| **Figma** | [Masar Design System](https://www.figma.com/design/MxGb4AJrLqp2iw87yhY3Yt). Out of date (v1.5, 2026-09); synced from code once the primitives and semantic tiers are done |

**Contents:** [1. One structure](#1-one-structure-everywhere) · [2. Tiers](#2-the-three-tiers) · [3. Where things live](#3-where-things-live) · [4. Rules](#4-rules) · [5. Roadmap](#5-roadmap) · [6. Figma](#6-figma)

---

## 1. One structure, everywhere

The system has **one structure**. Figma, the code, Storybook and these docs all use the same tiers, groups and names, and the same folder tree: one folder per tier, one file per collection or group. If you know where a token lives in one place, you know where it lives in all of them.

**One name, four places.** A collection or group has one name in small letters (collections start with a capital, as in Figma). The file, the doc, the Storybook page and the Figma group all use it, and `npm run check:names` fails when they don't match.

| Tier | Name | Groups inside | Figma | Code | Storybook | Doc |
|---|---|---|---|---|---|---|
| **Rules** | naming · usage | — | — | — | Foundations › Rules › Naming | [00-rules/](00-rules/naming.md) |
| **Primitives** | colors | one per hue: `brand`, `neutral` … | Primitives | `primitives/colors.css` | Foundations › Primitives › colors | [01-primitives/colors.md](01-primitives/colors.md) |
| | number | — | Primitives | `primitives/number.css` | Foundations › Primitives › number | [01-primitives/number.md](01-primitives/number.md) |
| | opacity | — | Primitives | `primitives/opacity.css` | Foundations › Primitives › opacity | [01-primitives/opacity.md](01-primitives/opacity.md) |
| | typography | `font-family` · `font-size` · `font-weight` · `line-height` · `letter-spacing` | Primitives | `primitives/typography.css` | Foundations › Primitives › typography | [01-primitives/typography.md](01-primitives/typography.md) |
| | box-shadow | — | Primitives *(effect styles)* | `primitives/box-shadow.css` | Foundations › Primitives › box-shadow | [01-primitives/box-shadow.md](01-primitives/box-shadow.md) |
| **Semantic** | Color | `bg` · `text` · `icon` · `border` · `chart` | Color *(Light · Dark)* | `semantic/color.css` | Foundations › Semantic › Color | [02-semantic/color.md](02-semantic/color.md) |
| | Dimension | `spacing` · `border-radius` · `border-width` · `icon-size` · `focus` | Dimension | `semantic/dimension.css` | Foundations › Semantic › Dimension | [02-semantic/dimension.md](02-semantic/dimension.md) |
| | Responsive | `breakpoint` · `control` · `surface` · `grid` | Responsive *(Desktop · Tablet · Mobile)* | `semantic/responsive.css` | Foundations › Semantic › Responsive | [02-semantic/responsive.md](02-semantic/responsive.md) |
| | Typography | `text-styles` · `font-size` · `line-height` · `font-weight` · `letter-spacing` | Typography *(Arabic · English)* | `semantic/typography.css` | Foundations › Semantic › Typography | [02-semantic/typography.md](02-semantic/typography.md) |
| | Elevation | `box-shadow` | Effect styles *(Light · Dark)* | `semantic/elevation.css` | Foundations › Semantic › Elevation | [02-semantic/elevation.md](02-semantic/elevation.md) |
| **Components** | Atoms · Molecules · Organisms | one folder per level | Pages 10–59 | `src/components/<level>/` | Components › Atoms · Molecules · Organisms | [03-components/README.md](03-components/README.md) |
| | map-marker *(component tokens)* | — | — | `components/atoms/map-marker.css` | Foundations › Component tokens › map-marker | [03-components/atoms/map-marker.md](03-components/atoms/map-marker.md) |
| | plate *(component tokens)* | — | — | `components/atoms/plate.css` | Foundations › Component tokens › plate | [03-components/atoms/plate.md](03-components/atoms/plate.md) |
| *(foundation page)* | Iconography | 13 categories (fleet, tracking, shipments …) | Page 07 | `lucide-react` · `stories/foundations/icon-categories.ts` | Foundations › Iconography | [iconography.md](iconography.md) |

**Known gaps** (to close as we go):

- Map markers draw their ring and drop shadow inline (`fleet-map.tsx`, `fill-map.tsx`), outside Elevation. Pinned table columns draw a scroll shadow with a gradient. Both are listed in [proposals/2026-10-elevation.md](proposals/2026-10-elevation.md).
- Figma has `layout/*` tokens for the sidebar widths with no CSS variable yet (the panel width is now `--grid-panel-width`). They become component tokens with the Sidebar component.

---

## 2. The three tiers

### Tier vs collection

Two different questions, so two different words:

| | Answers | Values |
|---|---|---|
| **Tier** | What kind of token is it? | Primitives · Semantic · Components |
| **Collection** | Which mode switch does it follow? | One Figma collection per set of modes |

A Figma collection has **one set of modes**, so tokens that switch on different things need different collections. That's why one tier can hold several collections:

```
Tier 1 · Primitives   1 collection, no modes
                      groups: colors · number · opacity · typography · box-shadow

Tier 2 · Semantic     4 collections, each with its own modes
                      Color        Light · Dark
                      Typography   Arabic · English
                      Responsive   Desktop · Tablet · Mobile
                      Dimension    one mode (Value)
                    + Elevation    effect styles, one set for Light and one for Dark
                                   (Figma effect styles have no modes)
```

In code, each collection is one CSS file, and each mode is one CSS selector or media query (`.dark`, `@media (width < 64rem)`, `:lang(ar)`).

### How a value flows

```
 PRIMITIVES            SEMANTIC                      COMPONENTS
 raw values            meaning + modes               use semantic only

 --colors-brand-700 ──►  --color-bg-brand-solid (Light) ──►  <Button>  bg-brand-solid
 --colors-brand-400 ──►  --color-bg-brand-solid (Dark)
 --number-16        ──►  --spacing-4                    ──►  <Card>    p-4
 --number-14        ──►  --border-radius-xl             ──►  <Card>    rounded-xl
 --font-size-sm     ──►  --font-size-body               ──►  <p>       text-body
 --box-shadow-lg    ──►  --box-shadow-raised            ──►  <Menu>    shadow-raised
```

| Tier | What it holds | Has modes? | Who uses it |
|---|---|---|---|
| **Primitives** | Raw values with no meaning: a color step, a number, a font size | No | Only the semantic tier |
| **Semantic** | Meaning: `--color-bg-brand-solid`, `--color-text-danger`, `--spacing-4`, `--text-body`. Each value aliases a primitive | Yes: Light/Dark, Desktop/Tablet/Mobile, Arabic/English | Components |
| **Components** | Buttons, cards, tables, built from semantic tokens, sorted into atoms, molecules and organisms ([03-components/](03-components/README.md)) | Inherited from the semantic tier | Screens |

A few **component tokens** exist where no semantic token fits: the number plate and the map markers (`components/atoms/`). See [naming](00-rules/naming.md) rule 10. (`--control-*` is a semantic group in Responsive, not a component token.)

---

## 3. Where things live

### Code

```
src/
├── styles/tokens/         same tree as docs/design-system
│   ├── primitives/        Tier 1
│   │   ├── colors.css
│   │   ├── number.css
│   │   ├── opacity.css
│   │   ├── typography.css
│   │   └── box-shadow.css
│   ├── semantic/          Tier 2
│   │   ├── color.css      Light · Dark: bg · text · icon · border · chart
│   │   ├── dimension.css  spacing, border-radius, border-width, icon-size, focus
│   │   ├── responsive.css Desktop · Tablet · Mobile, breakpoints, layouts
│   │   ├── typography.css Arabic · English: text-styles and the tokens they read
│   │   └── elevation.css  Light · Dark: box-shadow by role
│   └── components/        Tier 3 · component tokens, in their component's level
│       └── atoms/
│           ├── map-marker.css
│           └── plate.css
├── app/globals.css        imports the token files
├── components/            Tier 3 · components
│   ├── atoms/             one element or one control
│   ├── molecules/         a few atoms, one job
│   ├── organisms/         a section of a screen
│   ├── providers/         direction.tsx (not a level)
│   └── auth/, fleet/, fuel/ …  product code, by feature
└── stories/
    ├── Introduction.stories.tsx
    ├── foundations/       token pages, same tree
    │   ├── rules/         Naming.stories.tsx (00-rules/naming.md)
    │   ├── primitives/    Primitives.stories.tsx (colors · number · opacity · typography · box-shadow)
    │   ├── semantic/      Color · Dimension · Responsive · Typography · Elevation
    │   ├── component-tokens/  ComponentTokens.stories.tsx (map-marker · plate)
    │   ├── color-table.tsx    the Light/Dark token table shared by Color and Component tokens
    │   ├── Iconography.stories.tsx  + icon-categories.ts (the groups)
    │   └── tokens.ts, generated/   data the pages read
    └── components/        component pages, same tree as src/components
        ├── atoms/         Atoms.stories.tsx (the overview), then <name>.stories.tsx
        ├── molecules/     Molecules.stories.tsx
        ├── organisms/     Organisms.stories.tsx
        └── level-page.tsx the overview page, read from the folders
```

### Docs (this folder)

One folder for the rules, then one folder per tier and one file per collection or group, the same as the table in section 1. Tier 3 adds one folder per atomic level.

```
docs/design-system/
├── README.md              this page: the map
├── iconography.md         generated from code: the icons, by category
├── 00-rules/              apply to every tier
│   ├── naming.md          how tokens are named
│   └── usage.md           how tokens are used and changed
├── 01-primitives/         Tier 1
│   ├── colors.md          generated from code
│   ├── number.md          generated from code
│   ├── opacity.md
│   ├── typography.md      generated from code
│   └── box-shadow.md      generated from code
├── 02-semantic/           Tier 2
│   ├── color.md           generated from code
│   ├── dimension.md       generated from code
│   ├── responsive.md      generated from code
│   ├── typography.md      generated from code
│   └── elevation.md       generated from code
├── 03-components/         Tier 3 · components
│   ├── README.md          the levels, the rule for picking one, every component
│   ├── atoms/
│   │   ├── README.md
│   │   ├── map-marker.md  component tokens, generated from code
│   │   └── plate.md       component tokens, generated from code
│   ├── molecules/
│   │   └── README.md
│   └── organisms/
│       └── README.md
├── guides/                how to work with the system
│   ├── storybook.md       running and writing stories
│   └── figma-sync-colors.js
└── proposals/             changes under review, then the record of why
    ├── 2026-10-primitives.md
    ├── 2026-10-semantic-color.md
    ├── 2026-10-semantic-dimension.md
    ├── 2026-10-spacing-and-border-width.md
    ├── 2026-10-responsive.md
    ├── 2026-10-typography.md
    └── 2026-10-elevation.md
```

**Generated** files are rewritten by `npm run tokens:docs`. Don't edit them by hand; change the CSS and regenerate.

### Every group doc has the same shape

```
# <Group>
<Tier> · Figma: <collection> · Modes: <modes>
<one sentence: what it is>

| Code | Storybook |        where it lives
## Tokens                  the current values, nothing else
## Rules                   a few rules
```

Docs describe **only the current version**. What changed and why lives in the commit history and in `proposals/`.

Brand rationale, contrast and do/don'ts: [../ux/identity.md](../ux/identity.md).

---

## 4. Rules

| File | Covers |
|---|---|
| [00-rules/naming.md](00-rules/naming.md) | The shape of a name (`property / role / emphasis / state`), the allowed words, and 11 rules |
| [00-rules/usage.md](00-rules/usage.md) | How tokens are used (8 rules) and the steps for changing one |

---

## 5. Roadmap

Statuses here stay coarse (Planned · In progress · Done). Day-to-day progress lives in the proposal and its pull request.

| Phase | Tier | Status | Details |
|---|---|---|---|
| Own primitives: number, opacity, typography, color | Primitives | Done | [proposals/2026-10-primitives.md](proposals/2026-10-primitives.md) |
| Token naming rules | All | Done | [00-rules/naming.md](00-rules/naming.md) |
| Storybook grouped by tier (Primitives / Semantic) | All | Done | — |
| Semantic Color, property first | Semantic | Done | [proposals/2026-10-semantic-color.md](proposals/2026-10-semantic-color.md) |
| Semantic Dimension: border-width, icon-size, focus | Semantic | Done | [proposals/2026-10-semantic-dimension.md](proposals/2026-10-semantic-dimension.md) |
| Dimension: 15 spacing steps, 6 radii, thin · medium · thick | Semantic | Done | [proposals/2026-10-spacing-and-border-width.md](proposals/2026-10-spacing-and-border-width.md) |
| Responsive: 4 breakpoints, Tablet mode, max width, 12 · 8 · 4 grid | Semantic | Done | [proposals/2026-10-responsive.md](proposals/2026-10-responsive.md) |
| Typography: 9 text styles, 12px minimum, generated docs | Semantic | Done | [proposals/2026-10-typography.md](proposals/2026-10-typography.md) |
| Elevation: 5 shadow roles (surface · surface-hover · control · raised · modal), Dark drops card shadows | Semantic | Done | [proposals/2026-10-elevation.md](proposals/2026-10-elevation.md) |
| **Motion** (durations, easing), **z-index** | Semantic | Planned | New files `src/styles/tokens/semantic/<name>.css`, each with a doc in `02-semantic/` |
| Components sorted into atoms · molecules · organisms | Components | Done | [03-components/README.md](03-components/README.md) |
| Component stories | Components | Planned | — |

**Parked** (decided to think about later):

| Idea | When |
|---|---|
| Named **size** tokens (`--size-avatar-sm`, `--size-control-sm` …) instead of plain layout numbers (`h-7`, `w-64`) | When we build the components that repeat those sizes: Button, Avatar, Sidebar |
| Whether **focus** keeps its own tokens (`--focus-width`, `--focus-offset`) or the ring uses `--border-width-medium` directly | Kept in Dimension when Elevation was built: the ring is an `outline`, not a shadow. Revisit with the Figma sync, where it becomes an effect style |

---

## 6. Figma

| | |
|---|---|
| **State** | v1.5 (2026-09). Older than the code: Responsive has no Tablet mode, Typography still has the five script modes and the old names, there are no Elevation effect styles, the primitives use `color/*` instead of `colors/*`, and the semantic colors have the old names |
| **Direction** | Code → Figma. Figma never leads |
| **When** | One sync after the primitives and semantic tiers are merged, instead of syncing every small change |
| **Tool** | [`guides/figma-sync-colors.js`](guides/figma-sync-colors.js). Outdated: it writes the old semantic names (`canvas/background`, `primary/default`, `sidebar/*`). It needs a rewrite for the `colors/*` primitives and the `bg` · `text` · `icon` · `border` · `chart` groups before it runs |
