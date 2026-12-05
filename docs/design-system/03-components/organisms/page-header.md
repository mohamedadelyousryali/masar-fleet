# page-header

Components · Organism

The page's title and its page-level actions, shown in the top bar rather than above the content. A detail page passes `parent` and the title becomes a breadcrumb: Parent › Title, in place of a separate Back link.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/organisms/page-header.tsx`](../../../../src/components/organisms/page-header.tsx) | Components › Organisms › page-header | Not built yet | Beta |

## When to use

- Every office page: its title, and the actions that act on the whole page (New report, Download, Invite user).

**Not for:** filters and table actions (the `data-table` toolbar), a section's own title (a `card` header).

## Anatomy

| Part | What it is | Token |
|---|---|---|
| Title | The page's one `h1`, in the bar's title slot | `text-body`, `font-semibold`, truncates |
| Breadcrumb | `parent-link` › title, with `parent` | `icon-size-sm`, `icon-tertiary` |
| Actions | Buttons in the bar's actions slot | `button` size sm |

## Behavior and accessibility

- A page has one `h1`. A detail page that draws its own big title passes `ownHeading`, and the crumb becomes plain text.
- The breadcrumb is a `nav` named "breadcrumb"; the last crumb has `aria-current="page"`.
- The chevron turns in Arabic. The slots come from `header-actions`.

## Code

```tsx
<PageHeader title={t.reports.title}>
  <Button size="sm" leadingIcon={<Plus />}>{t.reports.new}</Button>
</PageHeader>

<PageHeader title={`WO-${wo.number}`} parent={{ label: t.maintenance.title, href }} ownHeading />
```

## Figma

| Property | Kind | Values |
|---|---|---|
| `Title` | Text | text |
| `Parent` | Boolean | on · off |
| `Actions` | Boolean + Slot | buttons |

## Related

| Component | Pick it when |
|---|---|
| `header-actions` | The two slots it fills |
| `parent-link` | The crumb back to the list |
