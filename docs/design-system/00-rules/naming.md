# Naming

Rules · applies to every tier and every collection

How every token is named, in Figma and in code. A name tells you **where the token goes** and **what it means**, in that order.

| Applies to | Checked by |
|---|---|
| Figma variables, CSS variables, Tailwind classes, docs, Storybook | Review. Every new word goes through rule 8 |

## The shape

```
property / role / emphasis / state
   bg    / brand /  solid   / hover
```

| Level | Required | What it answers |
|---|---|---|
| **property** | Always | Where does it go? Background, text, border |
| **role** | Always | What does it mean? Surface, brand, danger |
| **emphasis** | Only when the role has more than one strength | How loud? |
| **state** | Only when it's needed | Which interaction? |

| Figma | CSS variable | Tailwind class |
|---|---|---|
| `bg/brand/solid/hover` | `--bg-brand-solid-hover` | `bg-brand-solid-hover` |
| `text/secondary` | `--text-secondary` | `text-secondary` |
| `icon/brand` | `--icon-brand` | `icon-brand` |
| `border/focus` | `--border-focus` | `border-focus` |

The CSS variable is the Figma path with `/` written as `-`, the same name Figma Dev Mode shows. The collection (Color) isn't part of the name: it's the folder the token sits in.

Behind the scenes, `color.css` connects each token to Tailwind's namespace for its property (`--background-color-*`, `--text-color-*`, `--border-color-*`) and to Masar's `icon-*` utility. That connection makes each token work **only** on its own property: `bg-surface` exists, `text-surface` doesn't.

Scale tokens have a shorter shape, `property / step`: `space/4`, `radius/md`, `opacity/50`.

## Words

Each level has a closed list. A word that isn't here isn't used.

### property

| Word | Means | Connected to |
|---|---|---|
| `bg` | Background fill | `--background-color-*` |
| `text` | Text color | `--text-color-*` |
| `icon` | Icon color. Masar's own `icon-*` utility (color.css): it sets `color`, which lucide icons draw with (`currentColor`) | `--icon-color-*` |
| `border` | Borders, dividers and the focus ring | `--border-color-*` (+ `--divide-color-*`, `--ring-color-*` where needed) |
| `chart` | Data marks: fill, stroke and legend dots | `--color-*` (not scoped, used on every property) |

Icons need 3:1, not 4.5:1, so `icon/*` can use a lighter step than `text/*` for the same role.

### role

| Group | Words | Used with |
|---|---|---|
| **Surfaces** | `sunken` · `page` · `surface` · `raised` · `inverse` · `overlay` | `bg` |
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

Disabled is not a color state: disabled controls use `opacity/50`. Focus is not a color state: it's `border/focus` on the ring.

## Rules

| # | Rule | ✓ | ✗ |
|---|---|---|---|
| 1 | **The name says how it's used, not what it looks like** | `text/secondary` | `text/gray-600` |
| 2 | **No component names in the semantic tier** | `bg/raised` | `bg/popover` · `sidebar-accent` |
| 3 | **A mode changes the value, never the name** | `bg/surface` in Light and Dark | `bg/surface-dark` |
| 4 | **One word, one meaning** | `brand` is the brand, `default` is the normal one | `primary` meaning both |
| 5 | **Text on a solid fill starts with `on-`** | `text/on-brand` · `text/on-warning` | `primary-foreground` |
| 6 | **No abbreviations**, except `bg` | `border` · `secondary` | `brdr` · `sec` · `fg` |
| 7 | **Code = Figma**, with `/` written as `-` | `bg/brand/solid` = `bg-brand-solid` | A different name in each place |
| 8 | **A new word goes into this file first**, with what it means | — | A word that appears in one token only |
| 9 | **The resting state has no word** | `bg/brand/solid` + `bg/brand/solid/hover` | `bg/brand/solid/default` |
| 10 | **Component tokens are the exception.** Only when 3 or more components share a value that no semantic token covers. They live in the component tier and start with the component name | `plate/bg` in the component tier | `--plate-bg` in `color.css` |
| 11 | **Lowercase, words joined by `-`** inside one level | `on-brand` | `onBrand` · `On_Brand` |

## Checking a name

Read it back as a sentence. `bg/danger/subtle/hover` reads "the background, for danger, the light version, under the pointer". If the sentence needs a word that isn't in the lists above, the name is wrong or the list needs a new word (rule 8).
