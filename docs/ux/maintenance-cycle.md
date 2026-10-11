# Maintenance cycle (proposal)

**Status:** proposal, discussed with the product owner in October 2026. Not built yet.

This proposal replaces the work-order flow in [maintenance.md](maintenance.md) once it is approved. It covers the whole cycle: the office, the driver, the workshops, contracts, payment and reports.

## Who owns the workshop list

Masar is used by many companies. Each company adds **its own** workshops and its own contracts with them. Masar does not supply workshops or prices. It gives the company a place to record them and work with them.

A company works with workshops in one of two ways:

| Kind | What it means | How it's paid |
|---|---|---|
| **Contracted** | The company has an agreement with the workshop: agreed prices for a period, usually a year. | One monthly statement covering all of the month's jobs, paid in bulk (for example 30 days after the statement). |
| **No contract** | A workshop used now and then, for example the nearest one in an emergency or in a city where there is no contracted workshop. | Each job's invoice is paid on its own. |

## Who does what

| Who | Role |
|---|---|
| Maintenance (office) | Books the workshop and the day, follows up, enters the quote and the final invoice. |
| Ops Manager | Approves quotes above the first limit. |
| Finance | Approves quotes above the second limit. Reconciles workshop statements and records payments. |
| Driver (app) | Takes the vehicle in and collects it, and confirms each step with one button. |
| Workshop | Has no account. Its details and contract are recorded. Everything it sends (quote, invoice, statement) is entered by the office with a photo attached. |

## 1. Setup (once per workshop)

**Workshop details:**
- Name and branch.
- Internal or external.
- Phone and WhatsApp.
- Location, which is sent to the driver.
- Brands it services.
- Whether it is an authorised dealer, for vehicles still under warranty.

**Contract (optional):**
- **Period:** start and end dates. An alert fires 30 days before the end.
- **Payment:** a monthly statement with payment terms in days, or per invoice.
- **Agreed prices:**
  - Labour rate per hour.
  - Markup on parts (%).
  - A fixed price list for preventive services, by service and vehicle type (for example "oil & filter, light vehicle = X SAR").

**When prices go up:** the old price is never edited. A new price is added with the date it takes effect, once the office approves it. Older orders keep their price, and the contract keeps a history of every price change.

## 2. Work-order cycle (the vehicle)

```
Report → Needs booking → Waiting for vehicle → At workshop (diagnosis, quote, approval)
       → Repairing → Ready for pickup → Collected (closed)
```

### 0. Report: where work comes from
Work comes from any of these:
- A driver reports a fault in the app.
- A fuel check finds a mechanical problem.
- A preventive service falls due.
- An inspection.
- An accident (Najm report).
- The office opens an order directly.

Maintenance then does one of three things: opens a work order, adds the report to an open order for the same vehicle, or closes it as not a problem.

### 1. Needs booking
- **Maintenance picks:**
  - **The workshop.** The system suggests a contracted workshop in the same branch, or the dealer if the vehicle is under warranty.
  - **The day.** This uses the existing suggestion, which skips Fridays and respects workshop capacity.
  - **Whether the vehicle can be driven.** If not, it is marked "needs towing".
- **Cost:**
  - **Preventive:** the price comes from the contract's price list as the expected cost. No quote is needed.
  - **Repair:** the cost is not known yet.
- **The driver** gets a task in the app: "Take the vehicle to workshop X on day Y", with the location and phone number. The driver can answer "I can't make it", and the order goes back to Maintenance to rebook.

### 2. Waiting for vehicle
- When the driver taps **"Arrived at the workshop"**:
  - the vehicle counts as off the road;
  - downtime starts;
  - Maintenance is notified.
- If the day passes with no arrival, Maintenance gets a "late" alert.
- Maintenance can record the arrival itself.

### 3. At workshop: diagnosis, quote, approval (repairs only)
- **Quote:** the workshop sends a quote. Maintenance enters parts and labour and attaches a photo.
- **Checks:** the system compares the quote with the contract (hourly rate, parts markup) and with the last price paid for the same work. A large difference shows a warning.
- **Approval** uses the existing limits:
  - up to the first limit, Maintenance approves;
  - above it, the Ops Manager approves;
  - above the second limit, Finance approves.
- **If rejected:** Maintenance negotiates, moves the vehicle to another workshop, or cancels (the driver collects the vehicle).
- **Preventive orders skip this step,** because the contract price is already approved.

### 4. Repairing
- After approval, Maintenance tells the workshop to start and records the expected ready date.
- **Waiting for parts** is a sub-state of this stage.
- **Extra work found:** the workshop sends an extra quote, which goes through the same approvals (overrun).

### 5. Ready for pickup
- The workshop reports the job done. Maintenance enters:
  - the final cost (parts and labour);
  - the workshop's invoice or job-card number;
  - a photo of it.
- **Overrun:** if the final cost is higher than the approved amount by more than a set percentage, it needs approval.
- **The driver** gets a task: "Collect the vehicle from workshop X".

### 6. Collected
- The driver taps **"Collected the vehicle"** and:
  - enters the odometer;
  - answers "Is the vehicle OK?". A "no" opens a new report linked to the same workshop.
- **Then:**
  - the vehicle is back in service and downtime stops;
  - Maintenance is notified;
  - the order closes.
- **Preventive:** the service schedule updates its last date and odometer.
- **Cost:** it becomes a payable owed to the workshop.
- **Comeback:** if the same fault returns within a set number of days (for example 30), it counts as a comeback against the workshop, as a quality measure.

## 3. Payment cycle (Finance)

Payment is separate from the vehicle. The cost of each order is recorded on the order, but the workshop is paid in bulk.

**Contracted workshop (monthly statement):**
1. Every closed order becomes a payable line for its workshop.
2. At month end the workshop sends a statement.
3. Finance opens **Workshop statements** and picks the workshop and the month.
4. The system lists that workshop's closed, unpaid orders with their amounts.
5. Finance enters the statement number and total. The system shows the reconciliation:
   - lines that match;
   - lines on the statement with no order in the system;
   - amounts that differ.
6. Finance approves the statement. The due date is calculated from the contract terms (for example statement date + 30 days).
7. Finance marks the statement paid, with the date and transfer reference. Every order on it is marked paid.

**Workshop with no contract:** each invoice is paid on its own, from the order.

**Alerts:**
- A statement is past its due date and still unpaid.
- An order closed without an invoice.

The company's accounting stays in its own system. Masar exports Excel files ready to import there.

## 4. Reports

1. **Cost:**
   - by vehicle, vehicle type and workshop, by month;
   - cost per km;
   - preventive vs. repair.
2. **Downtime:**
   - days off the road per vehicle;
   - average time in each stage (booking → arrival → quote → approval → repair → pickup), which shows whether delays are on our side or the workshop's.
3. **Workshop performance:**
   - turnaround;
   - on-time against the expected ready date;
   - quote vs. final cost;
   - price vs. contract;
   - comeback rate.
4. **Payables:**
   - owed per workshop;
   - overdue;
   - paid this month;
   - statements waiting for reconciliation.
5. **Preventive:** share of services done on time.
6. **Contracts:** those ending soon, and the history of price changes.

## 5. Screens

- **Maintenance board** has six columns: Reports, Needs booking, Waiting for vehicle, At workshop, Repairing, Ready for pickup.
- **Driver app:** a "Maintenance task" card on the home screen with the location and an "Arrived" or "Collected" button.
- **Workshops page:** details, contract, prices and their history, performance.
- **Finance: Workshop statements** groups orders as Not billed, On a statement, Paid.

## 6. Notifications

| When | Who |
|---|---|
| Vehicle booked | Driver (task) |
| Driver can't make it | Maintenance |
| Driver arrived / arrival is late | Maintenance |
| Quote above a limit | Ops Manager or Finance |
| Quote approved or rejected | Maintenance |
| Vehicle ready | Driver (task) |
| Vehicle collected / driver says it's not OK | Maintenance |
| Statement overdue | Finance |
| Contract ending in 30 days | Maintenance, Admin |

## 7. Build phases

1. **Driver and stages:**
   - drop-off and pickup tasks;
   - pickup closes the order;
   - notifications.
2. **Workshops and contracts:**
   - workshop details;
   - contract prices with effective dates;
   - preventive orders priced from the contract.
3. **Payables and statements** for Finance.
4. **New reports.**

Each phase changes the database, and those changes are reviewed with the product owner before they are built.

## Open questions

- Should Finance reconcile statements in Masar, or is a payables report plus an Excel export enough?
- Who arranges towing, and is its cost a separate line?
