# Masar Fleet: Product audit (PM)

Reviewer: senior PM with Saudi/GCC logistics and fleet experience. Date: 2026-10-14.
Inputs: docs/ux, docs/plans, docs/engineering/decisions.md, src/db (schema and seed), src/domain/**, src/app/[lang]/** pages.
Verdict: this is a strong, opinionated demo with good Saudi-specific instincts (Arabic-first, istimara/fahas/operating card, ZATCA QR on fuel receipts, Najm on accidents, heat-aware servicing). **It cannot take a paying customer yet.** It has no tenants and no way to load a customer's own fleet, and its main data sources (GPS/WASL, places, scores) are simulated.

---

## 1. Modules today vs. how a Saudi fleet actually runs

| Area | What Masar does today | How a real operator works (KSA) | Fit |
|---|---|---|---|
| **Daily dispatch** (Shipments) | Builds the morning plan for the dispatcher. Suggests a vehicle by cheapest insertion, using straight-line distance × 1.3 at 45 km/h and 25 min per stop, with routes ending by 23:00. CSV import accepts only known places. A failed delivery goes back to "Needs a vehicle". | Orders arrive from shippers by Excel, WhatsApp or an ERP, with free-text addresses, Saudi National Address short codes and pins. Trips are a mix of intercity (Riyadh to Dammam, about 400 km) and city stops. City truck-ban hours shape the plan, and so do loading-dock windows. | Medium. The workflow is right, but destinations are limited to the 23 places in `simulator/places.ts` and there is no customer entity. |
| **POD** | `trips.podPhoto` is a **boolean**. No image is kept. | Shippers want a photo of the signed delivery note, the recipient's name, a timestamp and GPS location, sometimes an OTP, and COD amounts for e-commerce. The POD is what gets the operator paid. | Weak. |
| **Driver hours** | Nothing. | TGA rules limit driving time and require rest. Long-haul drivers work 10 to 14 hour days. Overtime goes to payroll under the labour law. | Missing. |
| **Breakdowns** | Incidents for fault codes, tracker silence, driver reports and SOS/impact with a 60 s "I'm OK" check. Time limits of 5/15/30/60 min with escalation. A work order can be opened from an incident. | The driver calls or WhatsApps the supervisor. Next come towing (a "Sat-ha"), a replacement truck, moving the load to another vehicle and telling the customer. | Good skeleton. Missing: towing/replacement vehicle, moving the load, notifying the customer, and SMS/WhatsApp in escalation. |
| **Preventive maintenance** | Four templates (oil, tyres, brakes, AC/cooling), due by km or days. Odometer comes from fuel fills. Quotes of 5,000 SAR or more need Finance approval. Accident work orders keep the Najm and claim numbers. | Heavy fleets service by **engine hours** as well as km. Tyres are the second-largest cost after fuel, and operators keep tyre and parts stock. Oil intervals depend on the OEM. Work is split between their own workshop and dealers. | Medium. "Last service" is matched by **work-order title** (`preventive.ts:76`), which is fragile. There are no engine hours, tyres or parts. |
| **Fuel fraud** | Imports the card company's CSV. Five rules: over-tank, location mismatch (800 m), high consumption (+25% vs. the truck's own baseline), wrong fuel, repeat fill within 3 h. Verdict flow with a 30-day revision window. Driver fills by scanning the ZATCA QR on the receipt. | Fleets use fuel cards from **Aldrees, SASCO, Petromin/NAFT and similar providers**, with a card per vehicle, litre and amount limits, and permitted stations. Fraud is usually siphoning, filling someone else's car, or receipts that don't match the tank. | Good rules, but there is **no fuel-card registry** (card to vehicle/driver, limits). Pump prices are hardcoded. |
| **Document expiry** | Vehicle documents: istimara, insurance, fahas, operating card. Driver documents: licence, iqama, driver card. Flags documents expiring within 30 days, with a 30/60/90 tracker, renewal owner, history and cost. A "Can it work?" card shows what a document holds up. Blocks dispatch on critical documents that have expired. | This is the biggest daily pain in KSA, and a single expired iqama or operating card can stop a truck at a checkpoint. | Strongest module. There are domain bugs (section 3). |
| **Fines / violations** | Nothing. There are no Saher, Naql/TGA or municipality fines. | Saher fines land on the vehicle owner (the company) through Absher Business or Muqeem. Fleets must assign each fine to the driver at the time and deduct it from pay or dispute it. Unpaid fines block istimara renewal and exit/re-entry. | Missing. This is a top-3 buying reason. |
| **Customer SLAs** | Each shipment has an on-time flag that feeds the driver score and reports. There is no customer, contract, SLA target or customer notification. | 3PLs sell to shippers on on-time %, POD turnaround and damage rate, and penalties sit in the contract. Monthly SLA reports go to every client. | Missing. |
| **Monitoring** (map, vehicles, drivers) | The live map polls a **simulator** every 4 s. Vehicle tabs show a fixed 30-day window. The driver score is out of 100 and explains itself. | Real fleets already have a tracker vendor and its portal. Masar must use the vendor's data or it duplicates it. | Demo only until there is a telematics feed. |
| **Reports** | Fleet, fuel, maintenance, shipments and incidents, plus saved reports and a builder. Exports to Excel, CSV and print-to-PDF. | Finance wants cost per km, cost per vehicle and cost-centre exports. Management wants a weekly email. | Good. Scheduled email and a cost-centre code are the gaps. |
| **Users / roles** | Admin, ops manager, dispatcher, maintenance and finance. The driver app uses phone + 4-digit PIN. Changes are audit-logged. | Branch supervisors need access to their own branch only, and some fleets use outsourced drivers through a contractor. | Fine for a pilot, but users are not scoped to a branch. |

---

## 2. Gaps ranked for the first paying customer

### P0: without these, no one can pay

| # | Gap | Why it matters | Smallest viable version |
|---|---|---|---|
| P0-1 | **Multi-tenancy.** There is no company id on any table, and RLS is on with no policies. | Two customers cannot share one deployment, and data could leak between them. | Add `company_id` on every table, plus Postgres RLS policies keyed to the session's company. Alternatively, run one database per customer for the pilot (faster, but doesn't scale). |
| P0-2 | **Loading the customer's own fleet.** No screen or import creates vehicles, drivers, driver assignments or documents. Only the seed does. | Onboarding is impossible without engineering help. | A CSV/Excel importer for vehicles, drivers and documents (with expiry dates), using the Arabic column names fleets already have, with a dry-run preview. Add basic create/edit/deactivate forms. |
| P0-3 | **A real position feed.** Today the only source is the simulator. | Live map, idle alerts, location-mismatch fuel checks, WASL-silent alerts, on-time % and the score all depend on it. | One adapter for the pilot customer's existing tracker vendor (REST pull every 60 s), with a `tracker_devices` table mapping IMEI to vehicle. No hardware sales. |
| P0-4 | **Customers and real addresses.** `trips.destinationId` points to 23 hardcoded places. | Real orders can't be entered. | A `customers` table plus `sites` (name, National Address short code, lat/lng, contact, time window). Drop a pin or paste a Google Maps link. Import lets you create a new site. |
| P0-5 | **Real POD.** It is only a boolean. | POD is how operators invoice their shippers. | Store the photo (object storage, not a Postgres bytea), recipient name, time and GPS. Show it on the shipment and share it by link. |
| P0-6 | **Messages actually go out.** SMS, push and email are console stubs. Invite links only reach the server log. | Invites, PIN resets, escalations and alerts silently fail. | Transactional email (e.g. SES/Postmark), one Saudi SMS gateway (Unifonic or Taqnyat) and FCM push. |
| P0-7 | **A missing critical document should block dispatch.** Today only an expired document that is on file blocks. | Customers will load half their documents, and the trucks without documents will look "compliant". That is a fine and liability risk. | Treat missing as blocking, with a per-company grace flag during onboarding. |
| P0-8 | **Production basics.** | No shipper's or operator's IT team will sign without them. | Saudi-region or GCC hosting (data residency under PDPL), daily backups, files moved to object storage, privacy notice and DPA, and a status page. |

### P1: needed to win renewal and expansion (first 3 to 6 months)

| # | Gap | Why | Smallest viable version |
|---|---|---|---|
| P1-1 | **Traffic fines/violations** | Saher and Naql fines are paid by the company and must be charged back to drivers. A visible ROI. TGA's goods-transport table sets, for example, SR5,000 for no WASL/tracker link or no operating card, SR2,000 for an expired operating card and SR1,000 for an expired driver card ([table](https://qistas.com/legislations/ksa/view/MjE1NzAyMTQ=), [regulation](https://www.tga.gov.sa/Regulations/Read/1542)). | A `fines` table (plate, date and time, location, type, amount, status). Import Absher Business exports by CSV. Auto-match to the driver assigned to the vehicle at that moment. Payroll deduction export. |
| P1-2 | **Fuel-card registry** | Without it, fraud checks can't tell which card belongs to which truck. | `fuel_cards` (provider, number, vehicle/driver, monthly and per-fill limits). CSV presets per provider. Pump prices editable in Settings (they change every month). |
| P1-3 | **Customer SLA and notifications** | 3PL buyers sell on SLA. | SLA target per customer (on-time %, POD within X hours), a monthly PDF per customer, and an optional WhatsApp/SMS message to the consignee with an ETA. |
| P1-4 | **Driver hours and rest** | TGA compliance, fatigue-related accidents, overtime cost. | Derive duty time from ignition on/off and trips. Flag more than X hours driving or less than Y hours rest per day. A weekly report. No rules engine yet. |
| P1-5 | **Branch-scoped roles** | Each branch supervisor should see only their own trucks. | `user.branchIds[]` filter on every list. |
| P1-6 | **Breakdown handling** | It is the most stressful moment of the day. | Add "Tow needed" and "Replacement vehicle" actions to the incident, moving the load to the replacement trip. Notify the customer. |
| P1-7 | **Engine-hours servicing and a real service record** | Heavy trucks, reefers and equipment service by hours. | Store `engineHours`. Link the service to the work order by `serviceKeys` instead of title match. Templates editable per company. |
| P1-8 | **Configurable office hours and weekend** | Many fleets work Sat–Thu or in shifts. The 24/7 cold chain never stops. | Make the per-branch working calendar a setting. |

### P2: valuable, but not before the pilot is live

- Route optimisation with real road times (OSRM or Google), city truck-ban windows and multi-day intercity trips.
- Scheduled email reports, a cost-centre field and an ERP export (SAP, Oracle, Odoo, Microsoft Dynamics).
- Tyre lifecycle (serial number, position, tread depth) and parts inventory.
- Customer portal (track and download POD).
- Reefer temperature monitoring for cold chain.
- MCP/AI access (docs/plans/ai-access.md), already parked. Keep it parked.
- Native driver app (offline, background GPS). The current web driver app is fine for a pilot.

---

## 3. Wrong or risky domain assumptions

1. **Single tenant.** The schema has no company boundary, while maintenance-cycle.md assumes "many companies". Retrofitting later costs more than it does now.
2. **A missing document never blocks** (`block-rules.ts`). Only expired documents that are on file block. The default is backwards for a compliance product.
3. **Fahas is not a blocking document** (`CRITICAL_VEHICLE_DOCS` excludes it). Driving with an expired fahas is a violation. `guide.ts` itself says fahas holds up istimara and operating-card renewal. At least warn hard, and make it configurable per company.
4. **Default validity periods.** An iqama's validity varies (3, 6 or 12 months, depending on what the employer pays), and an expat licence is tied to the iqama. The "10-year licence" default is wrong for most expat drivers. Require the actual expiry date and never infer it.
5. **Driver documents are incomplete.** There is no municipality health card (baladiya, required for food and water distribution), no iqama/national ID number field, no employee id, and no sponsor or contractor field (outsourced drivers are common). The health card is in the spec but not in the enum.
6. **The Saudi exemption is keyed only on `nationality === "SA"`.** GCC nationals and drivers with special status are handled the same way as other expats. This edge case is minor, but the rule should be configurable.
7. **Hardcoded fuel prices** (`OFFICIAL_PRICE_SAR`, "Aramco Jan 2026"). Saudi pump prices are reviewed periodically, so this will drift and silently skew litre estimates and anomaly sums. Litres estimated as total ÷ price are also unreliable when stations sell at different prices.
8. **Fuel verdict suggestions lean towards "fraud".** Repeat fill and over-tank both suggest fraud, but dual-tank trucks, a reefer unit tank, or two partial fills at one station are normal. When high consumption has no explanation, the default is "data_error", which hides real siphoning. Suggest "investigate" instead, and record a tank configuration per vehicle (number of tanks, reefer tank).
9. **Fraud is recorded against the driver only.** Station collusion and card sharing between drivers need a card and station dimension.
10. **Routing assumptions.** Straight line × 1.3 at 45 km/h is too slow for intercity highways (80–100 km/h for trucks) and too fast for Riyadh peak hours. A 23:00 end of day ignores night intercity runs and city truck-ban windows. 25 minutes per stop ignores waiting at DCs, which is often 1–3 hours.
11. **Office hours of Sun–Thu 08:00–17:00 are hardcoded** into escalation and time limits. Operations run on Saturdays and at night.
12. **"WASL silent" comes from Masar's own tracker data** (`integrations/wasl.ts`). WASL compliance depends on whether the *vendor* is relaying data to TGA, which is a separate fact. Label it "tracker silent" until a vendor confirms WASL relay status.
13. **Preventive "last done" is matched by work-order title.** Renaming a work order or entering it in the other language loses the service history.
14. **The driver score uses a simulated "behaviour" input** worth 30 of 100 points. If the score reaches payroll or disciplinary action before real telematics are connected, it creates legal exposure. Hide it, or label it "beta", until the feed is real.
15. **Vehicle master data is too thin.** It has no ownership (owned, leased, rented by the month, which is very common in KSA), cost centre, GVW/axles, reefer flag, tracker IMEI or tank configuration. These drive costs, compliance (heavy vs. light operating card) and fuel rules.
16. **The 27 Feb 2027 TGA deadline is hardcoded** in `guide.ts`. Regulatory dates move, so keep it in config with a source link. The date is right as of Oct 2026: it is TGA's second extension, after 27 Aug 2026 ([Okaz](https://www.okaz.com.sa/local/na/2265504), [Ajel](https://english.ajel.sa/business/transport-authority-extends-deadline-for-road-transport-establishments)).
17. **Document files are stored as bytea in Postgres with a 4 MB cap.** Phone photos and scanned PDFs will exceed it, and the database will grow quickly.

---

## 4. Integrations roadmap

| Order | Integration | Realistic? | How | Rough cost / effort |
|---|---|---|---|---|
| 1 | **Telematics vendor API** (whatever the pilot customer already uses: Teltonika-based local integrators, Arabitra, Ctrack/Inseego, Samsara-type platforms, plus a WASL-certified local vendor) | Yes, and it is the gate for everything else | Pull positions, ignition, odometer, engine hours and fault codes through the vendor's REST API or webhook. Build one adapter per vendor. | 2–4 engineer-weeks for the first vendor, 1–2 for each one after. Most vendors include API access in the subscription; some charge SAR 5–15 per device per month. Hardware, if Masar ever supplies it, costs about SAR 400–1,000 per unit plus a SIM. **Don't sell hardware in year 1.** |
| 2 | **WASL (TGA) relay** | Only through a certified vendor | Fleets with operating cards must stream to WASL through a certified provider. Masar should **show** the vendor's WASL status, not try to become a WASL provider (certification is long and costly). | It comes with the vendor in step 1. |
| 3 | **SMS gateway** (Unifonic, Taqnyat, Msegat) | Yes | Register a sender ID with CITC/CST, which takes 1–3 weeks. Use it for PINs, invites and escalations. | About SAR 0.05–0.10 per SMS, 2–3 dev-days. |
| 4 | **WhatsApp Business API** (via Unifonic, Twilio or 360dialog) | Yes. It is how drivers and consignees actually communicate | Approved templates for the consignee ETA, POD link, driver assignment and expiry reminders. Optionally, an inbound bot for "breakdown" and photos later. | Meta's per-conversation fees (about SAR 0.05–0.20 for utility messages in KSA) plus the BSP fee. 1–2 dev-weeks. Meta business verification takes 1–3 weeks. |
| 5 | **Fuel-card providers** (Aldrees, SASCO, Petromin/NAFT, and similar) | CSV now, API by negotiation | Ship provider-specific CSV presets first (the import already exists). APIs mostly require a commercial agreement, which becomes easier with 5 or more shared customers. | CSV: about 2 days per provider. API: weeks plus a partnership. |
| 6 | **ZATCA** | QR parsing is already done | Phase-2 e-invoicing (Fatoora) only matters **if Masar invoices shippers on the customer's behalf**. Don't build it; export to the customer's ERP or accounting system instead. Masar's own SaaS invoices go through any compliant billing tool. | Avoid for now. |
| 7 | **Elm (Tamm, Muqeem, Absher Business)** | Possible, but commercial and slow | Tamm provides vehicle data and violations, and Muqeem provides iqama status. Access is through Elm's paid business APIs and contracts, which favour larger platforms. Until then, import from their Excel exports. | Subscription contract (estimate tens of thousands of SAR a year), 3–6 months of business development. Year 2. |
| 8 | **Naql / TGA portals** | No public API | Keep the current approach of "guide and deep-link" (`guide.ts`), and store the operating card and driver card numbers and dates. | Free. Already done. |
| 9 | **Najm** | No open API | Store the Najm report number (already done). Photo capture in the driver app is enough. | Already done. |
| 10 | **National Address (SPL)** | Yes, paid API | Geocode the short address codes on customer sites. Google Places is the fallback. | Low cost per lookup. Do it with P0-4. |

---

## 5. Pilot / go-to-market checklist

**Target first customer:** a Riyadh- or Eastern-Province-based 3PL or distributor with **30–150 vehicles**, mixed heavy and light, one to three branches, and an existing tracker vendor. Avoid cold chain and oil-and-gas for the first pilot because they bring extra compliance weight.

**Data import (week 0–1)**
- [ ] Vehicles: plate (Arabic letters and number), sequence number, VIN, type, make/model/year, tank litres, fuel type, branch, ownership.
- [ ] Drivers: name (Arabic and English), phone, nationality, iqama/ID number, licence type, branch, employee id.
- [ ] Documents with **real expiry dates**, with a photo where available. Missing documents are flagged in a cleanup list.
- [ ] Tracker IMEI to vehicle mapping and a vendor API key.
- [ ] Customers and sites, from their order sheets.
- [ ] Six months of fuel-card CSVs to set a consumption baseline per vehicle.

**Onboarding**
- [ ] A 2-hour session in Arabic for each role (dispatcher, maintenance, finance). For drivers, a 10-minute video in Urdu, Hindi, Bengali and Arabic.
- [ ] A WhatsApp group for each branch during the first month.
- [ ] Week-2 and week-4 business reviews: documents fixed, fuel anomalies found, fines matched.

**Roles**
- [ ] Map the customer's org chart onto admin, ops_manager, dispatcher, maintenance and finance. Decide on branch scoping (P1-5).
- [ ] Named owners on their side: one fleet manager as the pilot owner, and finance for fuel verdicts.

**Support**
- [ ] Arabic and English WhatsApp support during Sun–Thu business hours. Escalation phone for P1 incidents.
- [ ] Incident severity: P1 (system down or nothing can be dispatched) responded to within 1 hour.
- [ ] Error monitoring and uptime alerting before go-live.

**Our SLAs to them**
- [ ] 99.5% monthly uptime, daily backups kept for 30 days, data stays in KSA/GCC, data export on exit.

**Success metrics for the pilot (60–90 days)**
- [ ] Zero trucks stopped for an expired document.
- [ ] Fuel spend per 100 km down at least 5%.
- [ ] More than 80% of fines matched to a driver.
- [ ] More than 90% of deliveries with a POD photo.
- [ ] More than 60% of dispatchers using it daily.

**Pricing hypothesis** (to test, not settled)
- Per vehicle per month: **SAR 35–60** for the software, without telematics hardware (local tracking-only vendors charge about SAR 50–100 including the device).
- Tiers:
  - "Comply": documents, fines, maintenance, about SAR 25.
  - "Operate": plus dispatch, POD and fuel, about SAR 45.
  - "Optimise": plus SLA, routing and integrations, about SAR 65+.
- Minimum of 20 vehicles. Annual prepay at a 10–15% discount. A one-off onboarding fee of SAR 3–8k, credited back if they sign annually.
- Pilot: 60 days paid at 50%, converting to a 12-month contract. Avoid a free pilot because it attracts unserious buyers.
- Validate willingness to pay against the ROI story: one avoided impound or a 5% fuel saving on a 50-truck fleet is worth roughly SAR 15–30k a month.

---

## 6. Decisions the founder must make

1. **Who is the first buyer:** a 3PL selling to shippers (needs SLA, POD, customers) or an in-house fleet such as a distributor or contractor (needs compliance, fuel, maintenance)? This choice reorders P0/P1.
2. **Telematics stance:** integrate with existing vendors only (recommended), resell a partner's hardware, or become a WASL-certified provider (not recommended in year 1).
3. **Tenancy model:** a shared database with company_id and RLS, or one database per customer. Decide now, before any data is real.
4. **Hosting and data residency:** a KSA region (e.g. Google Cloud Dammam, Oracle Jeddah, STC Cloud) or another GCC region (e.g. AWS Bahrain/UAE). It affects government-linked and large-enterprise deals.
5. **Default compliance strictness:** should missing or expired documents (including fahas) **block** dispatch or only warn, and can a customer override it?
6. **Fines module scope:** CSV import with driver chargeback now, or wait for Elm/Tamm API access.
7. **Driver app:** stay on the web app for the pilot, or commit to native (needed for background GPS and offline use, if the device feed is weak).
8. **Use of the driver score:** coaching only, or linked to pay and discipline? This has legal and labour-law implications, and it needs real telematics first.
9. **Pricing unit and tiers:** per vehicle or per active driver, hardware in or out, onboarding fee or not.
10. **Messaging channel budget:** WhatsApp first or SMS first. Who pays for the per-message cost (bundled or passed through)?
11. **Whether Masar touches invoicing:** if it bills shippers, ZATCA phase-2 comes into scope. Recommendation: no, export to the ERP instead.
12. **What to cut:** the AI/MCP plan and the maintenance-cycle v2 proposal (drop-off and pickup tasks, multi-level approvals) should wait until P0 is done.
