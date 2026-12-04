# description-list

Components · Molecule

A list of facts: the label at the start, the value at the end, a hairline between rows. A vehicle's details, a shipment's customer and window, a document's number and expiry.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/molecules/description-list.tsx`](../../../../src/components/molecules/description-list.tsx) | Components › Molecules › description-list | Not built yet | Beta |

## When to use

- Read-only facts about one thing on its page or in a panel.

**Not for:** data to compare across many things (`table`), a form (`field`).

## Anatomy

| Part | What it is | Token |
|---|---|---|
| List | A `<dl>` with a hairline between rows | `divide-y`, `--color-border-default` |
| Row | Label and value on one line | padding 8 (compact) or a 44px row with an icon |
| Label | The fact's name | `--color-text-tertiary` |
| Value | The fact, aligned to the end | `text-end`; `font-mono` and `dir="ltr"` for codes |

## Variants and sizes

| Row | Use it for |
|---|---|
| compact (no icon) | A detail page or a card |
| with `icon` (44 tall) | A short list in a panel, the map |

## Behavior and accessibility

- A `<dl>` of `<div>`s, so screen readers pair each label with its value.
- Codes, plates and numbers that never mirror take `valueDir="ltr"`.

## Code

```tsx
<DescriptionList className="text-body">
  <DescriptionRow label={t.driver}>{name}</DescriptionRow>
  <DescriptionRow label="VIN" valueDir="ltr" valueClassName="font-mono text-caption">{v.vin}</DescriptionRow>
</DescriptionList>
```

## Figma

| Property | Kind | Values |
|---|---|---|
| `Icon` | Boolean + Instance swap | an icon |
| `Label` · `Value` | Text | text |

## Related

| Component | Pick it when |
|---|---|
| `table` | Many things, the same facts each |
| `card` | The list needs a title and a box |
