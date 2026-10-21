# switch

Components · Atom

Turns one setting on or off, and the change takes effect at once.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/atoms/switch.tsx`](../../../../src/components/atoms/switch.tsx) | Components › Atoms › switch | Not built yet | Beta |

## When to use

- A setting that applies the moment it flips: a notification, a filter that shows only one kind of row.

**Not for:** an option saved with a button (`checkbox`), one answer out of a few (`radio`).

## Anatomy

```
(●━━)  Label  [12]          the whole row (label element) is the hit area
       Description
```

| Part | Token |
|---|---|
| Track | Two thumbs wide plus a `--spacing-0_5` rim, `--border-radius-full` |
| Thumb | `--control-icon-size-*`, `--color-bg-surface`, `--box-shadow-control` |
| Label | Text style from the size |
| Count | `text-label`, `--color-bg-neutral-subtle`; on: `--color-bg-brand-subtle`, `--color-text-brand` |
| Description | `text-caption`, `--color-text-tertiary` |

## Sizes

| Size | Thumb | Track | Label | Gap |
|---|---|---|---|---|
| `sm` | 14 (`--control-icon-size-sm`) | 32 × 18 | `caption` | `--control-gap-sm` |
| `md` (default) | 16 (`--control-icon-size`) | 36 × 20 | `body` | `--control-gap` |
| `lg` | 20 (`--control-icon-size-lg`) | 44 × 24 | `body-large` | `--control-gap-lg` |

The same on every screen. The row is at least `--control-touch-target` tall.

`controlPosition`: `leading` puts the switch before the text (toolbars, forms), `trailing` after it at the row's end (settings lists).

## States

| State | Track |
|---|---|
| `default` | off `--color-bg-neutral-solid`, on `--color-bg-brand-solid` |
| `hover` · `pressed` | off `--color-bg-neutral-solid-hover`, on `--color-bg-brand-solid-hover`, anywhere on the row |
| `focused` | `focus-ring`, keyboard only |
| `disabled` | `--color-bg-sunken`, thumb `--color-icon-disabled`, text `--color-text-disabled` |

No `loading` and no `error`: a switch acts at once and is never invalid.

## Behavior and accessibility

- **Keyboard:** Tab focuses, Space flips.
- **Screen reader:** "switch, on / off", then the label (with the count) and the description.
- **RTL:** the thumb moves with `margin-inline-start`, so "on" is toward the end side in both languages.
- **Motion:** the slide stops under reduced motion.
- **Contrast:** off track on a surface 4.6:1 Light, 6.2:1 Dark; on track 6.4:1 / 7.6:1; thumb on track 4.6:1 or more.

## Content

Name the thing that turns on, not the action: «تنبيهات الرحلات» / "Trip alerts", not «شغّل التنبيهات». A description says what "on" does.

## Do / Don't

| Do | Don't |
|---|---|
| Apply the change at once | A Save button for a page of switches (use checkboxes) |
| `trailing` in a settings list | Mixed positions in one list |
| A count that says how many rows "on" shows | A count that never changes |

## Code

| Prop | Type | Default |
|---|---|---|
| `checked` · `defaultChecked` · `onCheckedChange` | `boolean` · `boolean` · `(checked: boolean) => void` | — |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` |
| `label` · `description` · `count` | `ReactNode` (without `label`, pass `aria-label`) | — |
| `controlPosition` | `"leading" \| "trailing"` | `"leading"` |
| `disabled` | `boolean` | `false` |
| `name` | `string`: posts "on" with a form | — |

```tsx
<Switch label={t.tripAlerts} description={t.tripAlertsHint} controlPosition="trailing" checked={on} onCheckedChange={setOn} />
<Switch size="sm" label={t.lateOnly} count={lateCount} checked={late} onCheckedChange={setLate} />
```

## Figma

| Property | Kind | Values |
|---|---|---|
| `Size` | Variant | `sm` · `md` · `lg` |
| `Checked` | Variant | `false` · `true` |
| `State` | Variant | `default` · `hover` · `focused` · `disabled` |
| `Control position` | Variant | `leading` · `trailing` |
| `Label` · `Description` · `Count` | Boolean + Text | text |

The thumb binds to `control/icon-size-*`, the gap to `control/gap-*`.

## Related

| Component | Pick it when |
|---|---|
| `checkbox` | The option is saved with a button |
| `radio` | One answer out of a few |
