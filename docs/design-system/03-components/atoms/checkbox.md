# checkbox

Components · Atom

Turns one independent option on or off, or picks any number of items from a list. Built on Base UI's Checkbox.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/atoms/checkbox.tsx`](../../../../src/components/atoms/checkbox.tsx) | Components › Atoms › checkbox | Not built yet | Beta |

## When to use

- An option that is on or off and waits for Save: "Internal workshop", "Dealer".
- Picking several items from a list, with `indeterminate` on the "select all" box when only some are on.

**Not for:** a setting that applies at once (`switch`), one answer out of a few (`radio`).

## Anatomy

```
[✓]  Label
     Description            the whole row (label element) is the hit area
```

| Part | Token |
|---|---|
| Box | `--control-icon-size-*`, `--border-radius-xs`, `--border-width-thin` |
| Mark | Check or dash, `--color-text-on-brand` |
| Label | Text style from the size |
| Description | `text-caption`, `--color-text-tertiary` |

## Sizes

| Size | Box | Label | Gap |
|---|---|---|---|
| `sm` | 14 (`--control-icon-size-sm`) | `caption` | `--control-gap-sm` |
| `md` (default) | 16 (`--control-icon-size`) | `body` | `--control-gap` |
| `lg` | 20 (`--control-icon-size-lg`) | `body-large` | `--control-gap-lg` |

The same on every screen. The row is at least `--control-touch-target` tall; a box without a label grows its hit area to the touch target on its own.

## States

| State | Box | Border |
|---|---|---|
| `default` | `--color-bg-surface`; checked: `--color-bg-brand-solid` | `--color-border-control`; checked: `--color-border-brand` |
| `hover` | checked: `--color-bg-brand-solid-hover` | unchecked: `--color-border-brand` |
| `focused` | — | `focus-ring`, keyboard only |
| `disabled` | `--color-bg-sunken`, mark `--color-icon-disabled` | `--color-border-subtle` |
| `error` | — | `--color-border-danger` |

No `loading`: a checkbox changes at once. No `pressed`: it acts on release, like a native checkbox.

## Behavior and accessibility

- **Keyboard:** Tab focuses, Space toggles. From `indeterminate` a click gives `true`.
- **Screen reader:** "checkbox, checked / not checked / mixed", then the label and the description.
- **Form:** a hidden input sends the value with the `<form>`.
- **RTL:** the box sits at the start of the row (right in Arabic). The check and the dash never mirror.
- **Contrast:** the box edge `--color-border-control` is 4.65:1 Light, 6.27:1 Dark.

## Content

A noun or a short phrase, not a question: «ورشة داخلية» / "Internal workshop". A description says what "on" does.

## Do / Don't

| Do | Don't |
|---|---|
| Save with a button | Act at once (that is a switch) |
| `indeterminate` on "select all" when some are on | A third look made by hand |
| `invalid` plus text that says what's wrong | Red color alone |

## Code

| Prop | Type | Default |
|---|---|---|
| `checked` | `false \| true \| "indeterminate"` | — |
| `defaultChecked` · `onCheckedChange` | `boolean` · `(checked: boolean) => void` | — |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` |
| `label` · `description` | `ReactNode` (without `label`, pass `aria-label`) | — |
| `invalid` · `disabled` | `boolean` | `false` |

```tsx
<Checkbox label={t.internal} description={t.internalHint} checked={form.internal} onCheckedChange={(v) => set("internal", v)} />
<Checkbox aria-label={t.selectAll} checked={some ? "indeterminate" : all} onCheckedChange={toggleAll} />
```

## Figma

| Property | Kind | Values |
|---|---|---|
| `Size` | Variant | `sm` · `md` · `lg` |
| `Checked` | Variant | `false` · `true` · `indeterminate` |
| `State` | Variant | `default` · `hover` · `focused` · `disabled` · `error` |
| `Label` · `Description` | Boolean + Text | text |

The box binds to `control/icon-size-*`, the gap to `control/gap-*`, colors to the Color variables above.

## Related

| Component | Pick it when |
|---|---|
| `switch` | The setting applies the moment it flips |
| `radio` | Exactly one answer out of a few |
