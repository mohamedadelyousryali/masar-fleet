# Maintenance cycle (proposal)

**Status:** proposal, discussed with the product owner in October 2026. Not built yet.

This proposal replaces the work-order flow in [maintenance.md](maintenance.md) once it is approved. It covers the whole cycle: the office, the driver, the workshops, costs and reports.

## Who owns the workshop list

Masar is used by many companies. Each company adds **its own** workshops: name, branch, phone and location. Masar does not supply workshops or prices.

Contracts, agreed prices and payment terms stay between the company and its workshops, outside Masar. Masar records what each job cost, so the company can report on it and pay from its own system.

## Who does what

| Who | Role |
|---|---|
| Maintenance (office) | Books the workshop and the day, follows up, enters the quote and the final invoice. |
| Ops Manager | Approves quotes above the first limit. |
| Finance | Approves quotes above the second limit. Uses the cost reports and Excel exports. |
| Driver (app) | Takes the vehicle in and collects it, and confirms each step with one button. |
| Workshop | Has no account. Its details are recorded. Everything it sends (quote, invoice) is entered by the office with a photo attached. |

## 1. Setup (once per workshop)

**Workshop details:**
- Name and branch.
- Internal or external.
- Phone and WhatsApp.
- Location, which is sent to the driver.
- Brands it services.
- Whether it is an authorised dealer, for vehicles still under warranty.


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
  - **The workshop.** The system suggests a workshop in the same branch, or the dealer if the vehicle is under warranty.
  - **The day.** This uses the existing suggestion, which skips Fridays and respects workshop capacity.
  - **Whether the vehicle can be driven.** If not, it is marked "needs towing".
- **Cost:**
  - **Preventive:** the expected cost is the last price paid for the same service. No quote is needed.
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
- **Check:** the system shows the last price paid for the same work. A large difference shows a warning.
- **Approval** uses the existing limits:
  - up to the first limit, Maintenance approves;
  - above it, the Ops Manager approves;
  - above the second limit, Finance approves.
- **If rejected:** Maintenance negotiates, moves the vehicle to another workshop, or cancels (the driver collects the vehicle).
- **Preventive orders skip this step** unless the price is well above the last one.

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
- **Cost:** the final cost and invoice number stay on the order for reports.
- **Comeback:** if the same fault returns within a set number of days (for example 30), it counts as a comeback against the workshop, as a quality measure.

## 3. Costs

Masar does not pay workshops. Each closed order keeps its final cost (parts and labour), the workshop's invoice number and a photo. Finance exports the costs per workshop and month to Excel and pays from the company's own system.

**Alert:** an order closed without an invoice.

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
   - comeback rate.
4. **Workshop costs:** total per workshop per month, with the invoice numbers, exportable to Excel.
5. **Preventive:** share of services done on time.

## 5. Screens

- **Maintenance board** has six columns: Reports, Needs booking, Waiting for vehicle, At workshop, Repairing, Ready for pickup.
- **Driver app:** a "Maintenance task" card on the home screen with the location and an "Arrived" or "Collected" button.
- **Workshops page:** details, location, performance.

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

## 7. Build phases

1. **Driver and stages:**
   - drop-off and pickup tasks;
   - pickup closes the order;
   - notifications.
2. **Workshops:** phone, location and brands, sent to the driver with the task.
3. **New reports,** including workshop costs.

Each phase changes the database, and those changes are reviewed with the product owner before they are built.

## Open questions

- Who arranges towing, and is its cost a separate line?
