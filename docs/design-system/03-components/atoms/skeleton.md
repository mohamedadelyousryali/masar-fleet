# skeleton

Components · Atom

A placeholder in the shape of content that is still loading. It keeps the layout still, so nothing jumps when the data arrives.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/atoms/skeleton.tsx`](../../../../src/components/atoms/skeleton.tsx) | Components › Atoms › skeleton | Skeleton (33:7), shapes not yet matched to code | Beta |

## When to use

- **A page, list or panel loads for the first time** and you know its shape: a table, KPI cards, a detail page, a side panel.
- **A heavy part loads after the page**: a map or a chart loaded in the browser.
- **The shape of a whole page:** use `page-skeleton` (`PageSkeleton`, `ListSkeleton`, `DetailSkeleton`), which is built from this atom.

## When not to use

| Instead of a skeleton | Use |
|---|---|
| An action the user started (save, sign in, upload) | `spinner` inside the button |
| Content whose shape you don't know | `spinner` in a panel, with a line of text |
| A part that is updating, already on screen (filters re-running) | Keep the old content; a `spinner` beside the filters |
| A wait under about 300 ms | Nothing |
| An empty result | An empty state, never a skeleton that stays |

## Anatomy

```
shape="text", lines={3}
┌──────────────────────────────┐ ← line box: 1lh of the text style
│ ████████████████████████████ │ ← bar: 1em tall, --color-bg-sunken, pulsing
├──────────────────────────────┤
│ ████████████████████████████ │
├──────────────────────────────┤
│ █████████████████            │ ← last of several lines: 60% wide
└──────────────────────────────┘
```

| Part | What it is | Token |
|---|---|---|
| Fill | The placeholder block or bar | `--color-bg-sunken` |
| Line box (`text`) | One line of the text style it stands in for | The text style's line height (`--line-height-body` …) |
| Bar (`text`) | The fill inside the line box, as tall as the font size | The text style's font size (`--font-size-body` …), `--border-radius-xs` |
| Corners | The block's radius | `--border-radius-*` (`rect`), `--control-border-radius` (`control`), `--border-radius-full` (`circle`) |

## Variants and tones

The skeleton has one look and one color, so it has no `variant` or `tone`. It has a `shape`: what it stands in for.

| Shape | Stands in for | Sized by |
|---|---|---|
| `rect` (default) | A card, a chart, a map, a table head, a plate | `className` height and width, `radius` |
| `text` | Lines of text: a title, a paragraph, a table cell | `textStyle` (height), `lines`, `width` or a width class |
| `circle` | An avatar or an icon | A size class (`size-10`); 32 px by default |
| `control` | A button, an input, a select | `size` (height and radius), a width class |

`shape` is not `variant`: the standard keeps `variant` for emphasis (solid, subtle …), and a skeleton has none. Figma's Line and Title shapes are `text` with `textStyle="body"` and `"heading"`; Pill is `rect` with `radius="full"`; Block is `rect`.

## Sizes

`shape="control"` uses the control sizes, so a placeholder button is the real button's height on every screen.

| Size | Height | Padding | Icon | Text style | Use it for |
|---|---|---|---|---|---|
| `xs` | 24 | — | — | — | A button in a table cell |
| `sm` | 28 | — | — | — | A compact control |
| `md` (default) | 32 · 40 · 44 (desktop · tablet · mobile) | — | — | — | A search box, a button, a select |
| `lg` | 40 · 44 · 48 | — | — | — | An auth form field, a standalone action |
| `xl` | 56 | — | — | — | The driver app's main action |

`shape="text"` takes its height from `textStyle`: `display` · `heading` · `title` · `subtitle` · `body-large` · `body` (default) · `body-strong` · `label` · `caption`. The line is `1lh` of that style, so a placeholder line is exactly as tall as the line that replaces it, in Arabic and English.

## States

The skeleton can't be pressed or focused: it has no hover, pressed, focused, disabled, loading or error state.

| State | Background | Text | Border | Icon |
|---|---|---|---|---|
| `default` (pulsing) | `--color-bg-sunken`, fading to 50% and back every 2 s | — | — | — |
| `motion-reduce` | `--color-bg-sunken`, still | — | — | — |

## Behavior

- **Screens:** `control` follows `--control-height` and `--control-border-radius`; `text` follows the text style. No `tablet:`/`laptop:` classes inside. The layout around it (how many columns) belongs to the parent.
- **Themes:** `--color-bg-sunken` sits a visible step below `--color-bg-surface` and `--color-bg-page` in both themes (about 1.15:1 on the surface). `--color-bg-neutral-subtle` was too close to white in Light and to the surface in Dark. No `dark:` classes. Not for skeletons inside the sidebar, which is itself `--color-bg-sunken`.
- **RTL:** a skeleton has no direction. Widths are logical, so the short last line ends on the leading side in both Arabic and English.
- **Motion:** `animate-pulse` (opacity, 2 s). The pulse is decorative, so `motion-reduce:animate-none` stops it: a still placeholder still says "coming". This differs from `spinner`, whose motion is the message.
- **Swap, don't fade:** the real content replaces the skeleton in the same place. Match its padding, gap and radius so nothing moves.
- **Long waits:** after about 10 s, show text that says what is happening, or an error.

## Accessibility

| | |
|---|---|
| Role | None: every skeleton is `aria-hidden` |
| Keyboard | None: it never takes focus |
| Screen reader | Reads nothing. The **loading region** says it: `aria-busy="true"` on the region, and a visually hidden `role="status"` label ("Loading…", `app.loading` in the dictionary) when nothing visible says it is loading |
| Contrast | No minimum: it carries no information (WCAG 1.4.11 covers information-carrying graphics only). The fill is still kept one visible step off the surface |
| Touch target | None: it isn't interactive |

**Who sets `aria-busy` and the label:**

| Where | Who |
|---|---|
| A route's `loading.tsx` with a `page-skeleton` | `PageSkeleton` / `ListSkeleton` / `DetailSkeleton`: pass `label={t.app.loading}` |
| A hand-made `loading.tsx` (map, driver Today, maintenance schedule) | The `loading.tsx`: `aria-busy="true"` on its root and an `sr-only` `role="status"` span |
| A part of a page (side panel, lazy map) | The component that owns the area: `aria-busy` on its container |
| The skeleton atom | Never |

## Content

The skeleton has no text. The region's label:

| | Arabic | English |
|---|---|---|
| Label | «جارٍ التحميل…» | "Loading…" |
| Avoid | «من فضلك انتظر» | "Please wait" |

## Do / Don't

| Do | Don't |
|---|---|
| Match the real thing's shape, radius and gap | Draw one grey block for a whole page |
| Use `shape="text"` with the text style of the real line | Guess a height (`h-4`) for a line of text |
| Use `shape="control"` for a button or input | Copy a control's height by hand (`h-9`) |
| Put `aria-busy` and the label on the region | Give each skeleton a label |
| Use `<Skeleton>` | Write `animate-pulse bg-sunken` by hand: it misses reduced motion and `aria-hidden` |

## Code

| Prop | Type | Default | Description |
|---|---|---|---|
| `shape` | `"text" \| "rect" \| "circle" \| "control"` | `"rect"` | What it stands in for |
| `textStyle` | `"display" \| "heading" \| "title" \| "subtitle" \| "body-large" \| "body" \| "body-strong" \| "label" \| "caption"` | `"body"` | `text` only: the text style; sets the line height |
| `lines` | `number` | `1` | `text` only: how many lines; the last of several is 60% wide |
| `size` | `"xs" \| "sm" \| "md" \| "lg" \| "xl"` | `"md"` | `control` only: the control's height and radius |
| `radius` | `"none" \| "xs" \| "md" \| "lg" \| "xl" \| "2xl" \| "full"` | `"md"` | `rect` only: corners from `--border-radius-*` |
| `width` | `"full" \| "3/4" \| "2/3" \| "1/2" \| "1/3" \| "1/4"` | `text`: `"full"` | A share of the parent's width. Fixed widths go in `className` (`w-48`) |
| `className` | `string` | — | Height for `rect`, size for `circle`, width for all; spacing from the parent |

```tsx
// A loading.tsx: the region says it, the skeletons draw it.
<div aria-busy="true">
  <span role="status" className="sr-only">{t.app.loading}</span>
  <Skeleton shape="text" textStyle="heading" className="w-48" />
  <Skeleton shape="text" lines={3} className="mt-2" />
  <Skeleton radius="xl" className="mt-6 h-72" />
</div>

// A toolbar and a table row.
<Skeleton shape="control" className="w-64 max-w-full" />
<Skeleton radius="full" className="h-5 w-16" />

// A map loaded in the browser fills its box.
dynamic(() => import("./fleet-map"), { ssr: false, loading: () => <Skeleton radius="none" className="size-full" /> });
```

## Figma

| Property | Kind | Values |
|---|---|---|
| `Shape` | Variant | `text` · `rect` · `circle` · `control` |
| `Size` | Variant | `xs` · `sm` · `md` · `lg` · `xl` (`control` only) |
| `Text style` | Variant | `display` · `heading` · `title` · `subtitle` · `body-large` · `body` · `body-strong` · `label` · `caption` (`text` only) |
| `Lines` | Variant | `1` · `2` · `3` (`text` only) |

- The fill binds to Color › `bg/sunken`.
- `text`: the frame's height binds to the text style's line height, the bar's to its font size; the bar's radius to `border-radius/xs`.
- `control`: `md` binds height to Responsive › `control/height` and radius to `control/border-radius`.
- `rect` and `circle`: the size is set on the instance; the radius binds to `border-radius/*`.
- The current Figma set (Shape Line/Title/Control/Pill/Block) maps to: Line → `text` + `body`, Title → `text` + `heading`, Control → `control`, Pill → `rect` + `radius full`, Block → `rect`. Rename it to match.
- The pulse is not drawn; annotate "pulses, still under reduced motion".

## Related

| Component | Pick it when |
|---|---|
| `page-skeleton` | The whole page is loading: dashboard, list or detail |
| `spinner` | The shape is unknown, or the user started the wait |
| `status-badge` | The state is a result, not a wait |
