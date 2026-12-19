# Instructor acceptance: implementation and handoff

20 October 2026. Same repository and `school-portal` branch. This is a functional browser-local demo, not a deployed payment backend.

## Run and locate

Project on Harre's machine: `C:\Users\harre\Projects\DriveJe-Portal`.
Geraldo uses his existing clone, stops the old server, then:

```powershell
git pull origin school-portal
npm run portal:demo
```

Open http://127.0.0.1:4181/portal. Node 22+; no install, Firebase setup or build needed for this demo. Localhost is per computer, not a shared public deployment. Refresh the page after pulling. Existing browser data migrates; Reset demo starts the walkthrough below from scratch.

## What is implemented

School acceptance and instructor acceptance are different decisions:

```text
School accepts booking -> first payment due -> payment confirmed
  -> qualified nominee: pending instructor request
  -> missing/inactive/unqualified nominee: Needs assignment queue
Pending request -> nominated instructor accepts -> eligibility checks -> book
Pending request -> declines with reason -> admin reassigns -> new request
Later instalment -> stage payment notification, existing acceptance retained
Payment reversed -> new bookings blocked for that stage + future lesson review
```

`demo/portal/acceptance.js` wraps `operations.js` and `model.js`. It has no DOM or Firebase dependency and returns a cloned updated state. `acceptance-ui.js` renders requests and actions. `app.js` is the localStorage adapter, with startup/storage-event migration and persistence after successful commands. `scripts/demo-server.mjs` serves an explicit static allowlist and blocks outbound browser connections. Real API authorization remains untouched.

Enrolment status, payment records, assignment status and teaching eligibility remain separate. A paid learner may be accepted but still lack registration, theory, LDL or training requirements. Both admin and instructor schedule/reschedule commands require an accepted current assignment and the chosen instructor must match it. Existing school-hour, payment, qualification, vehicle, clash and entitlement checks still run. Acceptance is once per assignment, not once per instalment. It never times out into automatic acceptance.

Pending requests appear first in New learners. Navigation and Today show pending counts. Instructors see package names and payment eligibility, not amounts. Admin Instructor assignments contains Needs assignment, future lessons needing review and duplicate-payment replay controls. Reassignment preserves historical lessons, flags future ones, and requires a new acceptance. Reschedule or cancel each flagged lesson after review; a payment reversal does not silently cancel it or issue a refund.

## Data and event contracts

Assignment records: `id`, `schoolId`, `enrolmentId`, `instructorId`, `version`, `triggerEventId`, `status`, `requestedAt`, `decidedAt`; decisions add `decidedBy` and `reason`. Reassignment marks the previous record superseded with `supersededAt`, preserving its original decision and reason. Learners point to their current assignment ID/version; stale and wrong-instructor decisions fail.

States: waiting-payment -> pending -> accepted or declined. No suitable nominee produces needs-assignment. Reassignment supersedes an existing record and creates a new pending request if there is a confirmed payment; otherwise it waits for payment.

Workflow events have stable stored IDs, type, school/enrolment IDs and timestamp. Types: PaymentConfirmed, AssignmentRequested, AssignmentAccepted, AssignmentDeclined, AssignmentSuperseded, PaymentReversed, StageReady. Each transition is visible in audit history. Payment receipts retain the source event ID and original demo command payload. Replay with the same event ID/enrolment/stage/amount is a no-op; conflicting identity or amount fails. Manual records generate a unique event ID; replay simulates repeated delivery of that same event. Two separately entered manual receipts are not automatically treated as the same external transaction.

Legacy migration uses `assignmentSchema: 1` without deleting version-2 demo storage. Existing active/completed paid learners with suitable instructors receive explicitly marked legacy opening accepted assignments; unpaid/pending enrolments do not. New walk-ins clear inherited assignment fields. Migration is idempotent. This is a presentation migration, not a production data migration policy.

## Future automated Firebase implementation (not connected here)

```text
Verified provider webhook / authorized manual payment API
 -> normalize PaymentConfirmed with provider event ID + order/stage identity
 -> Firestore transaction: dedupe event, validate enrolled snapshot,
    update payment ledger, create assignment/request, append audit + outbox
 -> outbox worker: deliver instructor notification; retry independently
 -> instructor API: authenticate + school/role/nominee check,
    compare assignment version, transact decision + audit + outbox
 -> scheduling API: recompute payment/acceptance/prerequisites,
    atomically reserve instructor, vehicle and learner time slots
```

Verify provider signatures and payment status server-side; bind the provider order to the enrolment, school, immutable package version and instalment. Validate integer-sen amount and currency; do not trust browser payment flags or a return URL. Persist provider transaction identity as well as event IDs to handle different notifications for the same transaction. Route mismatched, late and out-of-order events to an exception queue; do not discard financial evidence.

Use a transaction and durable unique keys for processed events/assignment versions. Save ledger + request + audit + notification outbox atomically. The worker records attempts, delivery status and next retry; delivery failure must not undo payment or create another assignment. The inbox is derived from persisted requests, so it works even if push/email fails. Use deduplicated delivery keys and a staff-scoped read projection excluding amounts and other schools' data.

All commands authenticate on the server and check school membership, role, instructor activity/qualification and current assignment version again. Handle concurrent accept/reassign and reversed-payment/book operations with transactional preconditions. Booking locks must cover all time slots for instructor/vehicle/learner and be released safely on cancellation. Test with emulators, including parallel writers, retries, forged cross-school requests and reversal races, before connecting staging. Retain the existing production guard; never use `driveje-9fb19` for this work.

The demo's IDs and reducers make these transitions reviewable; localStorage does NOT provide secure identity, shared state, atomic concurrent writes, durable notification delivery or webhook verification. A server adapter and transactions remain implementation work, not a config-only switch.

## Package/content inventory

| Source | Present content | Relationship to demo |
| --- | --- | --- |
| `lib/app/schools.js` | Branch catalogue described as 19 Selangor/KL schools; published/quote-only packages, school prices, add-class prices, inclusions and source metadata | Retained in repository, not imported by demo |
| `lib/app/pricing.js` | Integer-sen school price + 10% service fee, optional add-class quote; upfront full payment | Different commercial model from staged demo; must reconcile before integration |
| `lib/app/enrolment.js` | Learner-app enrolment/price records | Not connected to demo requests |
| `demo/portal/model.js` | Fictional D/DA: RM720 + RM630 + RM450; B2/B Full: RM600 + RM400; sample hours and learners | Existing sample prices retained, not verified live school prices |
| `demo/portal/operations.js` | Four editable licence packages, versioned snapshots and local stage amounts | Existing learner snapshot/payment schedule preserved on edits |
| `docs/research/school-pricing-2026-10.md` | Branch research provenance | Not newly verified during this change |

Demo spelling `B Full` differs from app `BFULL`. Demo does not include the full school catalogue, published package inclusions/perks, add-class pricing or service-fee allocation. No claim of beta catalogue synchronization. Payment checks use the enrolment's saved payment amounts and package snapshot; editing the current catalogue does not change an enrolment. Stage-to-module mapping remains the existing fixed two-stage motorcycle/three-stage car model, not an arbitrary configurable payment engine. Agree canonical licence IDs, fee allocation, stage triggers, refunds, training entitlements and catalogue version migration before importing real data.

## Review walkthrough

1. Reset demo; School admin -> Booking inbox -> Adam Faris -> Accept booking.
2. Payments -> Record payment -> Adam's first stage; cash, reference `DEMO-HANDOFF-01`.
3. Switch to Rahim -> New learners (1). Adam appears pending with payment confirmed. Accept learner. Reload: accepted persists, registration remains a blocker.
4. School admin -> Adam profile -> Record milestone -> mySIKAP registration, reference `DEMO-REG-01` (fictional evidence only).
5. Rahim -> New learners -> Adam -> Schedule learner, KPP01, 18 Oct 2026 13:00, 60 minutes, Rahim/Myvi. Today displays Adam at 13:00. This small booking illustrates scheduling; group KPP01 attendance remains the existing six-hour class workflow.
6. School admin -> Payments -> record Priya's first payment with `DEMO-HANDOFF-02`. Rahim declines her with `No capacity this week`.
7. School admin -> Instructor assignments -> Needs assignment -> Reassign Priya to Farah. Farah -> New learners -> Accept. Registration still blocks scheduling until recorded.
8. Admin Instructor assignments -> replay either recorded payment. No extra request/notification is created. Review Audit history.
9. Later stage: record Daniel's due circuit payment. His opening acceptance stays accepted and Stage payment notifications gains an entry.

## Verification and remaining work

31 demo tests and 356 app tests passed. Browser walkthrough verified payment -> request -> acceptance -> reload -> registration -> schedule -> Today, and decline -> reassignment -> new instructor acceptance. Instructor layout checked at 390x844; document/content widths matched without horizontal overflow. Demo HTTP allowlist and outbound-network CSP tests passed.

Real Firebase sign-in/invites, verified payments/webhooks, shared learner-app data, notifications, production migration, concurrency/authorization tests, BM/EN parity, catalogue reconciliation and release/security review remain. No real emails, money movement, WhatsApp or government integration. This is not a production-ready or penetration-tested release.
