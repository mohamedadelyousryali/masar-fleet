# textarea

Components · Atom

A text field for more than one line: a note, a reason, a reply. It looks like `input` and takes free text in Arabic, English or both.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/atoms/textarea.tsx`](../../../../src/components/atoms/textarea.tsx) | Components › Atoms › textarea | Not built yet | Beta |

## When to use

- **Free text that can run past one line:** a reason for cancelling, a note on a fuel fill, a message to a driver, what the driver did at the workshop.
- **Text the reader needs to see whole while writing it**, so they can check it before sending.

## When not to use

| Instead of a textarea | Use |
|---|---|
| One short value: a name, an invoice number, a plate | `input` |
| A choice from a known list | `select-menu`, chips or radios |
| A chat composer with attachments | The composer in `maintenance/note-composer.tsx` (a molecule: its frame holds the field and the files) |
| Rich text (bold, lists, links) | Nothing yet: Masar stores plain text |

## Anatomy

```
╭───────────────────────────────╮  ← border: --color-border-control, radius --control-border-radius
│ Front tyre worn on the inside │  ← text: text-body, --color-text-default
│ edge.                         │     padding: --control-padding-x · --spacing-2
│                             ⟋ │  ← resize handle (fixed height, pointer devices only)
╰───────────────────────────────╯  fill: --color-bg-surface
```

| Part | What it is | Token |
|---|---|---|
| Field | A native `<textarea>` | `--color-bg-surface`, `--color-border-control`, `--control-border-radius` |
| Text | What the user types | `text-body` (`md`) or `text-body-large` (`lg`), `--color-text-default` |
| Placeholder | A hint shown while empty | `--color-text-placeholder` |
| Resize handle | Lets the user drag a fixed-height field taller | Browser-drawn |

## Variants and tones

A textarea has one look, so it has no `variant` or `tone`. What changes is its height:

| Height | Props | Use it for |
|---|---|---|
| Fixed (default) | `rows` | Office forms. The user can drag it taller on a pointer device |
| Grows with the text | `rows` + `maxRows` | Touch screens and the driver app, where dragging a handle is hard. It grows from `rows` to `maxRows` lines, then scrolls |

## Sizes

| Size | Height | Padding | Icon | Text style | Use it for |
|---|---|---|---|---|---|
| `md` (default) | `rows` lines + padding (2 rows: 56) | `--control-padding-x` · `--spacing-2` | — | `text-body` | Office forms |
| `lg` | `rows` lines + padding (2 rows: 70) | `--spacing-3` · `--spacing-2_5` | — | `text-body-large` | The driver app |

The height is set by `rows`, not by `--control-height`. With `py` at `--spacing-2`, the first line sits where an `md` input's text sits on tablet and mobile (10px from the top edge). `lg` uses 16px text, so iOS doesn't zoom the page when the field takes focus.

## States

| State | Background | Text | Border | Icon |
|---|---|---|---|---|
| `default` | `--color-bg-surface` | `--color-text-default`; placeholder `--color-text-placeholder` | `--color-border-control` | — |
| `hover` | `--color-bg-surface` | `--color-text-default` | `--color-border-control-hover` | — |
| `focused` | `--color-bg-surface` | `--color-text-default` | `--color-border-focus` + `focus-ring` | — |
| `error` | `--color-bg-surface` | `--color-text-default` | `--color-border-danger` (also on hover and focus) | — |
| `disabled` | `--color-bg-sunken` | `--color-text-disabled` | `--color-border-subtle` | — |
| `readOnly` | `--color-bg-sunken` | `--color-text-default` | `--color-border-default` (no hover) | — |

There is no `pressed` or `loading` state. While a form submits, disable its button, not the field.

## Behavior

- **Screens:** the side padding follows `--control-padding-x` (10 desktop, 12 tablet and mobile) and the corners `--control-border-radius`. No `tablet:`/`laptop:` classes inside.
- **Height:** `rows` sets the empty height (default 3). With `maxRows` the field grows line by line with `field-sizing: content` up to `maxRows`, then scrolls; its height is set by CSS, so nothing jumps when the page loads with text in it. A browser without `field-sizing` keeps the `rows` height and scrolls.
- **Resize:** a fixed field drags taller only (`resize: vertical`), never wider, so it can't break the layout. On touch screens (`pointer: coarse`) and on a growing field the handle is off.
- **Text direction:** `unicode-bidi: plaintext`. Each paragraph takes the direction of its first strong letter, so an English line in an Arabic note reads left to right and the next Arabic line reads right to left. An empty field keeps the page's direction, so the placeholder and caret start on the right in Arabic. `dir="auto"` was rejected: on an empty field it falls back to LTR, which puts the Arabic placeholder and caret on the left.
- **Themes:** Light and Dark come from the tokens.
- **Long text:** wraps; it never scrolls sideways.

## Accessibility

| | |
|---|---|
| Role | A native `<textarea>`: a multi-line text box |
| Keyboard | Tab in and out; Enter makes a new line (it never submits the form) |
| Screen reader | Reads the label, then the text. Always give it a `<label htmlFor>` or `aria-label`; a placeholder isn't a label. With `invalid`, it says "invalid entry" and reads the error text through `aria-describedby` |
| Contrast | Text `--color-text-default` on `--color-bg-surface` and on `--color-bg-sunken` passes 4.5:1 in Light and Dark. The focus and danger borders pass 3:1. `--color-border-control` is 4.65:1 (Light) / 6.27:1 (Dark) at rest and `--color-border-control-hover` 7.16:1 / 10.57:1 under the pointer, so the edge alone passes the 3:1 that WCAG 1.4.11 asks of a control |
| Touch target | Two rows or more is taller than 44 on every screen |

Text fields match `:focus-visible` on a mouse click too, so the focus ring also shows after a click. That is how browsers mark the field that takes typing.

## Content

| | Arabic | English |
|---|---|---|
| Label | A noun or a question: «سبب الإلغاء»، «إيه اللي اتعمل؟» | "Reason for cancelling", "What was done?" |
| Placeholder | An example, not the label: «مثلًا: الورشة قفلت» | "e.g. the workshop closed" |
| Error | What to do: «اكتب السبب» | "Write the reason" |

The label, placeholder and error text come from `ar.json` / `en.json` through props, never from the component.

## Do / Don't

| Do | Don't |
|---|---|
| Give every textarea a label | Use the placeholder as the only label |
| Use `maxRows` on touch screens | Leave a fixed 2-row field for a driver to drag with a finger |
| Set `invalid` and `aria-describedby` together | Turn the border red with a class |
| Use `maxLength` to cap what the server stores | Add a counter inside the atom: it belongs to the Field molecule |
| Let the field keep the page direction | Set `dir="auto"` on it |

## Code

| Prop | Type | Default | Description |
|---|---|---|---|
| `size` | `"md" \| "lg"` | `"md"` | `md` for office forms; `lg` for the driver app (16px text) |
| `rows` | `number` | `3` | Lines it shows when empty |
| `maxRows` | `number` | — | Grow with the text up to this many lines, then scroll. Leave out for a fixed height |
| `invalid` | `boolean` | `false` | Draws the error state and sets `aria-invalid` |
| `disabled` | `boolean` | `false` | Native: greyed out, not focusable, not sent with the form |
| `readOnly` | `boolean` | `false` | Native: focusable and copyable, can't be changed |
| `maxLength` | `number` | — | Native: the most characters it takes |
| …all native `<textarea>` props | | | `value`, `onChange`, `required`, `placeholder`, `autoFocus`, `onPaste`, `id`, `aria-*`… pass through |

```tsx
// An office form field.
<label htmlFor="reason" className="text-body-strong">{mt.wo.reasonLabel}</label>
<Textarea
  id="reason"
  maxLength={300}
  value={reason}
  onChange={(e) => setReason(e.target.value)}
  invalid={!!error}
  aria-describedby={error ? "reason-error" : undefined}
/>
{error && <span id="reason-error" className="text-caption text-danger">{error}</span>}

// The driver app: larger text, grows with what they type.
<Textarea id="wo-note" size="lg" rows={2} maxRows={6} maxLength={500} required />
```

## Figma

| Property | Kind | Values |
|---|---|---|
| `Size` | Variant | `md` · `lg` |
| `State` | Variant | `default` · `hover` · `focused` · `error` · `disabled` · `read-only` |
| `Value` | Text | text (empty shows the placeholder) |
| `Placeholder` | Text | text |

- Side padding binds to Responsive › `control/padding-x` (`md`), corners to `control/border-radius`; top and bottom padding to `spacing/2` (`md`) or `spacing/2_5` (`lg`).
- Height is hug contents with a minimum of the `rows` height; draw 2 or 3 rows.
- The resize handle isn't drawn: it is browser chrome.

## Related

| Component | Pick it when |
|---|---|
| `input` | The answer fits on one line |
| Field (molecule, not built yet) | You need the label, hint, counter and error wired around it |
| `note-composer` | The note carries files too |
