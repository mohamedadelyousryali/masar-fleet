# list-row

Components · Molecule

One tappable row inside a list: a notification in the bell, a vehicle in a picker. The whole row is the target.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/molecules/list-row.tsx`](../../../../src/components/molecules/list-row.tsx) | Components › Molecules › list-row | Not built yet | Beta |

## When to use

- **A list in a popover or a panel** where each row opens or picks one thing.
- **A row that is a link** (an incident on a driver page): `listRowClass()` on the `<Link>`.

## When not to use

| Instead of a list-row | Use |
|---|---|
| A table row | `table` / `data-table` (the row links through its action cell) |
| A menu of commands | `dropdown-menu` |
| A big item the user opens as a whole | `card` as a link or button |

## Properties

| Property | Values | Default | What it does |
|---|---|---|---|
| `selected` | boolean | `false` | The row picked now: the brand tint. |
| `unread` | boolean | `false` | A row not seen yet: the brand tint. |

`listRowClass({ selected, unread, className })` gives the same classes for a `<Link>`.

## States

default · hover and focused (`bg-surface-hover`, inset focus ring) · selected · unread · disabled.

## Accessibility

- A `<button type="button">`. In a listbox pass `role="option"` and `aria-selected`.
