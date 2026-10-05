# Users & settings

Decided by the product owner (not yet drawn on the FigJam board). Builds on [Sign in & roles](sign-in-and-roles.md).

## What it is

Two places for running the workspace:

- **Users** (sidebar, Admin only): who works in the office app, what role they have, and how they join. A read-only **Roles** tab explains what each role can do.
- **Settings** (from the name menu, everyone): your own account. Admins also see **Workspace**: alert rules and branches.

There is no Settings item in the sidebar any more. Drivers are not managed here; they stay in Drivers.

## Name menu

Clicking your name at the bottom of the sidebar opens a small menu, for every role, mirrored in Arabic:

| Item | Does |
|---|---|
| Language | Switch العربية / English on the same page |
| Theme | Light, dark or system (follows the device) |
| Settings | Opens Settings → Profile |
| Log out | Signs out, back to the login page |

## Users

Two tabs.

**Users tab**: every office user (name, email, role, branch, status), the invites not accepted yet (pending or expired), and the invite form.

**Roles tab** (read-only): one card per role with where it lands, its modules and whether it can act or only view. It is generated from the permission table the server enforces (`src/lib/auth/permissions.ts`), so it can never drift.

### Flow: Invite a user

1. Users → Invite: name, work email, one role, branch (or all branches). (start)
2. **Send invite**.
3. Decision: is the email known?
   - **Already a user** → inline message "… already has an account". Nothing is sent. (end)
   - **Invite already pending** → inline message with **Resend**: a new link, valid 7 days from now. (end)
   - **No** → continue.
4. A pending invite is created, valid **7 days**, and the invite email is sent with a one-time link. (No email provider in the demo: the link is written to the server log, like the password-reset link.)
5. The invitee opens the link → page "Join Masar": email shown, choose a password (8+ characters, twice).
   - Link expired or already used → "This invite has expired or was already used. Ask your admin to send it again." (end)
6. **Set password and sign in** → lands on their role's home page. (end)

Expired invites stay in the list and can be sent again (**Resend**), which issues a new 7-day link. Inviting an email whose invite expired reuses that invite with the new details.

### Flow: Change role or deactivate

1. Users → **Manage** on a user's row → the user's page: role and branch, open work, change history. (start)
2. Change the role or branch, or press **Deactivate account** / **Reactivate account**.
3. Decision: would this leave the company without an active Admin?
   - **Yes** → "Not allowed: the company needs one Admin." Save is disabled. (end)
   - Admins can't deactivate themselves.
4. Decision: does the person hold open work the change takes away? (incidents assigned to them, work orders and shipments they look after)
   - **Yes** → **Hand over open work**: pick who takes it. The Ops Manager is preselected; any active person whose role can act on that work can be chosen. The work moves when you save.
   - **No** → continue.
5. **Save**. Every change is logged (who, what, when) and shown in the user's history.
6. The new access applies on their next request. A deactivated user is signed out at their next click and told "Your account is no longer active". (end)

What counts as "taken away": everything when deactivating; on a role change, only the work the new role can't act on (a Dispatcher promoted to Ops Manager keeps their shipments).

## Settings

Left sub-nav (tabs on a phone):

| Group | Page | Who |
|---|---|---|
| Account | Profile: name (Arabic and English), email, phone | Everyone |
| Account | Notifications: push / in-app on or off | Everyone |
| Account | Password: current + new twice | Everyone |
| Workspace | Alert rules | Admin |
| Workspace | Branches | Admin |

### Flow: Alert rules

1. Settings → Alert rules: the editable thresholds (fuel consumption %, fill-up distance m, service due soon km / days), each with its default and allowed range. (start)
2. Change a value.
   - Outside the allowed range → inline "Allowed min–max. Nothing was saved." The typed value stays.
3. **Impact before you save** appears: how many alerts the new value would have raised next to the current value.
   - Fuel: fill-ups of the last 7 days checked again with both values (the same check the rules engine runs).
   - Service: services that would show as due soon today with both values.
4. **Save** → validated on the server, logged, used for new alerts from the engine's next run (within a minute). (end)

**Back to defaults** asks first and lists every value that would change (from → to); nothing changes until **Reset** is pressed.

Below the form, a read-only **How alerts are handled** block, read from the code constants: who gets each alert type and who is told too, severity and time limit, escalation assignee → Ops Manager → Admin, time limits 5 / 15 / 30 / 60 min (24/7 or office hours only), and office hours Sun–Thu 08:00–17:00 Asia/Riyadh.

### Flow: Add a branch

1. Settings → Branches: the list (city, vehicles, drivers, users, workshops). (start)
2. **Add branch**: name, city, depot location picked on a map (click to drop the pin), workshop name (optional).
3. Decision: is the name unique?
   - **No** → inline "A branch with this name already exists." Everything typed is kept.
   - Missing depot, or outside Saudi Arabia → inline message under the map.
4. Branch added. It shows up in the Shipments and Vehicles filters and the invite form. (end)

A branch that still has vehicles, drivers, users (or waiting invites, shipments, repairs) can't be deleted; only an empty one shows **Delete**, which asks first.

## Decisions

Users
- Admin only, from the sidebar. Drivers stay in Drivers.
- Invite: one role, one branch (or all). Link valid 7 days; expired invites can be resent.
- Already a user → inline message; invite pending → offer Resend.
- The last active Admin can't be removed or downgraded.
- Open work is handed over before a change that takes it away; Ops Manager by default.
- New access applies on the next request; a deactivated user is signed out and told.
- Every change is logged.
- Roles tab is generated from the permission table.

Settings
- Name menu for everyone: Language, Theme, Settings, Log out.
- Account for everyone; Workspace (alert rules, branches) Admin only.
- The Admin tunes when alerts fire (Settings → Alert rules); who gets them, escalation, time limits and office hours are fixed in code.
- Impact preview before saving; Reset asks and lists what changes.
- No Company section, no routing table, no role matrix in Settings (the Roles tab replaces it).

## Implementation notes

- Permissions: modules `users` and `workspace` (Admin only) in `src/lib/auth/permissions.ts`.
- Data: `invites`, `audit_log`, `users.phone / notify_push / notify_in_app`, `branches.city`, `work_orders.owner_user_id` and `trips.owner_user_id` (migration `0006_users_and_settings`). Today's trips are looked after by the branch dispatcher; a work order by whoever opened it.
- Notifications toggles are stored; push delivery itself is Tech backlog item 8.
- An invited person's name is typed once and used in both languages; they can set the Arabic name in Profile.
