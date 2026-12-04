# plate-number

Components · Atom

A Saudi vehicle plate drawn like the real one: numbers and letters in two halves, Arabic on top and Latin below. It never mirrors, because the real plate doesn't.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/atoms/plate-number.tsx`](../../../../src/components/atoms/plate-number.tsx) | Components › Atoms › plate-number | Not built yet | Beta |

## When to use

- Wherever a vehicle is named: tables, cards, the map panel, the driver app.
- `row="ar"` or `row="en"` in a dense table: one row, half the height, in the page's language.

**Not for:** a plate inside running text, a breadcrumb or a page title. There, use `plateText(letters, number, locale)`, which returns «ن و و ٢١٢١» / "UUN 2121".

## Anatomy

```
┌─────────┬─────────┐
│  ٢١٢١   │  ن و و  │   Arabic digits · Arabic letters
├─────────┼─────────┤
│  2121   │  U U N  │   Latin digits  · Latin letters (mono)
└─────────┴─────────┘
```

| Part | What it is | Token |
|---|---|---|
| Plate | The rim and fill | `--plate-bg`, `--plate-border`, `rounded-xs` |
| Cells | Number and letter halves | `--plate-text`, `text-caption`, semibold, `tabular-nums` |
| Dividers | Lines between the halves and the rows | `--plate-divider` |

The colors are [component tokens](plate.md): no semantic color fits a plate.

## Variants

| `row` | Shows | Use it for |
|---|---|---|
| — (default) | Both rows, Arabic over Latin | Detail pages, cards, the map panel |
| `"ar"` | The Arabic row only | Dense tables in the Arabic app |
| `"en"` | The Latin row only | Dense tables in the English app |

## Behavior and accessibility

- **Direction:** always `dir="ltr"` inside, so the plate looks the same in Arabic and English pages. Digits never mirror.
- **Themes:** the plate tokens follow Light and Dark, so a column of plates reads as data, not as a row of white boxes.
- **Screen reader:** reads `aria-label`: the number, then the Latin letters ("2121 U U N").
- **Not interactive:** no states. A plate inside a link takes the link's focus.

## Do / Don't

| Do | Don't |
|---|---|
| Pass the Arabic letters with spaces: `"ن و و"` | Pass Latin letters: they are derived |
| `row` in dense tables | Shrink the full plate with `className="scale-75"` |
| `plateText()` inside a sentence | A plate badge inside a line of text |

## Code

| Prop | Type | Default | Description |
|---|---|---|---|
| `letters` | `string` | — | The three Arabic letters, space-separated: `"ن و و"` |
| `number` | `string` | — | The plate number in Latin digits: `"2121"` |
| `row` | `"ar" \| "en"` | — | One row only, in that language |
| `className` | `string` | — | Layout only |

```tsx
<PlateNumber letters={v.plateLetters} number={v.plateNumber} />
<PlateNumber letters={v.plateLetters} number={v.plateNumber} row={locale} />
<h1>{plateText(v.plateLetters, v.plateNumber, locale)}</h1>
```

## Figma

| Property | Kind | Values |
|---|---|---|
| `Row` | Variant | `both` · `ar` · `en` |
| `Letters` · `Number` | Text | text |

Fills, text and lines bind to the `plate/*` variables.

## Related

| Component | Pick it when |
|---|---|
| `badge` | A status next to the plate («شغالة» / "Active") |
| `map-marker` | The vehicle on the map, not its plate |
