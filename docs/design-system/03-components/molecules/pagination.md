# pagination

Components · Molecule

The one pagination bar: Rows [20] ······ 1–20 of 147  ‹ 1 2 … 8 ›.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/molecules/pagination.tsx`](../../../../src/components/molecules/pagination.tsx) | Components › Molecules › pagination | Not built yet | Beta |

## When to use

- Under every list that has more than one page (`data-table` uses it).

**Not for:** infinite lists, a list that always fits.

## Anatomy

| Part | What it is | Token |
|---|---|---|
| Rows picker | The page size | `select-menu` |
| Summary | «١–٢٠ من ١٤٧» / "1–20 of 147" | `text-body` tertiary |
| Pages | Previous, numbers with gaps, next | 28px buttons, the current one filled |

## Behavior and accessibility

- Only shows state and reports clicks: the page keeps paging in the URL or in state.
- On a phone the Rows label and the numbers drop out; the picker, the range and ‹ › stay.
- The arrows flip in Arabic.

## Code

```tsx
<Pagination page={p.page} pages={p.pages} size={size} sizes={PAGE_SIZES} summary={summary} locale={locale} labels={t.list} onPage={go} onSize={resize} />
```

## Figma

| Property | Kind | Values |
|---|---|---|
| — | — | — |

## Related

| Component | Pick it when |
|---|---|
| `data-table` | The list also needs search and filters |
