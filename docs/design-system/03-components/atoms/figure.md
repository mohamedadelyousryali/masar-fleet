# figure

Components · Atom

A headline value where only the number is big: «١٢٬٠٦٩ ر.س» / "12,069 SAR". The unit, symbol or suffix around it drops to 60% and gets lighter. Text without digits stays as it is.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/atoms/figure.tsx`](../../../../src/components/atoms/figure.tsx) | Components › Atoms › figure | Not built yet | Beta |

## When to use

- The value of a `stat-card` or any big number with a unit.

**Not for:** a number inside a sentence (plain text), a table cell (the table's own size).

## Anatomy

| Part | What it is | Token |
|---|---|---|
| Number | Digits with their separators and sign | the parent's text style |
| Unit | Everything around the number | 0.6em, medium, 80% opacity |

## Behavior and accessibility

- Works for Arabic-Indic and Latin digits.
- Reads as one string to screen readers.

## Code

```tsx
<p className="text-heading font-medium"><Figure value={formatSar(total, locale)} /></p>
```

## Figma

| Property | Kind | Values |
|---|---|---|
| — | — | — |

## Related

| Component | Pick it when |
|---|---|
| `stat-card` | The number belongs to a card with a label and an icon |
