# tooltip

Components · Atom

A name or a short explanation that shows on hover or keyboard focus: an icon button's name, how a number is worked out.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/atoms/tooltip.tsx`](../../../../src/components/atoms/tooltip.tsx) | Components › Atoms › tooltip | Not built yet | Beta |

## When to use

- The name of an `iconOnly` button.
- One sentence of detail (`info-tip` builds on it).

**Not for:** anything essential (write it on the page), anything interactive (a menu or a popover).

## Anatomy

| Part | What it is | Token |
|---|---|---|
| Popup | Dark pill above the trigger | `--color-bg-inverse`, `--color-text-on-inverse`, `rounded-md` |
| Arrow | Points at the trigger | the popup's fill |

## Behavior and accessibility

- Opens on hover and on keyboard focus, closes on Esc. The trigger keeps its own `aria-label`.
- `TooltipProvider` wraps the app once (`[lang]/layout.tsx`).
- `side` flips to stay on screen.

## Code

```tsx
<Tooltip>
  <TooltipTrigger render={<Button iconOnly aria-label={t.download} />}><Download /></TooltipTrigger>
  <TooltipContent>{t.download}</TooltipContent>
</Tooltip>
```

## Figma

| Property | Kind | Values |
|---|---|---|
| `Side` | Variant | `top` · `bottom` · `left` · `right` |
| `Text` | Text | text |

## Related

| Component | Pick it when |
|---|---|
| `info-tip` | The tooltip explains a number beside a title |
