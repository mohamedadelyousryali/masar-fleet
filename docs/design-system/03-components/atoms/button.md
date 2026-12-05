# button

Components · Atom

Runs an action: save, send, open, delete. One `variant` says how loud it is and what it means.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/atoms/button.tsx`](../../../../src/components/atoms/button.tsx) | Components › Atoms › button | Button (22:866), Icon Button (24:74), Driver Action Button (84:2829): not yet on this API | Beta |

## When to use

- An action on this screen: save a form, send, assign, open a sheet or a menu.
- The driver app's main action (Start trip, Delivered) at `size="lg"`, full width.
- A toolbar or row action without a label: `iconOnly` with an `aria-label`.

**Not for:** going to another page (a `<Link>` with `buttonVariants`), filtering (`filter-chip`), switching views (`segmented`), one choice out of a few (radio).

## Anatomy

```
[ ◎ leading icon ]  [ Label ]  [ trailing icon → ]      leading = right side in Arabic
```

| Part | Token |
|---|---|
| Container | Fill and border from the variant, height and radius from the size |
| Icons | Size from the size, color `currentColor` |
| Label | Text style from the size |
| Spinner | The `spinner` atom; takes the leading icon's place, or sits over the label |

## Variants

| Variant | Background | Text | Use it for |
|---|---|---|---|
| `primary` (default) | `--color-bg-brand-solid` | `--color-text-on-brand` | The main action. One per view |
| `secondary` | `--color-bg-surface` + `--color-border-default` | `--color-text-default` | Everyday actions next to the main one: export, edit, back |
| `ghost` | — | `--color-text-default` | Toolbars, close, Cancel next to Save, row actions |
| `danger` | `--color-bg-danger-solid` | `--color-text-on-danger` | Delete, cancel, anything that can't be undone |
| `info` | `--color-bg-info-solid` | `--color-text-on-info` | An action tied to an info message |
| `success` | `--color-bg-success-solid` | `--color-text-on-success` | The driver's confirm actions: Delivered, Collected |
| `warning` | `--color-bg-warning-solid` | `--color-text-on-warning` | An action tied to a warning message |
| `link` | — | `--color-text-brand` | An action inside a sentence. No box: it takes the line's size |
| `text` | — | `--color-text-tertiary`, `--color-text-default` on hover | A quiet action beside content: download the template, show the columns, edit a value inline. No box |
| `inverse` | — | the screen's text colour, its border at 50% | A button on a full-colour screen: close or listen on the SOS check and on a message the driver must read |

## Sizes

A size says where the button sits in the page. The height is the same on every screen.

| Size | Height | Use it for |
|---|---|---|
| `xs` | 20 (`--control-height-xs`) | Icon only: the X that removes a file, a filter or a list item |
| `sm` | 28 (`--control-height-sm`) | Row and card actions, filters |
| `md` (default) | 36 (`--control-height`) | Forms, page headers, sheets, sign-in |
| `lg` | 44 (`--control-height-lg`) | The main action on a phone screen: the driver app, a sheet's footer. Full width |

`iconOnly` makes a square of the same height. `link` and `text` ignore the size: they take the line's. `xs`, `sm` and `md` keep their look but their hit area grows to `--control-touch-target` (44 on touch screens).

## States

| State | What changes |
|---|---|
| `hover` · `pressed` | primary: `--color-bg-brand-solid-hover`; danger, info, success, warning: `--color-bg-{variant}-solid-hover`. secondary and ghost: `--color-bg-surface-hover`, then `--color-bg-surface-pressed`. link: underline. text: `--color-text-default` and underline |
| `focused` | `focus-ring`, keyboard only |
| `disabled` | `--color-text-disabled`, `--color-icon-disabled`, filled variants on `--color-bg-surface-hover`. No opacity |
| `loading` | The spinner, `aria-busy`, same width, no clicks, still focusable |

An open menu keeps its trigger in the hover color (`aria-expanded`).

## Behavior and accessibility

- **Screens:** the same height everywhere; on touch screens only the invisible hit area grows.
- **Themes:** semantic tokens only, so Dark comes for free.
- **RTL:** the leading icon sits on the right in Arabic. Directional icons flip with `rtl:-scale-x-100`.
- **Keyboard:** Tab, Enter, Space. A disabled button leaves the tab order unless `focusableWhenDisabled`.
- **Screen reader:** reads the label, or the `aria-label` of an `iconOnly` button (required by the type).
- **Contrast:** text on every fill passes 4.5:1 in Light and Dark.

## Content

A verb, then what: «إضافة مركبة» / "Add vehicle". For delete, say what goes: «امسح التقرير» / "Delete report", never «تمام» / "OK". Every label comes from the dictionaries through props.

## Do / Don't

| Do | Don't |
|---|---|
| One `primary` per view | Two or three primary buttons side by side |
| `loading` while the action runs | A hand-built spinner inside the button |
| `iconOnly` with an `aria-label` | An icon-only button with no name |
| `buttonVariants` on a `<Link>` to go somewhere | `<Button onClick={router.push}>` |
| Pick the size by where it sits | `className="h-11"`, or a bigger size because the screen is a phone |

## Code

| Prop | Type | Default |
|---|---|---|
| `variant` | `"primary" \| "secondary" \| "ghost" \| "danger" \| "info" \| "success" \| "warning" \| "link" \| "text" \| "inverse"` | `"primary"` |
| `size` | `"xs" \| "sm" \| "md" \| "lg"` | `"md"` |
| `iconOnly` | `boolean` (needs `aria-label`) | `false` |
| `leadingIcon` · `trailingIcon` | `ReactNode` | — |
| `loading` · `disabled` | `boolean` | `false` |
| `className` | layout only (`w-full`, `mt-2`) | — |

```tsx
<Button type="submit" loading={pending}>{labels.save}</Button>
<Button variant="danger" leadingIcon={<Trash />}>{t.delete}</Button>
<Button size="sm" variant="ghost" iconOnly aria-label={t.more}><MoreHorizontal /></Button>
<Link href={href} className={buttonVariants({ variant: "secondary", size: "sm" })}>{t.open}</Link>
```

## Figma

| Property | Kind | Values |
|---|---|---|
| `Variant` | Variant | `primary` · `secondary` · `ghost` · `danger` · `info` · `success` · `warning` · `link` · `text` · `inverse` |
| `Size` | Variant | `sm` · `md` · `lg` (height bound to `control/height/*`) |
| `State` | Variant | `default` · `hover` · `pressed` · `focused` · `disabled` · `loading` |
| `Icon only` | Variant | `false` · `true` |
| `Leading icon` · `Trailing icon` | Boolean + Instance swap | an icon |
| `Label` | Text | text |

Every value binds to a variable, nothing is typed by hand:

| Size | Height | Padding x | Gap | Radius | Icon | Text style |
|---|---|---|---|---|---|---|
| `sm` | `control/height-sm` | `control/padding-x-sm` | `control/gap-sm` | `control/border-radius-sm` | `control/icon-size-sm` | `label` |
| `md` | `control/height` | `control/padding-x` | `control/gap` | `control/border-radius` | `control/icon-size` | `body-strong` |
| `lg` | `control/height-lg` | `control/padding-x-lg` | `control/gap-lg` | `control/border-radius-lg` | `control/icon-size-lg` | `body-large` |

Fills, text and borders bind to the Color variables in Variants and States; the border width to `border-width/thin`.

One component set replaces Button, Icon Button and Driver Action Button.

## Related

| Component | Pick it when |
|---|---|
| `spinner` | A wait indicator outside a button; inside one, use `loading` |
| `alert-dialog` | The action can't be undone: the button opens the dialog, its `danger` button confirms |
| `dropdown-menu` | More than two or three secondary actions: put them behind a `ghost` `iconOnly` trigger |
