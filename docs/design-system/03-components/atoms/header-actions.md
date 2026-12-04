# header-actions

Components · Atom

The top bar's two slots: the page's title and its page-level actions (New report, Download, Invite user). The layout renders them empty; a page portals into them.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/atoms/header-actions.tsx`](../../../../src/components/atoms/header-actions.tsx) | Components › Atoms › header-actions | Not built yet | Beta |

## When to use

- A page's title and the one or two actions that act on the whole page.

**Not for:** filters and table actions (they stay in the page body), anything a phone must always see.

## Anatomy

| Part | What it is | Token |
|---|---|---|
| `HeaderTitle` | Portals into `#header-title` | `text-body` semibold |
| `HeaderActions` | Portals into `#header-actions` | buttons at `sm` |
| `PendingTitle` | The parent's label while it loads | |

## Behavior and accessibility

- Renders nothing until the slot exists (no server render).
- The title is the page's name; keep actions to one primary and one secondary.

## Code

```tsx
<HeaderTitle>{t.reports}</HeaderTitle>
<HeaderActions><Button size="sm">{t.newReport}</Button></HeaderActions>
```

## Figma

| Property | Kind | Values |
|---|---|---|
| — | — | — |

## Related

| Component | Pick it when |
|---|---|
| `page-header` | A page header inside the content area |
