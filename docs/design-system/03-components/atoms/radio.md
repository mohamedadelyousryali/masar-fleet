# radio

Components · Atom

Lets the user pick exactly one option from a short list that is visible all at once. `RadioGroup` holds the value, the name and the keyboard; `Radio` is one choice in it.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/atoms/radio.tsx`](../../../../src/components/atoms/radio.tsx) | Components › Atoms › radio | Not built yet | Beta |

## When to use

- **One answer from 2 to about 6 options** that the user should compare side by side: a close reason, a user's role, a fuel verdict.
- **A choice that needs a line of explanation** under each option: use `variant="outline"` with a `description`.

## When not to use

| Instead of a radio | Use |
|---|---|
| More than about 6 options, or a long list (drivers, vehicles) | `select-menu` |
| A yes/no setting that applies at once | `switch` |
| Several options that can all be on | Checkbox |
| Switching a view or a filter in place | `segmented` or `filter-chip` |
| Compact pill choices inside a form row (work-order resolution) | A choice chip (not built yet) |

## Anatomy

```
RadioGroup ── legend ("Role")                 ← text-body-strong, aria-labelledby
  ├─ Radio  ( ◉ ) Label                        ← the row (label element) is the hit area
  │               Description                  ← optional, text-caption
  └─ Radio  ( ○ ) Label
         │   └ dot: --color-bg-surface, 40% of the mark
         └ mark: circle, --border-radius-full
```

| Part | What it is | Token |
|---|---|---|
| Group | `div role="radiogroup"` from Base UI, stacks or wraps the rows | ghost: no gap, the rows are already touch-target tall (horizontal: `--spacing-4` between); outline: `--spacing-1_5` |
| Legend | Optional visible label of the group | `text-body-strong`, `--color-text-default` |
| Row | A `label` around the mark and the text, at least `--control-touch-target` tall | outline: `--color-border-default`, `--control-border-radius`, `--control-padding-x` |
| Mark | `span role="radio"` with a hidden native input beside it | `--control-icon-size`, `--border-radius-full`, `--border-width-thin` |
| Dot | Shown only when checked | `--color-bg-surface` |
| Label | The option's name | `text-body`; `text-body-strong` when there is a description |
| Description | One or two short lines under the label | `text-caption`, `--color-text-tertiary` |

## Variants and tones

A choice is always brand, so the radio has no `tone`.

| Variant | Tone | Use it for |
|---|---|---|
| `ghost` (default) | brand | Plain lists: the mark and its label, nothing around them |
| `outline` | brand | Choices with a description, or a short list that should read as cards. Chosen row: `--color-border-brand` and `--color-bg-brand-subtle` |

`orientation`: `vertical` (default) stacks the rows; `horizontal` puts 2–3 short choices on one line and wraps.

## Sizes

| Size | Height | Padding | Icon | Text style | Use it for |
|---|---|---|---|---|---|
| `sm` | row ≥ `--control-touch-target` | outline: `--control-padding-x` | 14 `--icon-size-sm` | `text-caption` | Dense panels and tables |
| `md` (default) | row ≥ `--control-touch-target` (32 · 44 · 44) | outline: `--control-padding-x` | 16 · 20 · 20 `--control-icon-size` | `text-body` | Forms, sheets, side panels |
| `lg` | row ≥ `--control-touch-target` | outline: `--control-padding-x` | 20 `--icon-size-lg` | `text-body-large` | The driver app |

Gap between mark and label: `--control-gap` for `md`, `--spacing-1_5` for `sm`, `--spacing-2_5` for `lg`.

## States

| State | Background (mark) | Text | Border (mark) | Icon (dot) |
|---|---|---|---|---|
| `default` | `--color-bg-surface` | `--color-text-default` | `--color-border-strong` | — |
| `default` + checked | `--color-bg-brand-solid` | `--color-text-default` | `--color-border-brand` | `--color-bg-surface` |
| `hover` / `pressed` | `--color-bg-surface-hover` (checked: `--color-bg-brand-solid-hover`); outline row: `--color-bg-surface-hover` | same | same | same |
| `focused` | same | same | same + ring `--color-border-focus`, `--focus-width`, `--focus-offset` | same |
| `disabled` | `--color-bg-sunken` | `--color-text-disabled` | `--color-border-subtle` | `--color-icon-disabled` |
| `error` | `--color-bg-surface` | `--color-text-default` | `--color-border-danger` (unchecked marks) | — |

`loading` doesn't apply: a radio changes a value in the form, it starts nothing.

## Behavior

- **Screens:** `md` follows `--control-icon-size` and `--control-gap`; the row is at least `--control-touch-target` (32 desktop, 44 tablet and mobile). No `tablet:`/`laptop:` classes inside.
- **Themes:** all colors are semantic tokens; Dark comes from `.dark`.
- **RTL:** the mark sits on the leading side (right in Arabic) through flex and logical gaps. A circle has no direction, nothing flips. Arrow keys follow the reading direction (below).
- **Keyboard:** one tab stop for the whole group, on the checked radio or the first. Arrow keys move and select; in Arabic Left goes to the next choice. Space selects. Enter does nothing (it submits the form).
- **Long text:** the label wraps; the mark stays on the first line (`h-lh`).
- **Forms:** give the group a `name`; each radio renders a hidden native input, so a plain form submit carries the value.

## Accessibility

| | |
|---|---|
| Role | `radiogroup` with `radio` children (`aria-checked`). The group is named by `legend` (aria-labelledby) or `aria-label` |
| Keyboard | Tab, Shift+Tab, arrow keys, Space (WAI-ARIA radio group pattern, by Base UI) |
| Screen reader | "Role, radio group. Dispatcher, radio button, checked, 2 of 3". The label names each radio; the description is read after it (`aria-describedby`) |
| Error | `invalid` sets `aria-invalid` on the group; point `aria-describedby` at the error text. Never color alone |
| Contrast | Checked mark: `--color-bg-brand-solid` on surface 6.35:1 (Light), 7.61:1 (Dark); dot on brand 6.35 / 7.61. **Unchecked edge `--color-border-strong` on surface is 1.58:1 (Light) and 1.60:1 (Dark), below the 3:1 for UI parts** (open issue, shared with Checkbox) |
| Touch target | The whole row, at least `--control-touch-target` |

## Content

| | Arabic | English |
|---|---|---|
| Legend | A short question or noun: «الدور»، «ليه مش مشكلة؟» | "Role", "Why isn't it a problem?" |
| Label | 1–4 words, a noun: «تسريب»، «منسق رحلات» | Sentence case, no full stop: "Leak", "Dispatcher" |
| Description | One sentence on what choosing it does | "Opens a work order." |

All text comes from `ar.json` / `en.json` through props.

## Do / Don't

| Do | Don't |
|---|---|
| Order options logically (likely first, or a natural order) | Sort them at random or alphabetically across languages |
| Preselect a safe default when there is one | Preselect a destructive option |
| Use `outline` when options have descriptions | Mix `ghost` and `outline` in one group |
| Name the group with `legend` | Leave a radio group with no name |
| Use a `select-menu` for long lists | Put 10 radios in a sheet |

## Code

**RadioGroup**

| Prop | Type | Default | Description |
|---|---|---|---|
| `value` / `defaultValue` | `Value` | — | Controlled / initial value |
| `onValueChange` | `(value, details) => void` | — | Called when a radio is chosen |
| `name` | `string` | — | Form field name for the hidden inputs |
| `legend` | `ReactNode` | — | Visible group label, linked with `aria-labelledby` |
| `orientation` | `"vertical" \| "horizontal"` | `"vertical"` | Stack or wrap |
| `variant` | `"ghost" \| "outline"` | `"ghost"` | Look of every radio inside |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Size of every radio inside |
| `invalid` | `boolean` | `false` | Danger edges and `aria-invalid` |
| `disabled` / `required` / `readOnly` | `boolean` | `false` | Passed to Base UI |
| `aria-label`, `aria-labelledby`, `aria-describedby` | `string` | — | When there is no `legend`; the error text |

**Radio**

| Prop | Type | Default | Description |
|---|---|---|---|
| `value` | `Value` | — | The group's value when chosen |
| `label` | `ReactNode` | — | The visible name |
| `description` | `ReactNode` | — | Second line, read after the label |
| `size` / `variant` | as above | the group's | Override for one radio (rare) |
| `disabled` | `boolean` | `false` | This choice can't be picked |

```tsx
<RadioGroup legend={t.whyNot} name="reason" value={reason} onValueChange={setReason}>
  {reasons.map((r) => <Radio key={r} value={r} label={t.reasons[r]} />)}
</RadioGroup>

<RadioGroup name="verdict" variant="outline" value={choice} onValueChange={setChoice}
  invalid={!!error} aria-describedby={error ? "verdict-error" : undefined}>
  <Radio value="fraud" label={t.fraud} description={t.fraudHint} />
</RadioGroup>
```

## Figma

| Property | Kind | Values |
|---|---|---|
| `Variant` | Variant | `ghost` · `outline` |
| `Size` | Variant | `sm` · `md` · `lg` |
| `State` | Variant | `default` · `hover` · `pressed` · `focused` · `disabled` · `error` |
| `Checked` | Variant | `false` · `true` |
| `Description` | Boolean + Text | text |
| `Label` | Text | text |

- `_Radio Mark` is a private part (the circle and the dot), shared in look with Checkbox and Switch.
- `md` binds the mark to Responsive › `control/icon-size`; the row's min height to `control/touch-target`.
- The group is an auto-layout frame (`Orientation` = vertical/horizontal), not a component property of the radio.

## Related

| Component | Pick it when |
|---|---|
| Checkbox | Any number of options can be on |
| `switch` | A single on/off setting that applies at once |
| `select-menu` | More than about 6 options |
| `segmented` | Switching a view in place |
| `filter-chip` | Filtering a list |
