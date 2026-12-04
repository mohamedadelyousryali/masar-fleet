# info-tip

Components · Molecule

A small «i» beside a title that explains how a number is worked out. `TitleWithInfo` puts a title and its «i» on one line.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/molecules/info-tip.tsx`](../../../../src/components/molecules/info-tip.tsx) | Components › Molecules › info-tip | Not built yet | Beta |

## When to use

- Beside a KPI or a chart title whose number needs a definition.

**Not for:** instructions (write them), errors (`alert`).

## Anatomy

| Part | What it is | Token |
|---|---|---|
| Button | The «i» | `icon-size-sm`, tertiary |
| Tooltip | The explanation | the `tooltip` atom |

## Behavior and accessibility

- A real button, so the keyboard reaches it; hidden when printing.

## Code

```tsx
<TitleWithInfo title={t.costPerKm} info={t.costPerKmInfo} label={t.howWorkedOut} />
```

## Figma

| Property | Kind | Values |
|---|---|---|
| — | — | — |

## Related

| Component | Pick it when |
|---|---|
| `tooltip` | The tooltip names a control |
