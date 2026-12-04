# radio

Components · Atom

Lets the user pick exactly one option from a short list that is visible all at once. `RadioGroup` holds the value, the name and the keyboard; `Radio` is one choice in it.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/atoms/radio.tsx`](../../../../src/components/atoms/radio.tsx) | Components › Atoms › radio | Not built yet | Beta |

## When to use

- One answer from 2 to about 6 options the user compares side by side: a close reason, a role, a fuel verdict.
- A choice that needs a line of explanation: `variant="outline"` with a `description`.

**Not for:** a long list (`select-menu`), a yes/no setting (`switch`), several answers (`checkbox`).

## Anatomy

```
RadioGroup ── legend
  ├─ Radio  ( ◉ ) Label        the row (label element) is the hit area
  │               Description
  └─ Radio  ( ○ ) Label
```

| Part | Token |
|---|---|
| Mark | `--control-icon-size-*`, `--border-radius-full`, `--border-width-thin` |
| Dot | `--color-bg-surface`, 40% of the mark |
| Label | Text style from the size |
| Legend | `text-body-strong` |
| outline row | `--control-padding-x`, `--control-border-radius`, `--color-border-default` |

## Variants

| Variant | Use it for |
|---|---|
| `ghost` (default) | Short options in a form |
| `outline` | Options with a description, or the main choice of a sheet. The chosen row fills with `--color-bg-brand-subtle` and a `--color-border-brand` edge |

## Sizes

| Size | Mark | Label | Gap |
|---|---|---|---|
| `sm` | 14 (`--control-icon-size-sm`) | `caption` | `--control-gap-sm` |
| `md` (default) | 16 (`--control-icon-size`) | `body` | `--control-gap` |
| `lg` | 20 (`--control-icon-size-lg`) | `body-large` | `--control-gap-lg` |

The same on every screen. Every row is at least `--control-touch-target` tall.

## States

| State | Mark | Border |
|---|---|---|
| `default` | `--color-bg-surface`; chosen: `--color-bg-brand-solid` | `--color-border-control`; chosen: `--color-border-brand` |
| `hover` | `--color-bg-surface-hover`; chosen: `--color-bg-brand-solid-hover`. outline row: `--color-bg-surface-hover` | — |
| `focused` | — | `focus-ring`, keyboard only |
| `disabled` | `--color-bg-sunken`, dot `--color-icon-disabled` | `--color-border-subtle` |
| `error` | — | `--color-border-danger` (set on the group) |

No `loading`: a radio changes at once.

## Behavior and accessibility

- **Keyboard:** one Tab stop for the group; arrows move and choose; Space chooses. Left/Right follow the reading direction, so in Arabic Left goes to the next choice.
- **Screen reader:** "radio group" with the legend, then "radio, checked, 2 of 4" and the label.
- **Form:** `name` on the group sends the value with the `<form>`.
- **Contrast:** the mark edge `--color-border-control` is 4.65:1 Light, 6.27:1 Dark.

## Content

Short, parallel options: «ممتلئ»، «ناقص»، «مش مشكلة». A description says what the choice means.

## Do / Don't

| Do | Don't |
|---|---|
| A legend that names the question | Options with no group label |
| One variant per group | ghost and outline mixed in one group |
| `invalid` plus text that says what's wrong | Red color alone |

## Code

| Prop | On | Type | Default |
|---|---|---|---|
| `value` · `onValueChange` · `name` | RadioGroup | the group's value | — |
| `legend` | RadioGroup | `ReactNode` | — |
| `orientation` | RadioGroup | `"vertical" \| "horizontal"` | `"vertical"` |
| `variant` | both | `"ghost" \| "outline"` | `"ghost"` |
| `size` | both | `"sm" \| "md" \| "lg"` | `"md"` |
| `invalid` | RadioGroup | `boolean` | `false` |
| `disabled` | both | `boolean` | `false` |
| `value` · `label` · `description` | Radio | — | — |

```tsx
<RadioGroup legend={t.role} name="role" variant="outline" value={role} onValueChange={setRole}>
  <Radio value="admin" label={t.admin} description={t.adminHint} />
  <Radio value="dispatcher" label={t.dispatcher} />
</RadioGroup>
```

## Figma

| Property | Kind | Values |
|---|---|---|
| `Variant` | Variant | `ghost` · `outline` |
| `Size` | Variant | `sm` · `md` · `lg` |
| `Checked` | Variant | `false` · `true` |
| `State` | Variant | `default` · `hover` · `focused` · `disabled` · `error` |
| `Label` · `Description` | Boolean + Text | text |

The mark binds to `control/icon-size-*`, the gap to `control/gap-*`, the outline row to `control/padding-x` and `control/border-radius`.

## Related

| Component | Pick it when |
|---|---|
| `checkbox` | Several answers can be on |
| `select-menu` | More than about 6 options |
| `switch` | A yes/no setting that applies at once |
