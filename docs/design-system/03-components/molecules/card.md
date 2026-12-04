# card

Components · Molecule

The surface that content sits on: one edge, one shadow, corners that grow on mobile. It is a slot container: the content comes in through its parts.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/molecules/card.tsx`](../../../../src/components/molecules/card.tsx) | Components › Molecules › card | Card (43:72), drifted: rebuild against this page | Beta |

## When to use

- **A group of content that belongs together** on a page: a detail section, a form, a chart, an import step.
- **One item the user opens as a whole**: a vehicle on an incident page, a work order on the board, a role on the demo page. The card is the link or the button.
- **A white box inside a tinted area**, such as the live location inside the SOS callout.

## When not to use

| Instead of a card | Use |
|---|---|
| A list or table box with rows that scroll | `data-table` (its box is the same surface, with a sticky head) |
| A message that needs attention (info, warning, danger) | An alert or callout, tinted with its tone |
| Nothing to show yet | `not-found-state`, `page-error`, `no-access` (dashed, no card) |
| A number with a label and a trend | `stat-card` (built on this card) |
| A menu, popover or panel over the map | `bg-raised` + `shadow-raised` (it floats; a card sits on the page) |
| An input, select or button | The control's own atom: they share the border, not the role |
| A card inside a card | A divider (`border-t border-subtle`) or `bg-neutral-subtle` inset area |

## Anatomy

```
╭───────────────────────────────────────────╮  ← edge: border + shadow-surface
│ CardHeader                                │    radius --surface-border-radius
│   CardTitle                  CardAction ⋯ │
│   CardDescription                         │
│                                           │  ← gap = --card-padding
│ CardContent                               │
│                                           │
├───────────────────────────────────────────┤
│ CardFooter (band)                         │
╰───────────────────────────────────────────╯
```

| Part | What it is | Token |
|---|---|---|
| `Card` | The box: background, edge, shadow, radius, top and bottom padding | `--color-bg-surface`, `--color-border-default`, `--box-shadow-surface`, `--surface-border-radius` |
| `CardHeader` | Title, description and an optional action, in a grid | Side padding `--card-padding` |
| `CardTitle` | The card's name | `text-body-large` (md, lg), `text-body` (sm), `--color-text-default` |
| `CardDescription` | One line under the title | `text-body`, `--color-text-tertiary` |
| `CardAction` | A button or menu at the header's end | — |
| `CardContent` | The body. `className="p-0"` lets a table or list run to the edges | Side padding `--card-padding` |
| `CardFooter` | A band at the bottom for actions or a note | `--color-bg-neutral-subtle` at 50%, top `--color-border-default` |

The parts are private: they only exist inside a `Card`. `--card-padding` is a local variable set by `size`, not a design token.

## Variants and tones

A card has one look, so it has no `variant` and no `tone`: its meaning comes from its content. Two things change how it behaves, not how it looks at rest:

| Element (`render`) | Tone | Use it for |
|---|---|---|
| `div` (default), `section`, `form` | — | A surface to read or fill in |
| `a` / `Link`, `button`, `role="button"` | — | The whole card is one action: it gets hover, pressed and focus |

Not in the standard's `variant` list on purpose: an "elevated" or "outline" card would be a second edge treatment, which is the problem this atom removes. A dashed edge is the empty state's, not a card's (one exception in the app: the demo page's driver-app card, `className="border-dashed"`, to say "another app").

## Sizes

Size sets the padding only. Height follows the content.

| Size | Height | Padding | Icon | Text style | Use it for |
|---|---|---|---|---|---|
| `sm` | content | 12 (`--spacing-3`) | — | Title `text-body` | Board cards, link cards, small boxes inside other areas, report builder controls |
| `md` (default) | content | 16 (`--spacing-4`) | — | Title `text-body-large` | Detail sections, forms, import steps |
| `lg` | content | 24 (`--spacing-6`) | — | Title `text-body-large` | A result or a single focused message (import done) |

Corners: `--surface-border-radius`, 14 on desktop and tablet, 18 on mobile and the driver app. The card never sets a `rounded-*` class itself.

## States

A plain card has no states. A card rendered as a link or a button gets these from the element.

| State | Background | Text | Border | Icon |
|---|---|---|---|---|
| `default` | `--color-bg-surface` | `--color-text-default` | `--color-border-default` + `--box-shadow-surface` | from content |
| `hover` | `--color-bg-surface` | `--color-text-default` | `--color-border-strong` + `--box-shadow-surface-hover` | from content |
| `pressed` | `--color-bg-surface-hover` | `--color-text-default` | `--color-border-strong` | from content |
| `focused` | `--color-bg-surface` | `--color-text-default` | focus ring: `--color-border-focus`, `--focus-width`, `--focus-offset` | from content |
| `selected` | `--color-bg-brand-solid` at 5% | `--color-text-default` | `--color-border-brand` + 1px ring `--color-border-brand`; no shadow | from content |
| `disabled` | `--color-bg-surface` | `--color-text-disabled` | `--color-border-default`, no shadow | from content |

`loading` and `error` don't apply: a card that loads shows `skeleton` in its content; an error is said by the content (an alert, a field's error).

## Behavior

- **Screens:** the radius changes with `--surface-border-radius` (14 → 18 below 48rem). Padding stays the same. No `tablet:`/`laptop:` classes inside.
- **Themes:** Light and Dark from the tokens. In Dark `--box-shadow-surface` is none and the surface is lighter than the page, so the edge and the fill do the work.
- **RTL:** everything is logical (`px`, `text-start`, `justify-self-end` for `CardAction`). Arrows inside a link card flip (`rtl:-scale-x-100`); plates and numbers don't.
- **Interactive:** `render={<Link href="…" />}` or `render={<button type="submit" />}`. For a component with required props of its own, pass a function: `render={(p) => <PanelTrigger {...p} href={…}>{p.children}</PanelTrigger>}`. Nothing moves on hover or press, so cards in a list never shift.
- **Overflow:** the card clips its content to its corners (`overflow-hidden`), so a full-bleed table or a footer band keeps the radius. Don't put `position: sticky` content inside; use `data-table`.
- **Server components:** the card uses no hooks, so it renders in a server page.

## Accessibility

| | |
|---|---|
| Role | None by default (`div`). Pass `render={<section />}` with a heading for a landmark-worthy group, `render={<form />}` for a form |
| Keyboard | A plain card is not focusable. A link card: Tab, Enter. A button card: Tab, Enter, Space |
| Screen reader | A link or button card reads all its text as the name. Keep it short, or give it an `aria-label` (PanelTrigger does) |
| Contrast | Edge `--color-border-default` on `--color-bg-page` is decorative (the fill and shadow carry the shape); text pairs on `--color-bg-surface` pass 4.5:1 in Light and Dark |
| Touch target | A link or button card is at least 44 tall with `sm` padding and one line |
| Nesting | Don't put a link or button inside a link card: two targets in one. PanelTrigger lets inner links keep their own target |

## Content

| | Arabic | English |
|---|---|---|
| Title | A noun, short: «سجل الصيانة» | "Service history": sentence case, no period |
| Description | One line of context: «آخر ٣ أوامر عمل» | "Last 3 work orders" |
| Link card | Starts with what it opens: «مدير الأسطول» | "Fleet manager", not "Click to sign in as…" |

All copy comes from the dictionaries through props.

## Do / Don't

| Do | Don't |
|---|---|
| Use `<Card>` for every surface box | Write `rounded-xl border bg-surface p-4` by hand |
| Use `CardContent className="p-0"` for a table that runs to the edge | Remove the card's padding with `py-0` and pad the table yourself |
| Make the whole card the link with `render` | Wrap a `Card` in a `Link` (two boxes, the focus ring on the wrong one) |
| Use `selected` (or `data-selected`) for the open item | Draw the selection with your own ring or border class |
| Let `--surface-border-radius` set the corners | Write `rounded-2xl` for the driver app |

## Code

| Prop | Type | Default | Description |
|---|---|---|---|
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | Padding: 12 · 16 · 24 |
| `render` | `ReactElement \| (props) => ReactElement` | `<div>` | The element to draw: `Link`, `button`, `section`, `form`, or a function for a component with its own required props |
| `selected` | `boolean` | `false` | The chosen card in a list. Sets `data-selected` |
| `className` | `string` | — | Layout only (width, grid span, margin). Not the edge, the radius or the padding |
| `children` | `ReactNode` | — | The parts: `CardHeader`, `CardContent`, `CardFooter` |

```tsx
// A detail section.
<Card>
  <CardHeader>
    <CardTitle>{t.history}</CardTitle>
    <CardAction><Button variant="ghost" size="icon-sm" aria-label={t.options}><Ellipsis /></Button></CardAction>
  </CardHeader>
  <CardContent className="p-0"><HistoryTable rows={rows} /></CardContent>
</Card>

// The whole card is a link.
<Card size="sm" render={<Link href={`/${locale}/vehicles/${v.id}`} />}>
  <CardContent className="flex items-center gap-3">
    <PlateNumber letters={v.plateLetters} number={v.plateNumber} />
    <span>{v.make} {v.model}</span>
  </CardContent>
</Card>

// A form.
<Card render={<form onSubmit={save} />}>
  <CardContent className="flex flex-col gap-5">…</CardContent>
</Card>
```

## Figma

| Property | Kind | Values |
|---|---|---|
| `Size` | Variant | `sm` · `md` · `lg` |
| `State` | Variant | `default` · `hover` · `pressed` · `focused` · `disabled` (draw them only on the interactive example) |
| `Selected` | Variant | `false` · `true` |
| `Header` | Boolean | shows `_Card Header` |
| `Footer` | Boolean | shows `_Card Footer` |
| `Content` | Instance swap | `_Slot` |

- Fill `bg/surface`, stroke 1 inside `border/default`, effect `box-shadow/surface`; radius bound to Responsive › `surface/border-radius`; padding bound to `spacing/3`, `spacing/4`, `spacing/6` by size.
- The parts are private components: `_Card Header`, `_Card Footer`.
- Remove the old `Direction` variant: auto layout with logical order handles RTL.

## Related

| Component | Pick it when |
|---|---|
| `stat-card` | The card shows one number with a label |
| `data-table` | The box is a table with filters and paging |
| `side-panel` | The detail opens beside the list instead of in a card |
| `skeleton` | The card's content is loading |
