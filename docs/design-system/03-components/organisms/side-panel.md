# side-panel

Components · Organism

A panel that opens beside a table or board when a row or card is clicked: a flagged fuel fill, a work order, a maintenance report. The URL says what is open (`?fill=`, `?wo=`, `?report=`), so a link or Back reopens it.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/organisms/side-panel.tsx`](../../../../src/components/organisms/side-panel.tsx) | Components › Organisms › side-panel | Not built yet | Beta |

## When to use

- A record you look at and act on without leaving the list (Fuel, Maintenance board, Schedule, a vehicle's work orders).

**Not for:** a form that stands alone (`sheet`), a record with its own page and many sections (its detail page).

## Anatomy

| Part | What it is | Token |
|---|---|---|
| `PanelHost` | Wraps the list and the panel; sets the width | `--panel-w` (420 Fuel, 500 Maintenance) |
| `PanelShell` | Runs the slide in and out | 520 ms in, 420 ms out, `cubic-bezier(0.32, 0.72, 0, 1)` |
| `SidePanel` | The panel: full screen on a phone, a bordered column from laptop up | `bg-surface`, `border`, `rounded-xl`, `ms-4` |
| `SidePanelClose` | The X; `corner` pins it to the top corner | `button` ghost · sm · icon only |
| `PanelLink`, `PanelTrigger` | A cell or a card that opens the panel | `focus-ring` |

## Behavior and accessibility

- A click slides an empty panel in at once; the real one takes over the same motion when the server answers.
- Close slides it out first, then changes the URL. Under reduced motion, or below laptop, it opens and closes without a slide.
- The list stays as wide as the row: the panel covers its far edge and the table scrolls under it.
- `SidePanel` takes an `aria-label` (the record's name); the X has its own label from the dictionary.

## Code

```tsx
<PanelHost hasPanel={Boolean(openWo)} width={500}>
  <DataTable …>…</DataTable>
  {openWo && (
    <PanelShell>
      <SidePanel aria-label={`WO-${wo.number}`}>
        …
        <SidePanelClose href={closeHref} label={mt.board.close} corner />
      </SidePanel>
    </PanelShell>
  )}
</PanelHost>
```

## Figma

| Property | Kind | Values |
|---|---|---|
| `Width` | Variant | `420` · `500` |
| `State` | Variant | `open` · `loading` |
| `Close` | Variant | `corner` · `header` |

## Related

| Component | Pick it when |
|---|---|
| `sheet` | A form over the page, not tied to a row |
| `data-table` | The list the panel sits beside |
