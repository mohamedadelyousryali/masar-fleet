# empty-state

Components · Molecule

Nothing to show here, and why: a dashed edge, an optional icon, a line or two, and a way forward when there is one.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/molecules/empty-state.tsx`](../../../../src/components/molecules/empty-state.tsx) | Components › Molecules › empty-state | Not built yet | Beta |

## When to use

- An empty list, a chart with no data, a record that is missing.

**Not for:** an error (`page-error`), no permission (`no-access`), a message beside content (`alert`).

## Anatomy

| Part | What it is | Token |
|---|---|---|
| Box | The dashed edge | `border-dashed`, `rounded-xl` (`rounded-lg` at sm) |
| Icon | Optional | `icon-size-lg` (sm), `icon-size-xl` (md, lg); tertiary or success |
| Title | What is empty | medium (md, lg), `text-body-strong` (sm) |
| Description | Why, or what to do | `text-body` tertiary (`text-caption` at sm) |
| Action | Optional button or link | the button atom |

## Variants and sizes

| Size | Padding | Use it for |
|---|---|---|
| `sm` | 40 | Inside a card, beside a chart |
| `md` | 64 | A list's whole area |
| `lg` | 80 | A whole page (not found) |

| Tone | Use it for |
|---|---|
| `neutral` | Nothing yet |
| `success` | Nothing because all is well: no open incidents |

## Behavior and accessibility

- Text comes from the dictionaries; the icon is decorative.
- The action, when there is one, is the next step («أمر عمل جديد» / "New work order").

## Code

```tsx
<EmptyState icon={CircleCheck} tone="success" description={ti.empty} />
<EmptyState size="sm" icon={ChartColumn} title={labels.noData} description={labels.noDataHint} />
```

## Figma

| Property | Kind | Values |
|---|---|---|
| `Size` | Variant | `sm` · `md` · `lg` |
| `Tone` | Variant | `neutral` · `success` |
| `Icon` · `Title` · `Action` | Boolean | |

## Related

| Component | Pick it when |
|---|---|
| `alert` | There is content, plus a note |
| `page-error` | Something failed |
