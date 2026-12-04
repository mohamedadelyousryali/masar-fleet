# chart

Components · Molecule

The one frame for every chart (Recharts): each series gets its colour from the chart tokens, and the tooltip and legend draw in the design system's look.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/molecules/chart.tsx`](../../../../src/components/molecules/chart.tsx) | Components › Molecules › chart | Not built yet | Beta |

## When to use

- Every chart in Overview and Reports.

**Not for:** a single share (`progress`), a sparkline in a card (the card's `aside`).

## Anatomy

| Part | What it is | Token |
|---|---|---|
| Container | Sets `--color-<series>` from the config | `--color-chart-1…6` |
| Tooltip | Values on hover | `--color-bg-raised`, `text-caption` |
| Legend | Series names | `text-caption` |

## Behavior and accessibility

- Axes flip in Arabic (`reversed` and `orientation`).
- `accessibilityLayer` lets the keyboard move through points.

## Code

```tsx
<ChartContainer config={config} className="aspect-auto h-64 w-full">
  <BarChart data={data} accessibilityLayer>…</BarChart>
</ChartContainer>
```

## Figma

| Property | Kind | Values |
|---|---|---|
| — | — | — |

## Related

| Component | Pick it when |
|---|---|
| `progress` | One share, no axis |
