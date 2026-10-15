# Masar Design System

The design system for Masar's office and driver apps: tokens, components and the rules that tie them together.

| | |
|---|---|
| **Source of truth** | The code: `src/styles/tokens/*.css` |
| **See it live** | Storybook: `npm run storybook` → http://localhost:6006 |
| **Figma** | [Masar Design System](https://www.figma.com/design/MxGb4AJrLqp2iw87yhY3Yt). Out of date (v1.5, 2026-09); synced from code once the primitives and semantic tiers are done |

**Contents:** [1. One structure](#1-one-structure-everywhere) · [2. Tiers](#2-the-three-tiers) · [3. Where things live](#3-where-things-live) · [4. Rules](#4-rules) · [5. Changing a token](#5-changing-a-token) · [6. Roadmap](#6-roadmap) · [7. Figma](#7-figma)

---

## 1. One structure, everywhere

The system has **one structure**. Figma, the code, Storybook and these docs all use the same tiers, groups and names. If you know where a token lives in one place, you know where it lives in all of them.

| Tier | Collection › group | Figma | Code | Storybook | Doc |
|---|---|---|---|---|---|
| **Primitives** | Primitives › Color | Primitives › `color/*` | `primitives.css` | Foundations › Primitives › Colors | [01-primitives/color.md](01-primitives/color.md) |
| | Primitives › Number | Primitives › `number/*` | `primitives.css` | Foundations › Primitives › Number | [01-primitives/number.md](01-primitives/number.md) |
| | Primitives › Opacity | Primitives › `opacity/*` | `primitives.css` | Foundations › Primitives › Opacity | [01-primitives/opacity.md](01-primitives/opacity.md) |
| | Primitives › Typography | Primitives › `font/*` | `primitives.css` | Foundations › Primitives › Typography | [01-primitives/typography.md](01-primitives/typography.md) |
| **Semantic** | Color | Color *(Light · Dark)* | `color.css` | Foundations › Semantic › Color | [02-semantic/color.md](02-semantic/color.md) |
| | Dimension | Dimension | `dimension.css` | Foundations › Semantic › Dimension | [02-semantic/dimension.md](02-semantic/dimension.md) |
| | Responsive | Responsive *(Desktop · Mobile)* | `responsive.css` | Foundations › Semantic › Responsive | [02-semantic/responsive.md](02-semantic/responsive.md) |
| | Typography | Typography *(one mode per script)* | `typography.css` | Foundations › Semantic › Typography | [02-semantic/typography.md](02-semantic/typography.md) |
| | Elevation | Effect styles | *planned* | — | — |
| **Components** | Atoms · Molecules · Organisms | Pages 10–59 | `src/components/` | *planned* | — |
| *(foundation page)* | Iconography | Page 07 | `lucide-react` | Foundations › Iconography | — |

**Known gaps** (to close as we go):

- Elevation (shadows and the focus ring) isn't in code yet.
- Figma has `icon/*`, `layout/*`, `border-width/*` and `focus/*` tokens with no CSS variable yet. Components use the matching classes directly (`size-4`, `border-2`, `ring-3`).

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
                      groups: color · number · opacity · font

Tier 2 · Semantic     4 collections, each with its own modes
                      Color        Light · Dark
                      Typography   Arabic · Latin · Urdu · Hindi · Bengali
                      Responsive   Desktop · Mobile
                      Dimension    one mode (Value)
```

In code, each collection is one CSS file, and each mode is one CSS selector or media query (`.dark`, `@media (width < 64rem)`, `:lang(ur)`).

### How a value flows

```
 PRIMITIVES            SEMANTIC                      COMPONENTS
 raw values            meaning + modes               use semantic only

 color/brand/700  ──►  primary  (Light)         ──►  <Button>  bg-primary
 color/brand/400  ──►  primary  (Dark)
 number/16        ──►  space/4                  ──►  <Card>    p-4
 number/14        ──►  radius/xl                ──►  <Card>    rounded-xl
```

| Tier | What it holds | Has modes? | Who uses it |
|---|---|---|---|
| **Primitives** | Raw values with no meaning: a color step, a number, a font size | No | Only the semantic tier |
| **Semantic** | Meaning: `primary`, `danger`, `space/4`, `Body/Default`. Each value aliases a primitive | Yes: Light/Dark, Desktop/Mobile, one per script | Components |
| **Components** | Buttons, cards, tables, built from semantic tokens | Inherited from the semantic tier | Screens |

A few **component tokens** exist where no semantic token fits: `--control-*` (responsive.css) and `--map-marker-*` (color.css). See rule 6.

---

## 3. Where things live

### Code

```
src/
├── styles/tokens/
│   ├── primitives.css     Tier 1 · color, number, opacity, typography
│   ├── color.css          Tier 2 · Color (Light · Dark)
│   ├── dimension.css      Tier 2 · Dimension (spacing, radius)
│   ├── responsive.css     Tier 2 · Responsive (Desktop · Mobile)
│   └── typography.css     Tier 2 · Typography (script modes)
├── app/globals.css        imports the token files, maps them to Tailwind utilities
├── components/            Tier 3 · components
└── stories/foundations/   Storybook pages, one per group
```

### Docs (this folder)

One folder per tier, one file per group, the same as the table in section 1.

```
docs/design-system/
├── README.md              this page
├── 01-primitives/         Tier 1
│   ├── color.md           generated from code
│   ├── number.md
│   ├── opacity.md
│   └── typography.md
├── 02-semantic/           Tier 2
│   ├── color.md           generated from code
│   ├── dimension.md
│   ├── responsive.md      generated from code
│   └── typography.md
├── guides/                how to work with the system
│   ├── storybook.md       running and writing stories
│   └── figma-sync-colors.js
└── proposals/             changes under review
    └── 2026-10-primitives.md
```

**Generated** files are rewritten by `npm run tokens:docs`. Don't edit them by hand; change the CSS and regenerate.

### Every group doc has the same shape

```
# <Group>
<Tier> · Figma: <collection › group> · Modes: <modes>
<one sentence: what it is>

| Code | Storybook |        where it lives
## Tokens                  the current values, nothing else
## Rules                   2–4 rules
```

Docs describe **only the current version**. What changed and why lives in the commit history and in `proposals/`.

Brand rationale, contrast and do/don'ts: [../ux/identity.md](../ux/identity.md).

---

## 4. Rules

| # | Rule | Example |
|---|---|---|
| 1 | **One name per meaning, the same in every place.** | Figma `status/danger/subtle` = CSS `--danger-subtle` = class `bg-danger-subtle` |
| 2 | **Semantic aliases primitives.** No raw value outside the primitives. Need a new shade or size? Add it to the primitives first, then alias it. | `--primary: var(--color-brand-700)`, never `--primary: #10687f` |
| 3 | **Components use semantic tokens only.** Primitive classes (`bg-brand-700`) are only for brand art (logo, landing page). | `bg-primary`, not `bg-brand-700` |
| 4 | **Scales are closed.** A value that isn't in the scale has no class, and `npm run check:scales` (in CI) fails on hand-typed values. | `p-4` works; `p-13`, `rounded-3xl` and `text-[13px]` don't |
| 5 | **Modes switch values, never components.** Components don't check the theme, screen width or language. | Dark = `.dark`, Mobile = `@media (width < 64rem)`, Urdu = `:lang(ur)` |
| 6 | **Component tokens are the exception.** Add one only if several components share the value, or it changes per mode, or it must stay fixed across themes. Never copy a semantic token 1:1 (`--button-bg`). | `--control-height` (changes per screen width) |
| 7 | **Status colors come in four parts** for `success`, `warning`, `danger`, `info` and `neutral`. | `danger` fill · `danger-foreground` text on the fill · `danger-subtle` tint · `danger-subtle-foreground` text on the tint |
| 8 | **Every text and UI pair passes WCAG AA**, in Light and Dark: 4.5:1 for text, 3:1 for icons and UI. `npm run tokens:json` measures every pair. | `muted-foreground` on `muted`: 6.67:1 |

---

## 5. Changing a token

1. **Propose it** in `proposals/` when it changes more than one value (what, why, what you'll see change).
2. **Edit the CSS** in `src/styles/tokens/`.
3. **Fix the components** that used a removed value.
4. **Regenerate and check**: `npm run tokens:docs`, then `npm run tokens:json` (reports any pair below AA), then `npm run check:scales`.
5. **Review in Storybook** before committing.
6. **Update the docs** for the group in the same commit.
7. **Update this README only if the structure changed**: a new collection or group, a new or changed rule, or a whole phase finished. Values never go in the README.
8. **Figma** follows later (section 7).

---

## 6. Roadmap

Statuses here stay coarse (Planned · In progress · Done). Day-to-day progress lives in the proposal and its pull request.

| Phase | Tier | Status | Details |
|---|---|---|---|
| Own primitives: number, opacity, typography, color | Primitives | Done | [proposals/2026-10-primitives.md](proposals/2026-10-primitives.md) |
| Text styles, color roles, **Elevation** (shadows + focus ring) | Semantic | Planned | — |
| **Motion** (durations, easing), **z-index** | Semantic | Planned | New files `src/styles/tokens/<name>.css` |
| Storybook grouped by tier (Primitives / Semantic) | All | Planned | — |
| Component stories | Components | Planned | — |

---

## 7. Figma

| | |
|---|---|
| **State** | v1.5 (2026-09). Older than the code: still has the "Responsive" collection, multiplied radius and the old color names |
| **Direction** | Code → Figma. Figma never leads |
| **When** | One sync after the primitives and semantic tiers are merged, instead of syncing every small change |
| **Tool** | [`guides/figma-sync-colors.js`](guides/figma-sync-colors.js). Outdated, so it must be updated to the current names before it runs (`status/ok` → `status/success`, `color/teal` → `color/brand`, plus the new hues) |
