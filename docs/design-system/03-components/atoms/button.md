# button

Components · Atom

Runs an action: save, send, open, delete. `variant` says how loud it is, `tone` says what it means.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/atoms/button.tsx`](../../../../src/components/atoms/button.tsx) | Components › Atoms › button | Button (22:866), Icon Button (24:74), Driver Action Button (84:2829): not yet on this API | Beta |

## When to use

- **An action on this screen:** save a form, send a message, assign a vehicle, open a sheet or a menu.
- **The driver app's main action:** Start trip, Delivered, Arrived, at `size="xl"` and full width.
- **A toolbar or row action without a label:** `iconOnly` with an `aria-label`.

## When not to use

| Instead of a button | Use |
|---|---|
| Going to another page | A `<Link>` with `buttonVariants(…)` (it looks the same, it is a link) |
| One choice out of a few (Yes/No, a reason tile, a category) | A choice chip or radio (not built yet), with `aria-pressed` / `role="radio"` |
| Filtering a list | `filter-chip` |
| Switching between views on one page | `segmented` or tabs |
| A keypad key, a list row, a tab | Their own components: they don't look like buttons |
| The driver's SOS button and the safety-check answers | `SosButton` and the safety-check overlay (their own Figma atoms, on a danger screen) |

## Anatomy

```
╭───────────────────────────────╮
│  [◎]   Label text   [→]        │   ← container: fill, border, radius
╰───────────────────────────────╯
   ▲        ▲          ▲
leading   label     trailing      (leading = right side in Arabic)
icon                 icon
loading: the spinner takes the leading icon's place, or sits over the label
```

| Part | What it is | Token |
|---|---|---|
| Container | The `<button>` (Base UI Button) | Background, border and radius from the variant, tone and size (below) |
| Leading icon | `leadingIcon`: before the label | Size from the size; color `currentColor` (the text token) |
| Label | `children`, wrapped in `data-slot="button-label"` | Text style from the size; color from the variant and tone |
| Trailing icon | `trailingIcon`: after the label | As the leading icon |
| Spinner | The `spinner` atom, `decorative`, shown while `loading` | `currentColor`, sized like the icons |
| Touch area | An invisible `::before` on `xs` and `sm` | `--control-touch-target` |

## Variants and tones

Not every pair exists. The first tone of each variant is its default, so `<Button>` is solid/brand and `<Button variant="outline">` is outline/neutral. A tone the variant doesn't have falls back to the default.

| Variant | Tone | Use it for |
|---|---|---|
| `solid` | `brand` (default) | The main action on a screen. One per view |
| `solid` | `danger` | Confirming something that can't be undone, inside a dialog |
| `solid` | `success` | The driver's confirm actions: Delivered, Collected |
| `subtle` | `neutral` (default) | A second action next to the main one; the selected one of a few toggles |
| `subtle` | `danger` | Delete or cancel inside a row, a form or a dialog |
| `outline` | `neutral` | Everyday actions: export, edit, add a file, Couldn't deliver |
| `ghost` | `neutral` | Toolbars, close, Cancel next to Save, row actions |
| `link` | `brand` | An action inside a sentence |

| Variant | Background | Text | Border |
|---|---|---|---|
| solid/brand | `--color-bg-brand-solid` | `--color-text-on-brand` | — |
| solid/danger | `--color-bg-danger-solid` | `--color-text-on-danger` | — |
| solid/success | `--color-bg-success-solid` | `--color-text-on-success` | — |
| subtle/neutral | `--color-bg-surface-hover` | `--color-text-default` | — |
| subtle/danger | `--color-bg-danger-subtle` | `--color-text-danger` | — |
| outline/neutral | `--color-bg-surface` | `--color-text-default` | `--color-border-default` |
| ghost/neutral | — | `--color-text-default` | — |
| link/brand | — | `--color-text-brand` | — |

## Sizes

| Size | Height | Padding | Icon | Text style | Use it for |
|---|---|---|---|---|---|
| `xs` | 24 (`h-6`) | `--spacing-2` | `--icon-size-xs` | `text-label` | Inside table cells and dense toolbars only |
| `sm` | 28 (`h-7`) | `--spacing-2_5` | `--icon-size-sm` | `text-label` | Row and card actions, beside small text |
| `md` (default) | 32 · 40 · 44 (`--control-height`) | `--control-padding-x` | `--control-icon-size` | `text-body-strong` | Forms, page headers, sheets |
| `lg` | 40 · 44 · 48 (`--control-height-lg`) | `--spacing-4` | `--control-icon-size` | `text-body-strong` | Standalone actions, empty states, auth forms, the driver app's second actions |
| `xl` | 56 (`h-14`) | `--spacing-6` | `--icon-size-lg` | `text-subtitle` | The driver app's main actions |

- Heights are desktop · tablet (< 64rem) · mobile (< 48rem). The gap is `--control-gap` for `md`/`lg`, `--spacing-1`, `--spacing-1_5` and `--spacing-2` for `xs`, `sm`, `xl`.
- Radius: `--border-radius-md` (`xs`), `--border-radius-lg` (`sm`), `--control-border-radius` (`md`, `lg`), `--border-radius-2xl` (`xl`).
- `iconOnly` makes a square of the same height with no padding.
- `xs` and `sm` keep their look but their hit area grows to `--control-touch-target` (32 desktop, 44 touch).

## States

| State | Background | Text | Border | Icon |
|---|---|---|---|---|
| `default` | The variant's (above) | The variant's | The variant's | `currentColor` |
| `hover` | solid: `--color-bg-{tone}-solid-hover` · subtle/neutral: `--color-bg-surface-pressed` · subtle/danger: `--color-bg-danger-subtle-hover` · outline, ghost: `--color-bg-surface-hover` · link: underline | Same | outline: `--color-border-strong` | Same |
| `pressed` | solid: as hover · subtle: as hover · outline, ghost: `--color-bg-surface-pressed` | Same | Same | Same |
| `focused` | Same | Same | `focus-ring`: `--color-border-focus`, `--focus-width`, `--focus-offset` | Same |
| `disabled` | solid, subtle: `--color-bg-surface-hover` · outline: `--color-bg-surface` · ghost, link: — | `--color-text-disabled` | outline: `--color-border-default` | `--color-icon-disabled` |
| `loading` | Same as default | Label still there (transparent when the spinner sits over it) | Same | The spinner replaces the leading icon |

An open menu or popover (`aria-expanded`, `data-popup-open`) keeps its trigger in the hover color. There is no `error` state: a button is never invalid.

## Behavior

- **Screens:** `md` and `lg` follow `--control-height` and `--control-height-lg`, so they grow on tablet and mobile on their own. No `tablet:`/`laptop:` classes inside.
- **Themes:** every color is a semantic token, so Dark comes from `.dark`. No `dark:` class inside.
- **RTL:** `leadingIcon` sits before the label in reading order, so it is on the right in Arabic. A directional icon flips itself (`rtl:-scale-x-100`); search, plus and check don't.
- **Keyboard:** Tab focuses, Enter and Space press. The focus ring shows on keyboard focus only.
- **Loading:** `loading` sets `aria-busy="true"`, ignores clicks and submits, and keeps focus (Base UI `focusableWhenDisabled`). With a leading icon the spinner takes its place; without one it sits over the label, which turns transparent, so the width never changes. A running verb ("Booking…") can replace the label.
- **Disabled:** `disabled` removes the button from the tab order. Pass `focusableWhenDisabled` when it must stay focusable (to explain why it is off).
- **Long text:** the label doesn't wrap. Keep it short; in a grid of tiles, `className="whitespace-normal"` lets two lines fit in `lg`.
- **Links:** `buttonVariants({ variant, tone, size, iconOnly })` gives a `<Link>` the same classes. Put icons inside the link as children; the size class sizes them.

## Accessibility

| | |
|---|---|
| Role | A native `<button>` (`type="button"` by default from Base UI; pass `type="submit"` in a form) |
| Keyboard | Tab, Enter, Space. A loading button stays focusable; a disabled one doesn't unless `focusableWhenDisabled` |
| Screen reader | Reads the label, or the `aria-label` of an `iconOnly` button (required by the type). Loading: "busy" from `aria-busy`, and the label is still read |
| Contrast | Text on every fill passes 4.5:1 in Light and Dark: on-brand on brand hover 8.4 · 9.3, on-success on success 6.0 · 7.2 (hover 8.3 · 9.4), on-danger on danger 5.0 · 6.6 (hover 7.0 · 9.1), danger on danger-subtle 6.1 · 9.1 (hover 5.2 · 7.0), default on surface-pressed 13.7 · 11.9. Disabled text (exempt from 1.4.3) is 4.0 · 5.6 on its fill and 4.6 · 6.3 on a surface |
| Touch target | At least `--control-touch-target` for every size: `md`+ by height, `xs`/`sm` by the invisible `::before` |

## Content

| | Arabic | English |
|---|---|---|
| Label | A verb, then what: «إضافة مركبة»، «احفظ» | A verb, then what: "Add vehicle", "Save". Sentence case |
| Running verb | «بيحفظ…» | "Saving…": present participle, ellipsis |
| Destructive | Say what goes: «امسح التقرير» | "Delete report", not "Yes" or "OK" |
| Avoid | «اضغط هنا»، «تمام» | "Click here", "Submit", "OK" |

Every label comes from `ar.json` / `en.json` (or the driver dictionary) through props.

## Do / Don't

| Do | Don't |
|---|---|
| One `solid` per view | Two or three solid buttons side by side |
| `loading` while the action runs | Hand-build `aria-busy` + `<Spinner>` inside the button |
| `leadingIcon={<Plus />}` with no size class | Size the icon yourself (`className="icon-size-md"`) |
| `iconOnly aria-label={t.close}` | An icon-only button with no name |
| `buttonVariants` on a `<Link>` to go somewhere | A `<Button onClick={router.push}>` |
| `size="lg"` in auth forms | `className="h-11"` to make it taller |
| The disabled tokens | `opacity-50` on a disabled button |

## Code

| Prop | Type | Default | Description |
|---|---|---|---|
| `variant` | `"solid" \| "subtle" \| "outline" \| "ghost" \| "link"` | `"solid"` | How loud it is |
| `tone` | `"brand" \| "neutral" \| "danger" \| "success"` | The variant's first tone | What it means. Only the pairs in Variants and tones exist |
| `size` | `"xs" \| "sm" \| "md" \| "lg" \| "xl"` | `"md"` | Height and density |
| `iconOnly` | `boolean` | `false` | Square, children is the icon. Needs `aria-label` |
| `leadingIcon` | `ReactNode` | — | Icon before the label. Not with `iconOnly` |
| `trailingIcon` | `ReactNode` | — | Icon after the label. Not with `iconOnly` |
| `loading` | `boolean` | `false` | Spinner, `aria-busy`, no clicks, same width, still focusable |
| `disabled` | `boolean` | `false` | Off: disabled tokens, out of the tab order |
| `focusableWhenDisabled` | `boolean` | `false` | Keep a disabled button focusable (`aria-disabled`) |
| `className` | `string` | — | Layout only (`w-full`, `mt-2`, `self-end`). Not colors or sizes |
| …rest | Base UI `Button` props | — | `type`, `onClick`, `render`, `aria-*`, `data-*` |

`buttonVariants({ variant, tone, size, iconOnly, className })` returns the same classes for a `<Link>`. `BUTTON_VARIANTS`, `BUTTON_TONES`, `BUTTON_SIZES` and `BUTTON_MATRIX` list the values.

```tsx
// A form's main action.
<Button type="submit" loading={pending}>{labels.save}</Button>

// Delete in a row, and an icon-only menu trigger.
<Button size="sm" variant="subtle" tone="danger" leadingIcon={<Trash />}>{t.delete}</Button>
<Button size="sm" variant="ghost" iconOnly aria-label={t.more}><MoreHorizontal /></Button>

// The driver's main action, and a link that looks like a button.
<Button size="xl" tone="success" className="w-full" loading={pending} leadingIcon={<Camera />}>{t.delivered}</Button>
<Link href={href} className={buttonVariants({ variant: "outline", size: "sm" })}>{t.open}</Link>
```

Old API → new: `default` → `solid`, `outline` → `outline`, `secondary` → `subtle`, `ghost` → `ghost`, `destructive` → `subtle` + `tone="danger"`, `link` → `link`; `size="default"` → `md`; `icon`, `icon-xs`, `icon-sm`, `icon-lg` → `iconOnly` + `md`, `xs`, `sm`, `lg`.

## Figma

| Property | Kind | Values |
|---|---|---|
| `Variant` | Variant | `solid` · `subtle` · `outline` · `ghost` · `link` |
| `Tone` | Variant | `brand` · `neutral` · `danger` · `success` (only the pairs above) |
| `Size` | Variant | `xs` · `sm` · `md` · `lg` · `xl` |
| `State` | Variant | `default` · `hover` · `pressed` · `focused` · `disabled` · `loading` |
| `Icon only` | Variant | `false` · `true` |
| `Leading icon` | Boolean + Instance swap | an icon |
| `Trailing icon` | Boolean + Instance swap | an icon |
| `Label` | Text | text |

- One component set replaces Button, Icon Button and Driver Action Button: Icon Button becomes `Icon only = true`, Driver Action Button becomes `Size = xl` with `Tone = success` or `brand`. Its `Emergency` and `Inverse` variants stay with the SOS button and the safety-check overlay.
- `md` binds height to Responsive › `control/height`, `lg` to `control/height-lg`; padding, gap, radius and icon size to the `control/*` variables for `md`/`lg` and to the spacing, radius and icon-size scales for the others.
- Fills bind to Color › `bg/brand/solid`, `bg/brand/solid/hover`, `bg/success/solid/hover`, `bg/danger/solid/hover`, `bg/danger/subtle/hover`, `bg/surface/pressed`; disabled to `text/disabled`, `icon/disabled` and `bg/surface/hover`.
- The label uses the `text/body-strong` style (`text/label` for `xs`/`sm`, `text/subtitle` for `xl`).

## Related

| Component | Pick it when |
|---|---|
| `spinner` | You need a wait indicator outside a button; inside one, use `loading` |
| `filter-chip` | It filters a list instead of running an action |
| `segmented` | It switches between a few views |
| `alert-dialog` | The action can't be undone: the button opens the dialog, the dialog's solid/danger button confirms |
| `dropdown-menu` | More than two or three secondary actions: put them behind a ghost `iconOnly` trigger |
