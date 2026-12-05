# data-table

Components · Organism

The one layout for every list page: search, filters and actions on top, the table in the middle, pagination below. Everything lives in the URL (`?q=&<filter>=&page=&size=`).

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/organisms/data-table.tsx`](../../../../src/components/organisms/data-table.tsx) | Components › Organisms › data-table | Not built yet | Beta |

## When to use

- A page that lists records the user searches, filters and pages through (vehicles, drivers, shipments, fuel, incidents, users).

**Not for:** a short table inside a card or panel (`table` alone), a list kept in local state (wrap `table` in `tableBox`, as the Live map does).

## Anatomy

| Part | What it is | Token |
|---|---|---|
| Search | `input` sm with a search icon, 300 ms after the last key | `--control-height` sm |
| Filters | `select-menu` per filter, or a `switch` (`toggle`) | `button` sm |
| Clear | Shows while a filter or search is on | `button` ghost sm |
| Actions | Page buttons at the end | `button` sm |
| Box | The table; only it scrolls, its header sticks | `tableBox`: `rounded-xl`, `border-default`, `shadow-surface` |
| Footer | `pagination` | `PAGE_SIZES` |

## Behavior and accessibility

- Filters and pages add a history entry (Back steps through them); typing replaces it.
- While the next page loads, the rows stay and dim, with a thin brand bar on top.
- Scrolled sideways, the box marks `data-scrolled` and `data-more` so pinned columns cast a shadow.
- No rows: one line from the dictionary in place of the table.

## Code

```tsx
<DataTable
  filters={[{ key: "status", label: t.status, options }]}
  actions={<Button size="sm">{t.add}</Button>}
  summary={summary}
  page={page}
  pages={pages}
  size={size}
  empty={rows.length === 0}
  labels={labels}
>
  <Table>…</Table>
</DataTable>
```

## Figma

| Property | Kind | Values |
|---|---|---|
| `Filters` | Boolean + Slot | dropdowns, a switch |
| `Actions` | Boolean + Slot | buttons |
| `State` | Variant | `rows` · `loading` · `empty` |

## Related

| Component | Pick it when |
|---|---|
| `table` | The table inside, or a short table on its own |
| `pagination` | The footer |
| `side-panel` | A row opens a record beside the list |
