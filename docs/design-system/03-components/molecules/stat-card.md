# stat-card

Components · Molecule

The one stat card: icon, label, the number and an optional line under it, in a fixed height so a row of cards lines up.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/molecules/stat-card.tsx`](../../../../src/components/molecules/stat-card.tsx) | Components › Molecules › stat-card | Not built yet | Beta |

## When to use

- Headline numbers above a list or on the Overview.
- A card that filters the list below it (`href`, `active`).

**Not for:** a number inside a table, a chart.

## Anatomy

| Part | What it is | Token |
|---|---|---|
| Card | `card` at sm, 96 tall | |
| Icon | 40px tile tinted by the tone | |
| Label | One line, with an optional `info-tip` | `text-caption` tertiary |
| Value | The number with `figure` | `text-heading` medium |
| Sub | One line under it | `text-caption` |

## Behavior and accessibility

- As a filter it is a link with `aria-current` when on.
- Known gap: tones are `ok · warn · danger · info · muted` with opacity tints; they move to the token names (`success`, `warning`…) with the next colour pass.

## Code

```tsx
<StatCard icon={Fuel} label={t.fuelSpend} value={formatSar(total, locale)} sub={litres} />
```

## Figma

| Property | Kind | Values |
|---|---|---|
| — | — | — |

## Related

| Component | Pick it when |
|---|---|
| `figure` | Only the number is needed |
