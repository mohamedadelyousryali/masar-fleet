# spinner

Components · Atom

Says that something is working and that how long it takes is unknown. It never says how far along it is.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/atoms/spinner.tsx`](../../../../src/components/atoms/spinner.tsx) | Components › Atoms › spinner | Not built yet | Beta |

## When to use

- **An action is running** after the user asked for it: signing in, saving, uploading, booking. The spinner sits in the button that started it.
- **A small part of the screen is updating** and its shape doesn't change: filters re-running a report, a file being read.
- **A wait whose result has no known shape**, inside a panel, with a line of text under it.

## When not to use

| Instead of a spinner | Use |
|---|---|
| A page or a list loading for the first time, when you know its shape | `skeleton` or `page-skeleton` |
| A task with a known length (an import, an upload with a percentage) | A progress bar (not built yet) |
| A wait under about 300 ms | Nothing: a flash of a spinner reads as a glitch |
| More than one spinner for the same wait | One spinner, at the place the user is looking |

## Anatomy

```
  ╭──╮
 │    ◜   ← arc (lucide LoaderCircle): stroke = the tone's color
  ╰──     rotates 360° every 1 s; every 3 s under reduced motion
[ sr-only label ]   ← only when it has a label
```

| Part | What it is | Token |
|---|---|---|
| Arc | A 3/4 circle drawn with the icon stroke | Color from the tone (below), size from the size (below) |
| Label | Visually hidden text inside `role="status"` | — (screen readers only) |

## Variants and tones

The spinner has one look, so it has no `variant`.

| Tone | Token | Use it for |
|---|---|---|
| `current` (default) | `currentColor`: the parent's text token | Inside a button or any fill. On `--color-bg-brand-solid` it draws with `--color-text-on-brand` |
| `brand` | `--color-icon-brand` | A spinner on its own that the page is waiting for: a loading panel |
| `neutral` | `--color-icon-neutral` | A quiet spinner beside other content: next to filters, in a file row |

## Sizes

| Size | Height | Padding | Icon | Text style | Use it for |
|---|---|---|---|---|---|
| `sm` | 14 | — | `--icon-size-sm` | — | Inside an `sm` button, next to small text |
| `md` (default) | 16 · 20 · 20 (desktop · tablet · mobile) | — | `--control-icon-size` | — | Inside an `md`/`lg` button, next to controls |
| `lg` | 20 | — | `--icon-size-lg` | — | The driver app's buttons and status lines |
| `xl` | 24 | — | `--icon-size-xl` | — | A loading panel |

`md` follows `--control-icon-size`, so a spinner that takes a button's icon slot is always the icon's size. For an illustration-sized wait (the driver's SOS screen) pass a spacing size class, `className="size-16"`, to match the icon it replaces.

## States

The spinner can't be pressed or focused: it has no hover, pressed, focused or disabled state.

| State | Background | Text | Border | Icon |
|---|---|---|---|---|
| `default` (spinning) | — | — | — | The tone's token, rotating |
| `motion-reduce` | — | — | — | The tone's token, turning every 3 s |

## Behavior

- **Screens:** `md` grows from 16 to 20 below 64rem with `--control-icon-size`. No `tablet:`/`laptop:` classes inside.
- **Themes:** Light and Dark come from the tokens. `current` follows the parent, so it is right on any fill in both.
- **RTL:** a rotation has no direction, so it never flips. Arabic and English spin the same way.
- **Motion:** `animate-spin` (1 s, linear). Under `prefers-reduced-motion` it turns slowly, once every 3 s (`motion-reduce:animate-[spin_3s_linear_infinite]`): the motion is the message, so it slows down instead of stopping.
- **Loading in a button:** the spinner takes the icon slot (or sits before the label), the button is `disabled` and `aria-busy="true"`, and keeps its width. The label stays, or turns into the running verb ("Booking…").
- **Long waits:** after about 10 s, add a line of text that says what is happening.

## Accessibility

| | |
|---|---|
| Role | With `label`: `role="status"`, a polite live region, with the label as visually hidden text. With `decorative`: the icon is `aria-hidden`, nothing is read |
| Keyboard | None: it never takes focus |
| Screen reader | Reads the label ("Loading drivers"). Decorative spinners rely on the parent: `aria-busy` on the button or region, or visible text |
| Contrast | 3:1 for icons in Light and Dark: `--color-icon-brand` and `--color-icon-neutral` pass on `--color-bg-surface`; `current` inherits a text pair that passes 4.5:1 |
| Touch target | None: it isn't interactive |

A live region is announced most reliably when it exists before its text changes. For a region whose content is replaced, put `aria-busy="true"` on the region while it loads.

## Content

| | Arabic | English |
|---|---|---|
| Label | A short noun phrase: «جاري تحميل السواقين» | "Loading drivers": the verb, then what |
| Running verb in a button | «بيحجز…» | "Booking…": present participle, with an ellipsis |
| Avoid | «من فضلك استنى» | "Please wait", "Loading…" with nothing after it |

The label comes from `ar.json` / `en.json` through props, never from the component.

## Do / Don't

| Do | Don't |
|---|---|
| Use `decorative` in a button that has `aria-busy` | Give a spinner in a button a label too: it's read twice |
| Use `tone="current"` on a fill | Use `brand` on `--color-bg-brand-solid`: it disappears |
| Use one spinner per wait | Put a spinner in every row of a list that loads together |
| Use `skeleton` when the shape is known | Show a spinner where a table is about to appear |
| Write `className="size-16"` only to match a neighbour icon | Write `animate-spin` on a lucide icon by hand |

## Code

| Prop | Type | Default | Description |
|---|---|---|---|
| `size` | `"sm" \| "md" \| "lg" \| "xl"` | `"md"` | Icon size; `md` is `--control-icon-size` |
| `tone` | `"current" \| "brand" \| "neutral"` | `"current"` | The color: the parent's text, or an icon token |
| `label` | `string` | — | What is loading. Renders `role="status"` with the text visually hidden. Required unless `decorative` |
| `decorative` | `true` | — | The parent already says it is busy: the spinner is `aria-hidden` |
| `className` | `string` | — | Goes on the icon. Only for a size class that matches a neighbour icon |

```tsx
// In a button: the button says it is busy.
<Button type="submit" disabled={pending} aria-busy={pending}>
  {pending && <Spinner decorative />}
  {labels.submit}
</Button>

// On its own: it says it.
{reading && <Spinner tone="neutral" label={t.reading} />}

// A loading panel.
<div aria-busy className="flex flex-col items-center gap-3">
  <Spinner size="xl" tone="brand" decorative />
  <p className="text-body text-secondary">{t.readingDocument}</p>
</div>
```

## Figma

| Property | Kind | Values |
|---|---|---|
| `Tone` | Variant | `current` · `brand` · `neutral` |
| `Size` | Variant | `sm` · `md` · `lg` · `xl` |

- `current` binds the stroke to Color › `text/default`; a parent component overrides it with its own text token (`text/on-brand` in a solid button).
- `md` binds width and height to Responsive › `control/icon-size`; the others to `icon-size/sm`, `icon-size/lg`, `icon-size/xl`.
- The label has no Figma property: it is never drawn. Annotate it in the design ("Spinner label: Loading drivers").
- The arc is the Iconography `loader-circle` icon, rotated in prototypes with a 1 s linear spin.

## Related

| Component | Pick it when |
|---|---|
| `button` | The wait was started by a button: the spinner goes inside it |
| `skeleton`, `page-skeleton` | The shape of what's loading is known |
| `status-badge` | The state is a result (done, failed), not a wait |
