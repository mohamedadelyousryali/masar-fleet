# checkbox

Components · Atom

Turns one independent option on or off, or picks any number of items from a list. Built on Base UI's Checkbox.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/atoms/checkbox.tsx`](../../../../src/components/atoms/checkbox.tsx) | Components › Atoms › checkbox | Not built yet | Beta |

## When to use

- **An option that is saved with a form:** "Share the report with the team", "In-house workshop". The change takes effect when the form is submitted.
- **Picking several items from a list:** rows in a table, vehicles for a bulk action. A parent checkbox shows `"indeterminate"` when only some are on.
- **Agreeing to something** before a step can continue.

## When not to use

| Instead of a checkbox | Use |
|---|---|
| One choice out of several that exclude each other | `radio` (a radio group) |
| A setting that applies the moment it changes, with no Save | `switch` |
| A filter or a choice shown as a pill | `filter-chip` (or the choice-chip atom) |
| An on/off item inside a menu | `DropdownMenuCheckboxItem` in `dropdown-menu` |

## Anatomy

```
 ┌──────────────────────────────── row: <label>, ≥ --control-touch-target tall ─┐
 │ ┌──┐                                                                         │
 │ │✓ │  Label                         ← text-body, text-default                 │
 │ └──┘  Description                   ← text-caption, text-tertiary             │
 └─ box ── gap: --control-gap ───────────────────────────────────────────────────┘
```

| Part | What it is | Token |
|---|---|---|
| Box | Base UI `Checkbox.Root`: a `<span role="checkbox">` plus a hidden `<input type="checkbox">` | Size from the size (below), corner `--border-radius-xs`, edge `--border-width-thin` |
| Mark | Lucide `check` (checked) or `minus` (indeterminate), stroke 3, the full box | `--color-text-on-brand` |
| Label | The visible name. Optional; without it the caller sets `aria-label` | `--text-body`, `--color-text-default` |
| Description | A helper line under the label, linked with `aria-describedby` | `--text-caption`, `--color-text-tertiary` |
| Row | The `<label>` around everything: the whole row is the hit area | `min-height: --control-touch-target`, gap `--control-gap` |

## Variants and tones

The checkbox has one look in the brand color, so it has no `variant` or `tone`. Its values are a separate axis:

| `checked` | Box | Use it for |
|---|---|---|
| `false` | `--color-bg-surface`, edge `--color-border-strong` | Off |
| `true` | `--color-bg-brand-solid`, edge `--color-border-brand`, check mark | On |
| `"indeterminate"` | `--color-bg-brand-solid`, edge `--color-border-brand`, dash | A parent whose children are partly on. Never set by a click: a click gives `true` |

## Sizes

| Size | Height | Padding | Icon | Text style | Use it for |
|---|---|---|---|---|---|
| `sm` | Box 14, row ≥ `--control-touch-target` | — | `--icon-size-sm` | `text-body` | Dense tables and toolbars |
| `md` (default) | Box 16 · 20 · 20 (desktop · tablet · mobile), row ≥ `--control-touch-target` | — | `--control-icon-size` | `text-body` | Forms, sheets, table rows |
| `lg` | Box 20, row ≥ `--control-touch-target` | — | `--icon-size-lg` | `text-body` | The driver app, standalone consent lines |

`md` follows `--control-icon-size`, so the box lines up with the icons in the inputs and buttons around it. The gap between box and label is `--control-gap` (6 desktop, 8 touch).

## States

| State | Background | Text | Border | Icon (mark) |
|---|---|---|---|---|
| `default` | `--color-bg-surface` · checked: `--color-bg-brand-solid` | `--color-text-default` | `--color-border-strong` · checked: `--color-border-brand` | `--color-text-on-brand` |
| `hover` | unchanged · checked: `--color-bg-brand-solid-hover` | — | `--color-border-brand` | — |
| `pressed` | Same as hover | — | Same as hover | — |
| `focused` | — | — | — | `focus-visible:focus-ring` (`--color-border-focus`) on the box |
| `disabled` | `--color-bg-sunken` | `--color-text-disabled` (label and description) | `--color-border-subtle` | `--color-icon-disabled` |
| `error` | unchanged | — | `--color-border-danger` | — |

Hover applies when the pointer is over the box or anywhere on its row (`group-hover/checkbox`), and only on devices with a pointer. There is no `loading` state: a checkbox changes at once; when saving takes time, the form's Save button shows it.

## Behavior

- **Screens:** `md` grows from 16 to 20 below 64rem with `--control-icon-size`; the row stays at least `--control-touch-target` (32 desktop, 44 touch) tall. A box without a label grows an invisible hit area to the touch target around itself, without moving the layout. No `tablet:`/`laptop:` classes inside.
- **Themes:** Light and Dark come from the tokens; no `dark:` classes.
- **RTL:** the box is on the start side and the label after it (right in Arabic, left in English). The check and the dash never mirror.
- **Form:** the hidden input submits `name` = `value` (or `"on"`) when checked, like a native checkbox. `required`, `form`, `readOnly` and `uncheckedValue` pass through to Base UI.
- **Controlled and uncontrolled:** `checked` + `onCheckedChange`, or `defaultChecked` alone. `"indeterminate"` is controlled only.
- **Long text:** the label wraps under itself; the box stays aligned with the first line.

## Accessibility

| | |
|---|---|
| Role | `checkbox`, with `aria-checked` `true` · `false` · `mixed` |
| Keyboard | `Tab` moves to it, `Space` toggles it. `Enter` submits the form, as with a native checkbox |
| Screen reader | Reads the label (`aria-labelledby`), the state, then the description (`aria-describedby`). With `invalid`, "invalid entry" |
| Contrast | The checked fill passes 3:1 on `--color-bg-surface` (6.35 Light, 7.61 Dark); the mark passes 4.5:1 on it (6.16, 7.01); the danger edge 5.14 / 6.93. **The unchecked edge `--color-border-strong` is 1.58 / 1.60, below the 3:1 that WCAG 1.4.11 asks of a control's only visible edge** (open question, see below) |
| Touch target | The row, or the hit area around a box on its own: at least `--control-touch-target` |

Open question: an unchecked box needs an edge token at 3:1 on the surface. `--color-border-strong` is the shared spec for checkbox, radio and switch; a `--color-border-control` (for example neutral-500 Light, neutral-400 Dark) would fix all three at once.

## Content

| | Arabic | English |
|---|---|---|
| Label | A short statement of what turns on: «مشاركة التقرير مع الفريق» | "Share the report with the team": sentence case, no full stop |
| Description | One sentence on the effect: «كل اللي في فرعك يقدر يفتحه.» | "Everyone in your branch can open it." |
| Avoid | A negative label: «ماتبعتش إشعارات» | "Don't send notifications": checking a "don't" is a double negative |

All copy comes from `ar.json` / `en.json` through props.

## Do / Don't

| Do | Don't |
|---|---|
| Pass `label` so the whole row is the hit area | Put a checkbox and a separate `<span>` side by side |
| Give a box without a label an `aria-label` | Leave an unlabelled box in a table header |
| Use `"indeterminate"` on a parent of partly-on children | Set `"indeterminate"` as a third answer to a question |
| Use `switch` for a setting that saves on change | Save on tick and also show a Save button |
| Say what's wrong in text next to an `invalid` box | Show only the red edge |

## Code

| Prop | Type | Default | Description |
|---|---|---|---|
| `checked` | `false \| true \| "indeterminate"` | — | Controlled value. Leave out for uncontrolled |
| `defaultChecked` | `boolean` | `false` | Uncontrolled starting value |
| `onCheckedChange` | `(checked: boolean) => void` | — | Called with the new value. From `"indeterminate"` a click gives `true` |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Box size; `md` is `--control-icon-size` |
| `label` | `ReactNode` | — | Visible label. Without it, set `aria-label` |
| `description` | `ReactNode` | — | Helper line under the label |
| `invalid` | `boolean` | `false` | Danger edge and `aria-invalid` |
| `disabled` | `boolean` | `false` | Can't be changed; drawn with the disabled tokens |
| `name`, `value` | `string` | — | Submitted with the form when checked |
| `className` | `string` | — | On the row when there is a label, else on the box |

Other Base UI `Checkbox.Root` props (`required`, `readOnly`, `form`, `uncheckedValue`, `id`, `inputRef`) pass through.

```tsx
// A form option with a helper line.
<Checkbox name="dealer" label={t.dealerField} description={t.dealerHint} checked={form.dealer} onCheckedChange={(v) => set("dealer", v)} />

// Select all: indeterminate when some rows are on.
const all = picked.length === rows.length ? true : picked.length ? "indeterminate" : false;
<Checkbox checked={all} onCheckedChange={(on) => setPicked(on ? rows.map((r) => r.id) : [])} aria-label={t.selectAll} />
```

## Figma

| Property | Kind | Values |
|---|---|---|
| `Size` | Variant | `sm` · `md` · `lg` |
| `State` | Variant | `default` · `hover` · `pressed` · `focused` · `disabled` · `error` |
| `Checked` | Variant | `false` · `true` · `indeterminate` |
| `Label` | Boolean + Text | text |
| `Description` | Boolean + Text | text |

- The box binds width and height to Responsive › `control/icon-size` for `md`, and to `icon-size/sm` and `icon-size/lg` for the others; corner to `border-radius/xs`.
- The row's min height binds to `control/touch-target`, its gap to `control/gap`.
- The marks are the Iconography `check` and `minus` icons.

## Related

| Component | Pick it when |
|---|---|
| `radio` | Only one of the options can be on |
| `switch` | The setting applies the moment it changes |
| `filter-chip` | The choice filters a list and looks like a pill |
| `dropdown-menu` | The option lives in a menu (`DropdownMenuCheckboxItem`) |
