# Sign in & roles

Board: FigJam page "2 · User flows", section "Sign in & roles" (node `48:230`).

## What it is

Everyone signs in once and lands on the page they work from. Office staff use the web app. Drivers use the mobile app. One person has one role, and each role only sees the modules it needs.

## Roles

Order: **Admin > Ops Manager > Dispatcher, Maintenance, Finance**. Drivers are not office users; they use the mobile app.

| Role | Lands on | Modules | Can act | View only |
|---|---|---|---|---|
| Admin | Overview (executive view: cost, risk, fleet health) | 12: Overview, Map, Incidents, Shipments, Messages, Vehicles, Drivers, Maintenance, Fuel, Compliance, Reports, Settings + Users | All | – |
| Ops Manager | Overview (operational view: what needs me today) | 11: Overview, Map, Incidents, Shipments, Messages, Vehicles, Drivers, Maintenance, Fuel, Compliance, Reports | All 11 | – |
| Dispatcher | Shipments, filter "Needs a vehicle" ([shipments.md](shipments.md)) | 6: Shipments, Map, Messages, Incidents, Vehicles, Drivers | Shipments, Map, Messages, Incidents | Vehicles, Drivers |
| Maintenance | Maintenance (broken or due vehicles) | 4: Maintenance, Vehicles, Incidents, Compliance | All 4 | – |
| Finance | Reports (spend by vehicle, fuel, maintenance) | 4: Reports, Fuel, Maintenance costs, Vehicles | Reports | Fuel, Maintenance costs, Vehicles |
| Driver (mobile app) | Today (my shipments, in route order) | 4: Today, Report a problem, Messages, Me | All 4 | – |

Notes:
- Maintenance sees only its own documents in Compliance (Fahas, the periodic inspection). It has no Reports; its numbers are on its own page.
- Finance has no role in the fuel verdict. Ops gives the verdict; Finance sees the results in Reports.
- Retired roles: `owner` and `fuel_controller`. There is no Owner role. New role: `finance`.

## Rules

- One person, one role.
- A higher role can do the work of the roles below it. Ops covers anyone who is absent.
- Dispatcher and Maintenance stay separate roles (they decide different things about taking a truck off the road).
- Landing: people who watch go to a dashboard, people who do go to their queue. Finance → Reports. Driver → mobile app.
- Sidebar: Home first, one fixed order for everyone. Roles only hide items, never reorder them. Mirrored in Arabic.
- Settings: the account menu is for everyone. Workspace settings are Admin only.
- The Admin tunes when alerts fire (Settings → Alert rules); who gets them, escalation, time limits and office hours are fixed in code.
- Deep links return to the requested page after sign-in.
- A page the role cannot open shows a friendly "no access" page with a link to Home.

## Flow: Office sign in

1. Open Masar on the web. (start)
2. Landing page.
3. Tap **Sign in**.
4. Login page: email + password.
   - **Forgot password** (branch from the login page):
     1. Tap **Forgot password**.
     2. Message: "If the email has an account, a one-time link (30 min) is sent." Same message whether or not the email exists.
     3. The link opens a page: set a new password.
     4. Message: "Password saved" → back to the login page (step 4).
5. **Submit**.
6. Decision: credentials valid?
   - **No** → message: wrong email or password (one message for both cases). The email stays filled in. Back to step 4.
     - On the 5th wrong try, or if the account is deactivated → message: locked for 15 min after 5 wrong tries / deactivated account: "Your account is no longer active".
   - **Yes** → lands on the role's home page (end). See the roles table for each role's home.

End states:
- Signed in, on the role's home page (or on the deep-linked page if there was one).
- Locked for 15 minutes.
- Deactivated: cannot sign in.
- Password reset, back on the login page.

## Flow: Driver sign in (mobile app)

1. Open the driver app. (start)
2. Driver login: pick language, enter phone number.
   - **Forgot PIN** (branch from the login screen):
     1. Tap **Forgot PIN**.
     2. Message: a code is sent by SMS to the registered phone.
     3. Enter the code + set a new PIN.
     4. Back to step 3.
3. Tap the 4-digit PIN on the keypad.
4. Decision: phone + PIN valid?
   - **No** → error in the driver's language, phone stays filled in. Back to step 3.
   - **Yes** → lands on **Today**, in the driver's language (end).

Rules:
- 5 wrong PIN tries → locked until the driver uses the SMS code (Forgot PIN).

## Decisions

Roles
- One person, one role: Admin > Ops Manager > Dispatcher, Maintenance, Finance.
  - A higher role can do the work below it. Ops covers anyone absent.
  - Dispatcher and Maintenance stay separate (who takes a truck off the road).
- Fuel: Ops gives the verdict; Finance sees the results in Reports.
- Maintenance sees only its documents (Fahas). No Reports; its numbers are on its page.

Navigation
- Landing: watchers → dashboard, doers → their queue. Finance → Reports. Driver → mobile app.
- Sidebar: Home first, one fixed order. Roles only hide items. Mirrored in Arabic.
- Settings: account menu for everyone; workspace settings Admin only (see [Users & settings](users-and-settings.md)).
- The Admin tunes when alerts fire (Settings → Alert rules); who gets them, escalation, time limits and office hours are fixed in code.

Sign-in
- Password: 5 wrong tries → locked 15 min. One message for wrong email or password.
- Driver PIN: forgot → code by SMS. 5 wrong tries → locked until the code.
- Deep links return after sign-in. No access → friendly page + Home.

## Known gaps in the current code

For orientation only; checked against `main`.

- `roleEnum` in `src/db/schema.ts` still has `owner` and `fuel_controller` and has no `finance`.
- `ROLE_HOME` in `src/lib/auth/role-home.ts`: Admin goes to `settings` (should be Overview), `owner` → reports, `fuel_controller` → fuel. Finance is missing.
- No lockout after 5 wrong passwords or PINs, and no `users.active` / deactivated-account check (Tech backlog item 9).
- Driver PIN is handed out by the admin; Forgot PIN by SMS code does not exist.
- Permissions are not one server-side table; only a few actions check the role (Tech backlog item 1).
- Settings page and demo/login pages list the old roles (`src/app/[lang]/(office)/settings/page.tsx`, `src/app/[lang]/login/page.tsx`, `src/app/[lang]/demo/page.tsx`).
