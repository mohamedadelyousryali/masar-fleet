# Proposal: semantic Color, property first

| | |
|---|---|
| **Status** | Done. Built on `ds/semantic`; [02-semantic/color.md](../02-semantic/color.md) describes the result |
| **Branch** | `ds/semantic` |
| **Tier** | 02 · Semantic › Color *(Light · Dark)* |
| **Rules** | [00-rules/naming.md](../00-rules/naming.md) |

---

## In one minute

Today's Color names come from shadcn. They're named by **role** (`primary`, `muted`, `accent`), and 13 of them are named after **components** (`card`, `popover`, `sidebar-*`). The name doesn't tell you where a token goes: `muted` is a background, `muted-foreground` is text, and `text-muted` works too, by mistake.

This proposal renames every token to the [naming rules](../00-rules/naming.md): **property first**, then role, then emphasis and state.

| | Today | After |
|---|---|---|
| Shape | `primary` · `primary-foreground` · `muted` | `bg/brand/solid` · `text/on-brand` · `bg/neutral/subtle` |
| Groups | One list of 76 | `bg` 19 · `text` 17 · `border` 8 · `chart` 6 = **50** |
| Component names | 13 (`card`, `popover`, `sidebar-*`, `input` …) | 0 |
| Component tokens | `plate-*`, `map-marker-*` inside `color.css` | Moved to the component tier |
| Wrong property possible | `text-muted`, `bg-muted-foreground` | No: `bg-*` tokens only exist on `bg-` |

**The colors don't change.** Every new token keeps the Light and Dark values of the token it replaces. The few one-step changes are listed in [Visible changes](#visible-changes).

---

## bg · 19

| New (Figma) | Class | Replaces | Light | Dark | Used for |
|---|---|---|---|---|---|
| `bg/sunken` | `bg-sunken` | `sidebar` | neutral-100 | neutral-950 | Below the page: the sidebar |
| `bg/sunken/hover` | `bg-sunken-hover` | `sidebar-accent` | neutral-200 | neutral-900 | Hovered and active sidebar item |
| `bg/page` | `bg-page` | `canvas` | neutral-25 | neutral-925 | The page backdrop |
| `bg/surface` | `bg-surface` | `background` · `card` | white | neutral-900 | Cards, panels, main content, inputs |
| `bg/surface/hover` | `bg-surface-hover` | `accent` · `secondary` | neutral-100 | neutral-850 | Hovered row or menu item, secondary button |
| `bg/raised` | `bg-raised` | `popover` | white | neutral-875 | Menus, popovers, dialogs |
| `bg/brand/solid` | `bg-brand-solid` | `primary` | brand-700 | brand-400 | Primary button, checked control |
| `bg/brand/solid/hover` | `bg-brand-solid-hover` | `primary-hover` | brand-800 | brand-300 | Primary button under the pointer |
| `bg/brand/subtle` | `bg-brand-subtle` | `brand-subtle` | brand-100 | brand-950 | Selected row, active filter |
| `bg/success/solid` | `bg-success-solid` | `success` | green-700 | green-400 | Success badge, dot |
| `bg/success/subtle` | `bg-success-subtle` | `success-subtle` | green-100 | green-950 | Success banner, tint |
| `bg/warning/solid` | `bg-warning-solid` | `warning` | amber-300 | amber-300 | Warning badge, dot |
| `bg/warning/subtle` | `bg-warning-subtle` | `warning-subtle` | amber-50 | amber-950 | Warning banner, tint |
| `bg/danger/solid` | `bg-danger-solid` | `danger` · `destructive` | red-600 | red-400 | Destructive button, danger badge |
| `bg/danger/subtle` | `bg-danger-subtle` | `danger-subtle` | red-100 | red-950 | Error banner, tint |
| `bg/info/solid` | `bg-info-solid` | `info` | blue-600 | blue-400 | Info badge, dot |
| `bg/info/subtle` | `bg-info-subtle` | `info-subtle` | blue-100 | blue-950 | Info banner, tint |
| `bg/neutral/solid` | `bg-neutral-solid` | `neutral` | neutral-500 | neutral-400 | Inactive or stopped badge, dot |
| `bg/neutral/subtle` | `bg-neutral-subtle` | `muted` · `neutral-subtle` | neutral-50 | neutral-875 | Table heads, skeletons, tags, inset areas |

Surfaces from lowest to highest: `sunken` → `page` → `surface` → `raised`. Each step is one shade apart in both modes.

## text · 17

| New (Figma) | Class | Replaces | Light | Dark | Used for |
|---|---|---|---|---|---|
| `text/default` | `text-default` | `foreground` · `card-foreground` · `popover-foreground` · `accent-foreground` · `secondary-foreground` · `sidebar-foreground` · `sidebar-accent-foreground` | neutral-925 | neutral-100 | Body text, headings |
| `text/secondary` | `text-secondary` | `foreground-secondary` | neutral-700 | neutral-300 | Table cells, secondary text |
| `text/tertiary` | `text-tertiary` | `muted-foreground` · `neutral-subtle-foreground` | neutral-600 | neutral-400 | Captions, labels, meta |
| `text/placeholder` | `placeholder:text-placeholder` | `foreground-faint` | neutral-500 | neutral-400 | Input placeholder |
| `text/disabled` | `text-disabled` | `foreground-faint` | neutral-500 | neutral-400 | Disabled text. Never body text |
| `text/brand` | `text-brand` | `brand-text` · `brand-subtle-foreground` · `primary` as text | brand-700 | brand-300 | Links, brand icons, text on `bg/brand/subtle` |
| `text/on-brand` | `text-on-brand` | `primary-foreground` · `sidebar-primary-foreground` | brand-25 | brand-950 | Text on `bg/brand/solid` |
| `text/success` | `text-success` | `success-subtle-foreground` · `success` as text | green-800 | green-300 | Success text, text on `bg/success/subtle` |
| `text/on-success` | `text-on-success` | `success-foreground` | green-25 | green-950 | Text on `bg/success/solid` |
| `text/warning` | `text-warning` | `warning-text` · `warning-subtle-foreground` | amber-700 | amber-300 | Warning text, text on `bg/warning/subtle` |
| `text/on-warning` | `text-on-warning` | `warning-foreground` | amber-950 | amber-950 | Text on `bg/warning/solid` |
| `text/danger` | `text-danger` | `danger-subtle-foreground` · `danger` / `destructive` as text | red-700 | red-300 | Error text, text on `bg/danger/subtle` |
| `text/on-danger` | `text-on-danger` | `danger-foreground` · `destructive-foreground` | red-25 | red-950 | Text on `bg/danger/solid` |
| `text/info` | `text-info` | `info-subtle-foreground` · `info` as text | blue-700 | blue-300 | Info text, text on `bg/info/subtle` |
| `text/on-info` | `text-on-info` | `info-foreground` | blue-25 | blue-950 | Text on `bg/info/solid` |
| `text/neutral` | `text-neutral` | `neutral` as text | neutral-600 | neutral-400 | Inactive status text, text on `bg/neutral/subtle` |
| `text/on-neutral` | `text-on-neutral` | `neutral-foreground` | white | neutral-925 | Text on `bg/neutral/solid` |

Icons use these too (`currentColor`), so there is no `icon` group.

## border · 8

| New (Figma) | Class | Replaces | Light | Dark | Used for |
|---|---|---|---|---|---|
| `border/default` | `border-default` | `border` · `input` · `sidebar-border` | neutral-200 | neutral-800 | Cards, inputs, dividers |
| `border/subtle` | `border-subtle` | `border-subtle` | neutral-100 | neutral-850 | Row dividers inside a card |
| `border/strong` | `border-strong` | `border-strong` | neutral-300 | neutral-700 | Control edge under the pointer |
| `border/focus` | `ring-focus` · `border-focus` | `ring` · `sidebar-ring` | brand-600 | brand-400 | Focus ring |
| `border/brand` | `border-brand` | `primary` as border | brand-700 | brand-400 | Selected card, active tab |
| `border/success` | `border-success` | `success` as border | green-700 | green-400 | Success outline |
| `border/warning` | `border-warning` | `warning` as border | amber-300 | amber-300 | Warning outline |
| `border/danger` | `border-danger` | `danger` / `destructive` as border | red-600 | red-400 | Invalid input, danger outline |

## chart · 6

Unchanged: `chart/1` … `chart/6`. They stay on `--color-chart-*` because charts use them as fill, stroke and background.

## Moved to the component tier · 13

| Today | After | Why |
|---|---|---|
| `plate-bg` · `plate-fg` · `plate-border` · `plate-divider` | `plate/bg` · `plate/text` · `plate/border` · `plate/divider` | Only the number plate uses them |
| `map-marker-*` (9) | `map-marker/*` | Only map markers use them, and they stay the same in both modes |

They move to a new `src/styles/tokens/components.css`, which aliases semantic and primitive tokens.

---

## Visible changes

Only text that used a **fill** token as text color changes. It moves to the matching `text/*` token, which is one step stronger and has more contrast.

| Where | Light | Dark |
|---|---|---|
| `text-primary` → `text-brand` | same (brand-700) | brand-400 → brand-300 |
| `text-success` → `text-success` | green-700 → green-800 | green-400 → green-300 |
| `text-danger` / `text-destructive` → `text-danger` | red-600 → red-700 | red-400 → red-300 |
| `text-info` → `text-info` | blue-600 → blue-700 | blue-400 → blue-300 |
| `text-warning-text` → `text-warning` | amber-600 → amber-700 | same (amber-300) |
| `text-brand-subtle-foreground` (1 use) → `text-brand` | brand-800 → brand-700 | brand-200 → brand-300 |

---

## Decisions needed

| # | Question | Proposal |
|---|---|---|
| 1 | Figma: can a variable `bg/brand/solid` sit next to a group `bg/brand/solid/` (naming rule 9)? | Check during the Figma sync. If not, add `/default` in both places |
| 2 | The main content uses `background` (white) and `canvas` is used twice. Which one is the page? | `canvas` → `bg/page`, `background` → `bg/surface`, as in the table. Review the app shell in Storybook |
| 3 | The secondary button rests on `bg/surface/hover`. Its own token? | No new token until a second component needs it |
| 4 | Dialogs and sheets use raw `bg-black/20` and `bg-black/10` for the backdrop | Add `bg/overlay`. It needs a black-with-alpha primitive first, so it comes in its own commit |
| 5 | `text/placeholder` and `text/disabled` have the same value | Keep both: two meanings, two names (naming rule 4) |
| 6 | `text/neutral` has the same value as `text/tertiary` | Keep it so every status has the same set: `bg` solid + subtle, `text`, `text/on-`, and `border` where used |

---

## How it gets built

One commit on `ds/semantic`, after this file is reviewed:

1. **`color.css`** is rewritten in the new shape, in Tailwind's property namespaces:
   - `--background-color-*` gives `bg-*`
   - `--text-color-*` gives `text-*`
   - `--border-color-*` gives `border-*`
   - The border tokens are also exposed as `--divide-color-*` and `--ring-color-*`, because `divide-` and `ring-` don't read `--border-color-*`.
2. **Codemod**: a script renames about 1,700 class usages in about 140 files (`bg-primary` → `bg-brand-solid`, …). Every rename comes from the tables above, never by hand.
3. **`components.css`** gets the plate and map marker tokens.
4. **Contrast pairs** are renamed and re-measured. Every pair must still pass AA.
5. **Storybook › Semantic › Color** becomes one page per group: Background · Text · Border · Chart · Contrast.
6. **`02-semantic/color.md`** is regenerated with one section per group.

**What this costs:** components added later from shadcn come with shadcn names (`bg-primary`). Each one is renamed with the same codemod when it's added.

## Decided while building

| Topic | Decision |
|---|---|
| **Icons** | An `icon` group is kept (10 tokens, `--icon-color-*`, class `icon-*` through a Masar utility, so icon tokens don't sit under `text-`). Icons need 3:1, so each icon token keeps the value the icon had before: icons didn't change color |
| **#2 Page** | `canvas` is the page: the office layout paints the main area with it. So `canvas` → `bg/page` and `background`/`card` → `bg/surface`, as proposed |
| **#4 Overlay** | `bg/overlay` = `neutral-950` at `opacity/20` (Light) and `opacity/40` (Dark), built with `color-mix()` from two primitives, so no new primitive was needed. Dialogs and sheets use it instead of `bg-black/20` and `bg-black/10` |
| **Tooltip** | `bg/inverse` + `text/on-inverse` replace `bg-foreground` + `text-background` |
| **Cross uses** | A token used on another property is written out, e.g. `border-(--color-bg-surface)` for a ring that matches the card (also `ring-(--color-bg-*)`, `fill-(--color-bg-*)`) |
| **Totals** | bg 21 · text 18 · icon 10 · border 8 · chart 6 = **63**, plus 13 component tokens |
| **Check** | Every element's colors on 14 app pages, Light and Dark, were compared before and after. Only text colors moved, one step, as listed in [Visible changes](#visible-changes). No background or border changed |

## What happens to this file

Once it's built, the status here becomes **Done**, and `02-semantic/color.md` describes the result. This file stays as the record of why.
