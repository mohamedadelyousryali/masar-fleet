# Naming

Rules · applies to every tier and every collection

How every token is named, in Figma and in code. A name tells you **where the token goes** and **what it means**, in that order.

| Applies to | Checked by |
|---|---|
| Figma variables, CSS variables, Tailwind classes, docs, Storybook | `npm run check:names` (CI), and review: every new word goes through rule 8 |

## The shape

```
category / property / role / emphasis / state
  color  /    bg    / brand /  solid   / hover
```

| Level | Required | What it answers |
|---|---|---|
| **category** | Always | What kind of token? For Color it's the Figma collection (`color`); for the other collections it's the group word (`spacing`, `font-size`, `box-shadow`) |
| **property** | Always | Where does it go? Background, text, icon, border |
| **role** | Always | What does it mean? Surface, brand, danger |
| **emphasis** | Only when the role has more than one strength | How loud? |
| **state** | Only when it's needed | Which interaction? |

| Figma (collection › name) | CSS variable | Tailwind class |
|---|---|---|
| Color › `bg/brand/solid/hover` | `--color-bg-brand-solid-hover` | `bg-brand-solid-hover` |
| Color › `text/secondary` | `--color-text-secondary` | `text-secondary` |
| Color › `icon/brand` | `--color-icon-brand` | `icon-brand` |
| Color › `border/focus` | `--color-border-focus` | `border-focus` |

In Figma, Color's category is the collection, so the variable's name starts at the property. The code has no collections, so the category is written into the CSS variable. Each Figma variable's code syntax is set to its CSS variable, so Dev Mode shows the same name.

The category also keeps tokens apart where the property word repeats: `--color-text-secondary` is a color, `--text-body` is a text style.

Primitive colors use the plural, `--colors-<hue>-<step>` (`--colors-brand-700`; Figma Primitives › `colors/brand/700`), so a primitive and a semantic color never share a prefix.

Behind the scenes, `semantic/color.css` connects each token to Tailwind's namespace for its property (`--background-color-*`, `--text-color-*`, `--border-color-*`) and to Masar's `icon-*` utility. That connection makes each token work **only** on its own property: `bg-surface` exists, `text-surface` doesn't.

Scale tokens have a shorter shape, `category / step`: `spacing/4`, `border-radius/md`, `opacity/50`. The step is written the same in Figma and CSS: `spacing/1_5` = `--spacing-1_5` (a CSS name can't hold a `.`).

**A group is named after its token word**, everywhere: the `###` in the doc, the Storybook page, the Figma group. `--spacing-*` is `spacing`, `--icon-size-*` is `icon-size`. `npm run check:names` fails when a token sits under a group whose word it doesn't carry. One exception: `text-styles`, whose tokens are `--text-<style>` so the class reads `text-heading`; in Figma they are text styles named `text/heading`.

**Typography tokens are named after the CSS property they set**, the same words as Figma's text panel. Primitives add the step, semantic tokens add the style: `--font-size-2xl` → `--font-size-heading`, like `--colors-brand-700` → `--color-bg-brand-solid`.

| Group | Primitive | Semantic | Class |
|---|---|---|---|
| `text-styles` | — | `--text-heading` (reads the four below) | `text-heading` |
| `font-family` | `--font-family-sans` | — | `font-sans` |
| `font-size` | `--font-size-2xl` | `--font-size-heading` | `text-2xl` (blocked in the app by `check:scales`) |
| `line-height` | `--line-height-2xl` (overrides: `--line-height-tight` …) | `--line-height-heading` | `leading-tight` |
| `font-weight` | `--font-weight-semibold` | `--font-weight-heading` | `font-semibold` |
| `letter-spacing` | `--letter-spacing-tight` | `--letter-spacing-heading` | `tracking-tight` |

Components use the text style class. The semantic tokens make no classes of their own; a language mode points them at other primitives. The primitive classes (`text-sm`, `font-sans`, `font-semibold`, `leading-tight`, `tracking-wide`) keep Tailwind's short words: a block at the end of `primitives/typography.css` points them at the tokens and adds no tokens of its own.

## Words

Each level has a closed list. A word that isn't here isn't used.

### property

| Word | Means | Connected to |
|---|---|---|
| `bg` | Background fill | `--background-color-*` |
| `text` | Text color | `--text-color-*` |
| `icon` | Icon color. Masar's own `icon-*` utility (semantic/color.css): it sets `color`, which lucide icons draw with (`currentColor`) | `--icon-color-*` |
| `border` | Borders, dividers and the focus ring | `--border-color-*` (+ `--divide-color-*`, `--ring-color-*` where needed) |
| `chart` | Data marks: fill, stroke and legend dots | `--color-*` (not scoped, used on every property) |

Icons need 3:1, not 4.5:1, so `icon/*` can use a lighter step than `text/*` for the same role.

### role

| Group | Words | Used with |
|---|---|---|
| **Surfaces** | `sunken` · `page` · `surface` · `raised` · `inverse` · `overlay` | `bg` |
| **Elevation** | `surface` · `raised` (the same surfaces) · `control` (a small control lifted off its surface) · `modal` (dialogs and sheets) | `box-shadow` |
| **Hierarchy** | `default` · `secondary` · `tertiary` · `placeholder` · `disabled` | `text` · `icon` (no `placeholder`) |
| **Lines** | `default` · `subtle` · `strong` · `focus` | `border` |
| **Brand** | `brand` | `bg` · `text` · `icon` · `border` |
| **Status** | `success` · `warning` · `danger` · `info` · `neutral` | `bg` · `text` · `icon` · `border` |
| **On a fill** | `on-<role>`: `on-brand` · `on-success` · `on-warning` · `on-danger` · `on-info` · `on-neutral` · `on-inverse` | `text` |

Surfaces go from lowest to highest: `sunken` (below the page) → `page` → `surface` (cards, panels) → `raised` (menus, popovers, dialogs). `inverse` is the dark-on-light flip (tooltips). `overlay` is the see-through layer behind dialogs.

### emphasis

| Word | Means |
|---|---|
| `solid` | The full color. Text on it uses `on-<role>` |
| `subtle` | A light tint of the color. Text on it uses `text/<role>` |

### state

| Word | Means |
|---|---|
| `hover` | Under the pointer |
| `pressed` | While pressed (add only when it differs from `hover`) |

Disabled has its own tokens, not an opacity: `text/disabled`, `icon/disabled` and `bg/sunken` (see [components](components.md) §3). Focus is not a color state: it's `border/focus` on the ring.

## Rules

| # | Rule | ✓ | ✗ |
|---|---|---|---|
| 1 | **The name says how it's used, not what it looks like** | `text/secondary` | `text/gray-600` |
| 2 | **No component names in the semantic tier** | `bg/raised` | `bg/popover` · `sidebar-accent` |
| 3 | **A mode changes the value, never the name** | `bg/surface` in Light and Dark | `bg/surface-dark` |
| 4 | **One word, one meaning** | `brand` is the brand, `default` is the normal one | `primary` meaning both |
| 5 | **Text on a solid fill starts with `on-`** | `text/on-brand` · `text/on-warning` | `primary-foreground` |
| 6 | **No abbreviations**, except `bg` | `border` · `secondary` | `brdr` · `sec` · `fg` |
| 7 | **Code = Figma**: the category, then the path, with `/` written as `-`. For Color the category is the collection (`color`); elsewhere it is the group word | Color › `bg/brand/solid` = `--color-bg-brand-solid` · Typography › `font-size/heading` = `--font-size-heading` | A different name in each place |
| 8 | **A new word goes into this file first**, with what it means | — | A word that appears in one token only |
| 9 | **The resting state has no word** | `bg/brand/solid` + `bg/brand/solid/hover` | `bg/brand/solid/default` |
| 10 | **Component tokens are the exception.** Only when no semantic token covers the value. They live in `components/<level>/` (the atomic level of their component) and start with the component name | `--plate-bg` in `components/atoms/plate.css` | `--plate-bg` in `semantic/color.css` |
| 11 | **Lowercase, words joined by `-`** inside one level | `on-brand` | `onBrand` · `On_Brand` |

## Checking a name

Read it back as a sentence. `bg/danger/subtle/hover` reads "the background, for danger, the light version, under the pointer". If the sentence needs a word that isn't in the lists above, the name is wrong or the list needs a new word (rule 8).
