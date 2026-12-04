# table

Components · Molecule

The one table: a `<table>` that styles its own header and body cells, so a page keeps writing native `<tr>`, `<th>` and `<td>`. Its rows hold badges, plates and buttons, so it is a molecule.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/molecules/table.tsx`](../../../../src/components/molecules/table.tsx) | Components › Molecules › table | Not built yet | Beta |

## When to use

- A list of things with the same facts in columns.
- Inside `data-table` (search, filters, pages) or a card.

**Not for:** facts about one thing (`description-list`), a layout grid.

## Anatomy

| Part | What it is | Token |
|---|---|---|
| Header | `TableHeader`: tinted or plain | `--color-bg-neutral-subtle`, `--color-text-tertiary`, `text-body-strong` |
| Body | `TableBody`: a hairline between rows | `divide-subtle` |
| Cells | Padding from `size` and `inset` | the spacing scale |
| Row link | `tableRowLinkClass`: the whole row opens the item | hover tint, `has-[a:focus-visible]` |

## Variants and sizes

| Size | Row | Use it for |
|---|---|---|
| `md` | 12 above and below | Lists |
| `sm` | 10 | Boards, panels, reports |
| `xs` | 4, caption text | A preview of an imported file |

| Inset | Side padding | Use it for |
|---|---|---|
| `md` | 12 | Many columns |
| `lg` | 16 | Few columns |

## Behavior and accessibility

- No scrolling wrapper: the page's box scrolls, so a sticky header sticks to it.
- The cell rules sit in `:where()`, so a class on one cell (text-end, a wider empty row) wins.
- Headers never wrap; `nowrap` keeps body cells on one line too.

## Code

```tsx
<Table inset="lg" nowrap>
  <TableHeader><tr><th>{t.plate}</th><th>{t.status}</th></tr></TableHeader>
  <TableBody>{rows.map((r) => <tr key={r.id} className={tableRowLinkClass}>…</tr>)}</TableBody>
</Table>
```

## Figma

| Property | Kind | Values |
|---|---|---|
| `Size` | Variant | `xs` · `sm` · `md` |
| `Inset` | Variant | `md` · `lg` |
| `Header` | Variant | `tinted` · `plain` |

## Related

| Component | Pick it when |
|---|---|
| `data-table` | The table needs search, filters and pages |
| `description-list` | One thing's facts |
