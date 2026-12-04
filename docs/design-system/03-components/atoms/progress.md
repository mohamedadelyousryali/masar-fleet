# progress

Components · Atom

A share of a whole, drawn as a pill: one part (fuel left, a share of the spend) or several parts side by side (vehicles by state, fuel vs maintenance).

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/atoms/progress.tsx`](../../../../src/components/atoms/progress.tsx) | Components › Atoms › progress | Not built yet | Beta |

## When to use

- A share that reads at a glance next to its number.

**Not for:** a step path (`stepper`), a wait with no known end (`spinner`).

## Anatomy

| Part | What it is | Token |
|---|---|---|
| Track | The whole; shows the empty part when `track` | `--color-bg-neutral-subtle`, `rounded-full` |
| Part | One share, its fill from the caller | a semantic bg class |

## Variants and sizes

| Size | Height | Use it for |
|---|---|---|
| `xs` | 6 | Inline beside a number |
| `sm` | 8 | A row in a card |
| `md` | 10 | A card's headline bar |
| `lg` | 12 | A split bar with its legend |

## Behavior and accessibility

- With `label` it is a `progressbar` with its value; without, it is decorative and the number beside it says the same.
- `gap` puts 2px between parts so close colours stay apart.

## Code

```tsx
<Progress size="xs" className="w-20" parts={[{ value: fuelPct, className: "rounded-full bg-success-solid" }]} />
<Progress size="lg" track={false} gap max={total} parts={[{ value: fuel, className: "bg-chart-1" }, { value: maint, className: "bg-chart-2" }]} />
```

## Figma

| Property | Kind | Values |
|---|---|---|
| `Size` | Variant | `xs` · `sm` · `md` · `lg` |
| `Track` · `Gap` | Boolean | |

## Related

| Component | Pick it when |
|---|---|
| `stepper` | The steps matter, not the share |
