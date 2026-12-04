# scroll-area

Components · Atom

A box that scrolls with a thin design-system scrollbar instead of the browser's.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/atoms/scroll-area.tsx`](../../../../src/components/atoms/scroll-area.tsx) | Components › Atoms › scroll-area | Not built yet | Beta |

## When to use

- A small box where a native bar spoils the look: a long menu, a narrow panel.

**Not for:** a page or a table (native scrolling: it keeps its feel on every device and keyboard).

## Anatomy

| Part | What it is | Token |
|---|---|---|
| Viewport | The scrolling area | `focus-ring` on keyboard focus |
| Bar and thumb | 10px, the thumb a pill | `--color-border-default` |

## Behavior and accessibility

- The viewport is focusable so arrow keys scroll it.
- Not used in the app yet: every list keeps native scrolling. Use it only where the native bar is the problem.

## Code

```tsx
<ScrollArea className="h-56 rounded-lg border"><ul>…</ul></ScrollArea>
```

## Figma

| Property | Kind | Values |
|---|---|---|
| — | — | — |

## Related

| Component | Pick it when |
|---|---|
| `table` | The content is a table: its box scrolls natively |
