# sheet

Components · Organism

A panel that slides over the page from a side and holds a whole form: add a user, a workshop, save a report, close a work order. Like a modal: the page behind dims, and Esc or the X closes it.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/organisms/sheet.tsx`](../../../../src/components/organisms/sheet.tsx) | Components › Organisms › sheet | Not built yet | Beta |

## When to use

- A short form that belongs to the page but not to one row (add a workshop, invite a user).
- The phone sidebar (`sidebar` opens in a sheet below tablet).

**Not for:** a yes/no question (`alert-dialog`), a record opened from a row (`side-panel`).

## Anatomy

| Part | What it is | Token |
|---|---|---|
| Overlay | Dims and blurs the page | `bg-overlay`, `backdrop-blur-xs` |
| `SheetContent` | The panel, from `right` · `left` · `top` · `bottom` | `bg-raised`, `shadow-modal`, max 24rem wide from tablet |
| `SheetHeader` | `SheetTitle` + `SheetDescription` | `text-body-large` · `text-body text-tertiary` |
| `SheetFooter` | The buttons, at the bottom | `p-4`, `gap-2` |
| Close | The X in the top corner | `button` ghost · sm · icon only |

## Behavior and accessibility

- Focus moves into the sheet and stays there until it closes; Esc closes it.
- In the office it comes from the end: `right` in English, `left` in Arabic.
- The X is named in the page's language ("Close" / "إغلاق"); `closeLabel` overrides it.
- Under reduced motion it appears without the slide.

## Code

```tsx
<Sheet open={open} onOpenChange={setOpen}>
  <SheetContent className="overflow-y-auto">
    <SheetHeader>
      <SheetTitle>{t.workshops.new}</SheetTitle>
    </SheetHeader>
    …
    <SheetFooter><Button type="submit">{t.save}</Button></SheetFooter>
  </SheetContent>
</Sheet>
```

## Figma

| Property | Kind | Values |
|---|---|---|
| `Side` | Variant | `right` · `left` · `bottom` · `top` |
| `Close button` | Boolean | on · off |

## Related

| Component | Pick it when |
|---|---|
| `alert-dialog` | One question with a confirm and a cancel |
| `side-panel` | The record of a row, beside the list |
