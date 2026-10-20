# switch

Components · Atom

Turns one setting on or off, and the change takes effect at once.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/atoms/switch.tsx`](../../../../src/components/atoms/switch.tsx) | Components › Atoms › switch | Not built yet | Beta |

## When to use

- **A setting that applies the moment it flips:** show OK rows in a table, live tracking on the map.
- **One on/off choice with a clear "on" meaning**, written as a noun or a short phrase ("Push notifications").
- **A filter that is only on or off**, beside the dropdowns of a table toolbar.

## When not to use

| Instead of a switch | Use |
|---|---|
| A choice that applies only after Save or Submit | `checkbox` |
| Picking one of two or more named options ("List" or "Map") | `segmented` or a radio group |
| Agreeing to terms, ticking items in a list | `checkbox` |
| An action that runs once ("Send report") | `button` |

## Anatomy

```
 [ ( ●)    ]  Label  (12)
   │  │         │     └ count: optional number, bg-neutral-subtle → bg-brand-subtle when on
   │  │         └ label: text-default, the size's text style
   │  └ thumb: bg-surface + shadow-control, slides to the end side when on
   └ track: bg-neutral-solid off, bg-brand-solid on
              Description   ← optional line under the label, text-caption text-tertiary
└───────── row: a <label>, min height --control-touch-target ─────────┘
```

| Part | What it is | Token |
|---|---|---|
| Row | The `<label>` around everything: the whole row flips the switch | `min-height: --control-touch-target`, `gap: --control-gap` |
| Track | Base UI `Switch.Root`, `role="switch"` | `--color-bg-neutral-solid` (off), `--color-bg-brand-solid` (on), `border-radius: full` |
| Thumb | Base UI `Switch.Thumb` | `--color-bg-surface`, `--shadow-control` |
| Label | The visible text | `--color-text-default`, the size's text style |
| Count | Optional number after the label | `--color-bg-neutral-subtle` + `--color-text-tertiary` off, `--color-bg-brand-subtle` + `--color-text-brand` on |
| Description | Optional line under the label, linked by `aria-describedby` | `--color-text-tertiary`, `text-caption` |

## Variants and tones

The switch has one look: no `variant` and no `tone`. On is always the brand color. The two layouts:

| Control position | Use it for |
|---|---|
| `leading` (default) | The switch before the text: toolbars, forms, the driver app |
| `trailing` | The switch at the row's end: settings lists, where the rows line up on the switch |

## Sizes

The thumb sets the size. The track is the thumb plus a 2px rim (`--spacing-0_5`), two thumbs wide, so the thumb travels one thumb. The row is always at least `--control-touch-target` tall.

| Size | Height | Padding | Icon | Text style | Use it for |
|---|---|---|---|---|---|
| `sm` | Track 16 × 28, thumb 12 (`--spacing-3`) | `--spacing-0_5` | — | `text-label` | Table toolbars, beside 28px selects |
| `md` (default) | Track 20 × 36 · 24 × 44 · 24 × 44 (desktop · tablet · mobile), thumb `--control-icon-size` | `--spacing-0_5` | — | `text-body` | Forms and settings |
| `lg` | Track 28 × 52, thumb 24 (`--spacing-6`) | `--spacing-0_5` | — | `text-body-large` | The driver app |

## States

| State | Background (track) | Text | Border | Icon (thumb) |
|---|---|---|---|---|
| `default`, off | `--color-bg-neutral-solid` | `--color-text-default` | — | `--color-bg-surface`, `--shadow-control`, at the start |
| `default`, on | `--color-bg-brand-solid` | `--color-text-default` | — | `--color-bg-surface`, `--shadow-control`, at the end |
| `hover`, off | `--color-bg-neutral-solid-hover` | `--color-text-default` | — | as default |
| `hover`, on | `--color-bg-brand-solid-hover` | `--color-text-default` | — | as default |
| `pressed` | Same as hover | `--color-text-default` | — | as default |
| `focused` | As the current state | `--color-text-default` | `--color-border-focus` ring (`focus-visible:focus-ring`) on the track | as default |
| `disabled` | `--color-bg-sunken` | `--color-text-disabled` | — | `--color-icon-disabled`, no shadow |

Hover and pressed come from anywhere on the row. There is no `loading` or `error` state: a switch acts at once, so there is nothing to wait for or to correct.

## Behavior

- **Immediate effect:** flipping it calls `onCheckedChange` and the app applies the change right away (a URL change, a server action). No Save button.
- **Screens:** `md` grows with `--control-icon-size` (16 → 20 thumb) below 64rem. The row is at least `--control-touch-target` (32 desktop, 44 touch). No `tablet:`/`laptop:` classes inside.
- **Themes:** Light and Dark come from the tokens. In Dark the thumb is `--color-bg-surface` (dark) on a light track, which keeps the contrast.
- **RTL:** the thumb moves with `margin-inline-start`, a logical property, so on is toward the end side: right in English, left in Arabic. No `rtl:` class. The count is a number and never mirrors.
- **Motion:** the slide (200 ms, ease-out) and the color fade are decorative: both stop under `prefers-reduced-motion`.
- **Long text:** the label wraps; the track stays at the first line (with a description the track lines up with the label).
- **Forms:** `name` posts `on` through Base UI's hidden input.

## Accessibility

| | |
|---|---|
| Role | `role="switch"` with `aria-checked` (Base UI). The `<label>` row gives it its name; `description` is linked by `aria-describedby` |
| Keyboard | Tab to focus, Space (and Enter) to flip |
| Screen reader | "Push notifications, switch, on" then the description |
| Contrast | The off track `--color-bg-neutral-solid` on `--color-bg-surface`: 4.6:1 Light, 6.2:1 Dark; on `--color-bg-page` 4.5:1 / 6.8:1. The on track `--color-bg-brand-solid`: 6.4:1 / 7.6:1. Hover tracks are darker in Light and lighter in Dark, so they pass too. Thumb on track: 4.6:1 or more in both themes |
| Touch target | The whole row, at least `--control-touch-target` (44 on touch screens) |

Without a visible label, pass `aria-label`.

## Content

| | Arabic | English |
|---|---|---|
| Label | A noun phrase for the setting: «إشعارات الموبايل» | "Push notifications": sentence case, no verb, no "Enable" |
| Description | One sentence on what on does | One sentence on what on does |
| Avoid | «تفعيل/إلغاء…», a question | "Turn on…", "On/Off" in the label, a question |

The label stays the same when the state changes. Copy comes from `ar.json` / `en.json` through props.

## Do / Don't

| Do | Don't |
|---|---|
| Apply the change as soon as it flips | Put a Save button after a switch (use a checkbox) |
| Name the setting ("Show OK") | Write the state in the label ("OK rows: on") |
| Use `trailing` in a settings list | Mix leading and trailing in one list |
| Use `sm` in a table toolbar | Draw a track and thumb by hand with `role="switch"` |

## Code

| Prop | Type | Default | Description |
|---|---|---|---|
| `checked` | `boolean` | — | On or off when the parent owns the value |
| `defaultChecked` | `boolean` | `false` | On or off at first when the switch owns the value |
| `onCheckedChange` | `(checked: boolean) => void` | — | Called with the new value as soon as it flips |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Track and thumb size; `md` follows the control tokens |
| `label` | `ReactNode` | — | The visible text. Without it, pass `aria-label` |
| `description` | `ReactNode` | — | A line under the label, linked by `aria-describedby` |
| `count` | `ReactNode` | — | A number after the label |
| `controlPosition` | `"leading" \| "trailing"` | `"leading"` | The switch before or after the text |
| `disabled` | `boolean` | `false` | Can't be flipped; muted track, thumb and text |
| `name` | `string` | — | Posts `on` under this name with a form |
| `aria-label` | `string` | — | The name when there is no `label` |
| `className` | `string` | — | On the row: layout and a card frame only |

```tsx
// A toolbar filter: changes the URL at once.
<Switch size="sm" checked={showOk} onCheckedChange={(on) => go({ all: on ? "1" : null })} label={t.showOk} count={n(okCount)} />

// A settings row.
<Switch
  controlPosition="trailing"
  checked={push}
  onCheckedChange={savePush}
  label={t.push}
  description={t.pushHint}
  className="flex rounded-lg border border-default p-3"
/>
```

## Figma

| Property | Kind | Values |
|---|---|---|
| `Size` | Variant | `sm` · `md` · `lg` |
| `State` | Variant | `default` · `hover` · `pressed` · `focused` · `disabled` |
| `Checked` | Variant | `false` · `true` |
| `Control position` | Variant | `leading` · `trailing` |
| `Label` | Boolean + Text | text |
| `Description` | Boolean + Text | text |
| `Count` | Boolean + Text | text |

- `md` binds the thumb's width and height to Responsive › `control/icon-size`; `sm` to `spacing/3`, `lg` to `spacing/6`.
- The track fills bind to Color › `bg/neutral/solid`, `bg/neutral/solid-hover`, `bg/brand/solid`, `bg/brand/solid-hover`, `bg/sunken`; the thumb to `bg/surface` with the `control` shadow.
- The row's min height binds to `control/touch-target`, the gap to `control/gap`.

## Related

| Component | Pick it when |
|---|---|
| `checkbox` | The choice applies on Save or Submit, or there are several to tick |
| `segmented` | Two or more named options, one at a time |
| `filter-chip` | A filter with a value, not just on or off |
