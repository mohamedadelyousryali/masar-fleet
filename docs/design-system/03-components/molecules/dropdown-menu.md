# dropdown-menu

Components · Molecule

A list of actions that opens from a button: edit, download, delete. Behind a `ghost` icon button (⋯) when there are more than two or three.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/molecules/dropdown-menu.tsx`](../../../../src/components/molecules/dropdown-menu.tsx) | Components › Molecules › dropdown-menu | Not built yet | Beta |

## When to use

- Row and card actions.
- The user menu, a download menu.

**Not for:** one choice out of many that is shown (`select-menu`), navigation (links in the sidebar).

## Anatomy

| Part | What it is | Token |
|---|---|---|
| Trigger | Usually a `ghost` `iconOnly` button | `aria-expanded` |
| Popup | Raised list | `--color-bg-raised`, `shadow-raised`, `rounded-lg` |
| Item | Icon and label | `text-body`, `--color-bg-surface-hover` on focus |
| Destructive item | Last, after a separator | `--color-text-danger` |
| Label, separator | Group a long list | `text-caption` tertiary, hairline |

## Behavior and accessibility

- Arrow keys move, Enter picks, Esc closes and returns focus to the trigger.
- A destructive item opens `alert-dialog` when it can't be undone.

## Code

```tsx
<DropdownMenu>
  <DropdownMenuTrigger render={<Button variant="ghost" iconOnly aria-label={t.more} />}><MoreHorizontal /></DropdownMenuTrigger>
  <DropdownMenuContent align="end">
    <DropdownMenuItem><Pencil />{t.edit}</DropdownMenuItem>
    <DropdownMenuSeparator />
    <DropdownMenuItem variant="destructive"><Trash />{t.delete}</DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>
```

## Figma

| Property | Kind | Values |
|---|---|---|
| — | — | — |

## Related

| Component | Pick it when |
|---|---|
| `select-menu` | The menu picks a value that stays shown |
| `alert-dialog` | The action needs a second look |
