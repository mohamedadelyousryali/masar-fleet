# timeline

Components · Molecule

What happened, oldest first, on a line at the start edge with a dot per event: a shipment's stops, an incident's escalations.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/molecules/timeline.tsx`](../../../../src/components/molecules/timeline.tsx) | Components › Molecules › timeline | Not built yet | Beta |

## When to use

- A short history of one thing, read top to bottom.

**Not for:** the steps a thing will go through (`stepper`), a long log to search (`table`).

## Anatomy

| Part | What it is | Token |
|---|---|---|
| Line | Along the start edge | `border-s`, `--color-border-default` |
| Dot | One per event, its tone says the kind | 12px, `--color-bg-{tone}-solid`, a ring in the surface color |
| Event | Text, then a `<time>` | `text-body`, `text-caption` tertiary |

## Variants and sizes

| Tone | Use it for |
|---|---|
| `brand` | An ordinary event |
| `warning` | Opened, waiting |
| `danger` | Escalated, failed |
| `success` | Done, resolved |
| `neutral` | A planned step, a note |

## Behavior and accessibility

- An `<ol>`: the order is the meaning.
- The dot is decorative (`aria-hidden`); the text says what happened.
- The line sits on the start edge, so it is on the right in Arabic.

## Code

```tsx
<Timeline>
  {events.map((e) => (
    <TimelineItem key={e.id} tone={toneOf(e)}>
      <p>{describe(e)}</p>
      <time className="text-caption text-tertiary">{formatTime(e.at, locale)}</time>
    </TimelineItem>
  ))}
</Timeline>
```

## Figma

| Property | Kind | Values |
|---|---|---|
| `Tone` | Variant (on `_Event`) | `brand` · `success` · `warning` · `danger` · `neutral` |

## Related

| Component | Pick it when |
|---|---|
| `stepper` | The path is fixed and known ahead |
