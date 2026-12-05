# choice-tile

Components · Molecule

The one big tap target of the driver app: an answer the driver taps with a thumb, often with gloves on.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/molecules/choice-tile.tsx`](../../../../src/components/molecules/choice-tile.tsx) | Components › Molecules › choice-tile | Not built yet | Beta |

## When to use

- **A screen that is one question**: what's wrong (a grid of squares), yes or no, are you OK.
- **A big action on a phone**: take a photo, hold to record, call 911, I understand.
- **A compact answer in a driver form** (`size="sm"`): did the fix work, yes or no.

## When not to use

| Instead of a choice-tile | Use |
|---|---|
| An action in the office app | `button` |
| A filter or a choice in an office form | `filter-chip` (size md in a form) |
| Switching between views | `segmented` |
| A row in a list | `list-row` |

## Properties

| Property | Values | Default | What it does |
|---|---|---|---|
| `layout` | `stack` · `row` | `row` | stack: a square, the icon over the label (a grid of choices). row: a full-width bar, the icon beside the label. |
| `size` | `sm` · `md` · `lg` | `md` | sm a compact answer in a form (row only); md; lg the main answer of the screen. |
| `tone` | `neutral` · `success` · `danger` · `inverse` | `neutral` | What the tile means. inverse is for a tile on a full-colour screen (the SOS check, a message the driver must read), drawn in the screen's text colour. |
| `fill` | boolean | `false` | The solid version: the one answer the screen expects. |
| `selected` | boolean | `false` | The tone's tint for a picked answer. Sets `aria-pressed`. |
| `icon` | ReactNode | — | A lucide icon, drawn at the size's icon size. |

`choiceTileClass(props)` gives the same classes for an `<a>` (a `tel:` or `sms:` link). Put the label in a `<span>`.

### inverse

On a full-colour screen the tile takes the screen's text colour (`currentColor`) for its edge and its fill. A filled inverse tile writes its label in the screen's own colour, which the screen sets once:

```tsx
<div className="bg-danger-solid text-on-danger [--tile-ink:var(--color-text-danger)]">
  <ChoiceTile tone="inverse" fill size="lg" icon={<HeartPulse />}>I'm hurt</ChoiceTile>
</div>
```

## States

default · hover (neutral only: brand edge) · focused (focus ring) · selected (tint) · disabled (60% opacity).

## Accessibility

- A `<button type="button">`; with `selected` it is a toggle (`aria-pressed`).
- Every size is at least 44 px tall.
