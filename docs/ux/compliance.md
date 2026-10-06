# Compliance

Decided by the product owner (the PM/UX pass, October 2026). Built on branch `ux/compliance`.

## What it is & why

Compliance keeps every truck and driver legal to work: the vehicle's documents (Istimara, insurance, Fahas, operating card), the driver's documents (licence, Iqama, health card) and the WASL tracker link. A truck with a blocking problem can't be dispatched. The page answers one question: **"Am I going to be surprised?"** Nothing should expire without someone owning its renewal first.

Who uses it:

| Role | What they do here |
|---|---|
| Ops Manager, Admin | Home of the renewals. Start and record renewals of any document. |
| Maintenance | Same, for Fahas only (they book the inspection). Sees only Fahas. |
| Others with access | View only. No buttons. |

## Terms

| Term | Meaning |
|---|---|
| Blocking | An expired critical document, or WASL silent too long. The vehicle (or driver) can't take a trip until it's fixed. |
| Expiring | Valid, but ends within 30 days. Not blocking yet. |
| In renewal | Someone pressed **Start renewal**. That person is the **owner** of the renewal until it is recorded. |
| Renewed | The new number and expiry were recorded. The block (if any) lifts right away. |

## Page: Compliance (`/compliance`)

Top to bottom (unchanged layout, new parts marked **new**):

1. **Numbers**: blocked vehicles, blocked drivers, WASL problems, expiring in 30 days.
2. **Score** card with the categories.
3. **What to do next**: blocking first, then expired, then expiring. A row in renewal says **"In renewal · {owner}"** (**new**: the owner's name).
4. **Blocked** card (vehicles and drivers, with their reasons; each reason links to its document).
5. **WASL** card.
6. **Expiry tracker**: windows **Expired · 30 · 60 · 90 days · In renewal** (**new** last chip, with a count) and **All · Vehicles · Drivers**. A row in renewal shows the owner and since when. **Download** (**new**) saves the rows on screen as CSV (document, number, vehicle or driver, expiry, Hijri, days, status, in renewal by).

## Page: Document (`/compliance/documents/[id]`)

1. Header: plate (links to the vehicle), "Renew {document}", who it belongs to, status badge.
2. Blocking banner when the expired document stops the vehicle or driver.
3. **Current document** card: number, expiry (Gregorian and Hijri), days left. If in renewal: **"Renewal started by {owner} {when}"**.
4. **Can it work?** card (**new**): the live block state of the vehicle (or driver) this document belongs to.
   - Clear → "{who} can take trips." (green)
   - Still blocked → "{who} is still blocked by:" + the reasons, each linking to its own document (or the WASL card).
5. **Record renewal** card: Start renewal (step 1, optional) → new number, new expiry (default: standard validity from the old expiry or today), upload (simulated) → **Save renewal**.
6. **History** card (**new**): every step with who and when: renewal started, renewed (old expiry → new expiry, new number). Seeded documents without logged steps show their last renewal date only.

## Flow 1 · A document is about to expire

1. 90 / 60 / 30 days before: it appears in the tracker (dashed: the system moves it between windows every day).
2. 30 days before: it's in **What to do next** and counted in "Expiring in 30 days".
3. Someone opens it → **Start renewal**. They are now the owner; everyone sees "In renewal · {owner}".
4. The new document arrives → Flow 2.
5. Nobody started it and the day passes → it becomes **Expired**. If it's critical, the vehicle or driver is **blocked** (Dispatch refuses them) and it jumps to the top of What to do next.

## Flow 2 · Record a renewal

1. Document page → new number, new expiry → **Save renewal**.
   - Number empty → "Enter the new document number."
   - Expiry not in the future → "The new expiry date must be in the future."
2. Saved → the rules run at once (no waiting for the next heartbeat):
   - The document becomes Valid and leaves What to do next.
   - **Can it work?** turns green, or lists what still blocks it (e.g. the driver's licence is also expired).
   - A related compliance incident resolves on its own.
3. History gets the line "Renewed by {name}: valid until {old} → {new}".

## Flow 3 · A blocked truck is needed today

1. Dispatch refuses the truck and says why (↗ Shipments flow), with a link to Compliance.
2. Compliance → Blocked card → the reason → its document → Flow 2.
3. **Can it work?** turns green → back to Dispatch.

## Decisions

- No document is deleted or replaced; a renewal updates it and History keeps the old expiry.
- Start renewal is optional: you can record a renewal straight away. It exists so the team can see who owns an expiring document.
- One owner per renewal: the first person who starts it. Anyone with edit rights can still record it.
- WASL can't be "renewed": it fixes itself when the tracker reports again. Its incident handles the follow-up (↗ Incidents).
- Download is CSV of what's on screen (same filters). The full fleet report lives in Reports.
- Maintenance sees and renews Fahas only; the score stays the fleet's.
