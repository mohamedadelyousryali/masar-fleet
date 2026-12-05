# sidebar

Components · Organism

The office navigation: the logo, Home, then the pages grouped by the job (monitor, operate, fleet, maintain, analyze, manage). It folds to icons, and on a phone it opens as a sheet. In Arabic it sits on the right.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/organisms/sidebar.tsx`](../../../../src/components/organisms/sidebar.tsx) | Components › Organisms › sidebar | Not built yet | Beta |

## When to use

- The office shell (`layout/office-sidebar.tsx` fills it with the pages a role can open).

**Not for:** the driver app (its `bottom-nav`), navigation inside a page (`tabs`).

## Anatomy

| Part | What it is | Token |
|---|---|---|
| `SidebarProvider` | Holds open or folded; `Ctrl/⌘ B` toggles | cookie `sidebar_state` |
| `Sidebar` | The column; `variant="inset"`, `collapsible="icon"` in the office | `bg-sunken`, `--sidebar-width` |
| `SidebarHeader` | Logo and app name | `text-body` semibold |
| `SidebarGroupLabel` | A group's name | `text-label` |
| `SidebarMenuButton` | A page link; `isActive` on the open page | 28 px high, `text-body` |
| Count | Waiting items (incidents, maintenance) | `badge` danger · solid |
| `SidebarTrigger` | The fold button in the top bar | `button` ghost · sm · icon only |

## Behavior and accessibility

- Folded, each item shows its name in a tooltip, and counts hide.
- Below tablet it opens as a `sheet` from the start side.
- The fold button and the phone sheet are named in the page's language.
- One order for every role: a role only hides the pages it can't open.

## Code

```tsx
<SidebarProvider defaultOpen={open}>
  <OfficeSidebar … />
  <SidebarInset>
    <SidebarTrigger className="-ms-1" />
    …
  </SidebarInset>
</SidebarProvider>
```

## Figma

| Property | Kind | Values |
|---|---|---|
| `State` | Variant | `open` · `folded` · `phone` |
| `Active` | Text | the open page |
| `Counts` | Boolean | on · off |

## Related

| Component | Pick it when |
|---|---|
| `tabs` | Views inside one page |
| `sheet` | The phone sidebar uses it |
