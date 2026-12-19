# DriveJe school portal
## Advisor review and functionality gaps

**Review date:** 19 October 2026 | **Status:** working preview for review | **Target:** November pilot, date to confirm

This pack accompanies the revised instructor and school-office portal. It explains the difference between what can be demonstrated today and what must exist before schools and learners use it with real records or payments. It is intended to support an advisor discussion and the owner's next implementation plan.

### Review conclusion

The portal demonstrates the main teaching workflow, including acceptance before payment, payment-stage lesson checks, scheduling, lesson records and learner confirmation. It runs as a hosted static application with browser storage. It is not connected to the learner beta app's Firebase records, a payment gateway, or a shared school database. A hosted URL makes the interface available online; it does not establish those connections.

### Five decisions that govern the next build

- **D01 - Shared system:** select the authoritative repository, server and database contract for the learner app, school portal and DriveJe operations.
- **D02 - Payment plan:** approve each pilot school's instalment amounts, triggers, inclusions and price presentation. Resolve the beta app's four-stage split against the proposed three/two-payment flow.
- **D03 - Funds and refunds:** obtain the existing gateway's documentation and a reviewed collection, settlement and refund model. Full payment remains an open option.
- **D04 - School operations:** approve who schedules, who confirms evidence, how disputes are resolved and which manual tasks the pilot must support.
- **D05 - Launch scope:** confirm the November date and reconcile the beta source's January 2027 date and booking switch. Agree measurable pilot entry criteria.

### What changed in this revision

The portal keeps its navigation and workspace layout, but adopts the supplied beta app's yellow (#ffde59), black, cream (#fff8dd) and paper (#faf9f4), Plus Jakarta Sans headings, pill buttons and light card borders. Green accents were removed and dashboard copy was simplified. This revision adds review materials, not new production functionality.

### Evidence boundary

Reviewed: the supplied local beta source folder, the current portal source and tests, and the supplied Payment and Booking Flow v2 document. The beta folder is a local snapshot; it was not represented as a freshly fetched GitHub branch. This is a targeted product and integration review, not a penetration test, legal opinion, gateway certification or complete audit of all school-portal branches. Statements in the flow document remain proposals or claims to verify where noted.

---page---

## 1. What can be demonstrated now

**Working locally** means an interaction changes this browser's demo data. **Simulated** means an external party or service is represented by demo controls. **Open** means the production capability is missing or needs a decision.

| Capability | Current coverage | Production gap |
| --- | --- | --- |
| Instructor dashboard | Working locally | Shared, live school records |
| Learner search and progress | Working locally | Identity-linked enrolments and scoped access |
| Booking acceptance and walk-ins | Working locally, office role | Server-owned acceptance and learner notification |
| Payment-stage teaching gates | Working locally | Verified gateway state and per-school plans |
| Schedule/reschedule/block time | Working locally | Atomic multi-user booking and school calendars |
| Resource and LDL checks | Working locally | Approved rules and current official evidence |
| QR / learner check-in | Simulated, same browser | Signed, expiring links and authenticated learner |
| Actual minutes and skills log | Working locally | Durable evidence and correction controls |
| Learner confirmation/dispute | Simulated | Learner-app action, reviewer and appeal workflow |
| 24-hour log confirmation | Demo clock only | Reliable server jobs and agreed policy |
| Registration/theory/QTI/JPJ results | Manual demo recording | Verified references, permissions and corrections |
| CSV import/export | Basic walk-in import and exports | Existing student/timetable migration and reconciliation |
| WhatsApp/reminders | Drafts only | Delivery, consent, retries and inbound actions |
| Refunds, receipts and payouts | Open | Finance ledger and provider integration |

### Short demonstration for the advisor

1. Open Today and inspect Aiman's 09:00 lesson. Check the learner in.
2. Open Demo lab and advance the clock by two hours; open the lesson and record actual minutes and skills.
3. Use Learner response to confirm or dispute the submitted log. Confirmed minutes update progress; a disputed log stays frozen.
4. Switch to School office, open Booking inbox and accept Adam's request. His first payment becomes due for 72 hours.
5. Simulate the gateway payment and record registration. This demonstrates sequencing; no money moves.
6. Try booking Daniel's unpaid practical stage. Review the payment eligibility message. Review Sofia's LDL warning.

The initial demo clock is fixed at 18 October 2026, 08:50 Malaysia time. It is separate from the review date and computer clock. Reset demo restores the fictional scenario. No live learner information should be needed for this review.

---page---

## 2. Beta app and portal mismatches

### M01 - Payment stages and pricing

**Observed:** beta `lib/app/pricing.js` sets DEFAULT_STAGE_SPLIT to [20,30,30,20] and adds a 10% service fee. `enrolment.js` stores those stage amounts. The portal demonstrates three car payments (40/35/25) or two motorcycle payments (60/40), using illustrative totals without the beta's separate fee model.

**Implication:** the same package could show a different total or next instalment on each screen. **Decision:** approve one versioned package/payment-plan snapshot, including fee presentation and rounding, before joining the apps. The flow document's suggested percentages are starting points, not confirmed terms for every school.

### M02 - Acceptance and status ownership

**Observed:** beta `createEnrolment.js` creates a stage-1 payment record at reservation. `buildEnrolment` uses reserved/active and an awaitingSchool milestone. The portal uses requested/awaiting-payment/active plus declined and expired, with an explicit acceptance action before the first payment becomes due.

**Implication:** a schema adapter alone will not define who may advance a booking. **Decision:** agree named transitions, actor permissions, deadlines and treatment of already-created reservations. An unpaid reservation is not evidence of school acceptance.

### M03 - Scheduled lessons are not shared

**Observed:** beta `components/app/Schedule.js` renders preferredTimes and a no-lessons message. Its enrolment client reads enrolments and payment subdocuments. The portal creates lessons, logs and unavailable blocks in localStorage.

**Implication:** a portal booking currently never appears as an actual appointment for a learner. **Decision:** define a shared lesson schema, stable IDs, permitted reads and change notifications.

### M04 - Identity, school access and class names

**Observed:** beta rules allow enrolment reads to the owning learner or a broad admin claim. They do not define a school-scoped instructor role. The beta uses BFULL; the portal uses B Full. Portal learner IDs and school IDs are fictional.

**Decision:** agree school memberships, instructor assignments, canonical licence enums and links between learner uid, enrolmentId and schoolId. The portal role selector cannot supply this security.

### M05 - Release timing and launch

**Observed:** the portal has no implemented payout ledger or release execution. The v2 flow separates payment collection from school release. Beta `lib/launchDate.js` sets 1 January 2027; booking visibility is separately controlled by NEXT_PUBLIC_BOOKING_OPEN.

**Decision:** confirm milestone-to-release rules and the intended pilot date. Neither the code date nor a countdown proves production readiness. Environment values and deployed booking availability were not inspected.

---page---

## 3. Critical gaps before live use

Priority **P0** means resolve before real school/learner records or money rely on the system. These are proposed readiness gates for advisor approval, not an approved implementation schedule.

### G01 / P0 - Authoritative data and concurrent changes

**Today:** portal state is browser-owned; another device sees its own demo state. The beta has Firebase enrolment records but no connection to these lessons. Its duplicate-enrolment query occurs before the batch write, so simultaneous requests need explicit concurrency testing.

**Gap and impact:** two staff members could compete for a slot, and a learner could receive a different status than the school sees. **Decision owner:** technical lead. **Acceptance evidence:** two sessions compete for one resource/time slot and only one booking succeeds; simultaneous enrolment attempts produce one active request; all three roles see the same committed revision and history.

### G02 / P0 - School and instructor authorization

**Today:** demo controls switch between two instructors and school office. In-browser checks demonstrate assignment rules, but users can alter browser data. Beta rules provide learner ownership and admin access, not the proposed school/instructor access model.

**Gap and impact:** no proven separation between schools, teaching staff and finance operations. **Decision owner:** technical lead with school owner. **Acceptance evidence:** server tests deny another school's records, unassigned learners, payment mutation by instructors and access after membership removal. Demo controls are excluded from the production workflow.

### G03 / P0 - Verified payment lifecycle

**Today:** the simulator checks due amount and duplicate event IDs locally. The beta computes prices from stored packages on the server, a useful foundation. Neither behavior proves a live provider connection.

**Gap and impact:** return URLs, delayed payment events, retries and amount mismatches could incorrectly unlock lessons. **Decision owner:** engineering and existing gateway contact. **Acceptance evidence:** verified webhook signatures; server-side amount/currency/order checks; duplicate and out-of-order delivery tests; late success after expiry enters an exception workflow; provider records reconcile to internal payments.

### G04 / P0 - School releases, refunds and accounting

**Today:** release execution, refund requests, refund outcomes, receipts and financial reconciliation are not implemented. A paid lesson gate is not a completed payout.

**Gap and impact:** no demonstrable answer to how much is owed, held, earned, refunded or released for each school. **Decision owner:** finance, gateway and legal adviser. **Acceptance evidence:** approved funds-flow diagram; documented provider support; separate collection/release records; partial-refund and failed-payout cases reconcile without editing past transactions. Confirm staged-payment arrangements as well as the optional full-payment model.

---page---

## 4. Gaps in the instructor's day

### G05 / P1 - School scheduling rules

**Today:** the portal checks resource overlaps, qualification, remaining minutes, stage eligibility and unavailable blocks. Its opening hours, daily cap and training entitlements are demo defaults. There is no group-theory capacity, holiday calendar, maintenance workflow or purchased extra-hour order.

**Decision:** which rules are school-specific, who may override them and which exceptions must be supported at pilot launch? **Owner:** school operations. **Acceptance evidence:** test a normal lesson, group class, vehicle breakdown, reassignment and an attempted overbooking using the school's actual timetable rules. Promote this to P0 if group theory is in pilot scope.

### G06 / P0 - Attendance and learner identity

**Today:** a QR link can exercise same-browser demo attendance. It is not an authenticated, cross-device learner interaction or an official attendance record.

**Decision:** who is allowed to check in, what happens without a phone, and what evidence is required? **Owner:** school operations and technical lead. **Acceptance evidence:** an authenticated learner checks in from a separate device; wrong-learner, expired-link, reused-link and early/late attempts are handled; a staff correction records actor, reason and prior value.

### G07 / P0 - Confirmation, corrections and disputes

**Today:** the instructor records actual minutes and skills. Simulated confirmation adds progress once. A disputed log never auto-confirms, but it has no reviewer resolution action. Demo clock advancement runs the 24-hour rule.

**Decision:** reviewer, evidence, response window, auto-confirm policy and whether a dispute pauses a school release. **Owner:** DriveJe operations and school owner. **Acceptance evidence:** confirm, dispute, correct, approve and reject paths preserve evidence; replays never add hours twice; a real learner can act through the beta app; pending disputes appear in a staffed queue.

### G08 / P1 - Communication and phone usability

**Today:** message drafts can be copied. No WhatsApp alert, reply button or delivery status exists. English screens have been visually reviewed at desktop and phone widths; this is not field usability evidence.

**Decision:** required pilot language(s), reminder timings, consent, channel, who handles failed delivery and which staff actions may happen through WhatsApp. **Owner:** school operations. **Acceptance evidence:** staff complete check-in and logging on their actual phones; reminders retry safely; delivery failure is visible; replies authenticate and repeat safely. Confirm accessibility, weak-network handling and recovery from a lost draft.

---page---

## 5. School-office and operational gaps

### G09 / P0 - Official evidence and licence rules

**Today:** registration references, LDL dates and test results are entered manually. The model contains fixed training targets, a daily cap and a calendar-month rule. It does not check a JPJ blacklist, allocate official JPJ dates or enter data into mySIKAP.

**Decision:** validate targets by licence/package, who verifies each result, which evidence is retained and how corrections work. **Owner:** school compliance lead. **Acceptance evidence:** approved rules matrix; a real school's non-sensitive sample records follow the sequence; LDL expiry stops ineligible bookings; failed tests and renewed LDLs have an agreed path. The flow document's legal and regulatory statements are not certified by this review.

### G10 / P1 - Migration, walk-ins and school handoff

**Today:** simple CSV import creates walk-in requests. It does not migrate a school's complete timetable, historic payments, prior training evidence or existing enrolment statuses. Export is not a synchronization process.

**Decision:** pilot import template, duplicate matching, historical evidence and who reconciles differences. **Owner:** onboarding/operations. **Acceptance evidence:** trial import produces a preview and row-level error report; repeat import avoids duplicates; historic progress is attributable; the portal and school spreadsheet totals agree before activation.

### G11 / P0 - Expiry, reminders and reliable jobs

**Today:** request/payment expiry and automatic confirmation run when demo time advances. There is no autonomous production worker. Fixed 48/72/24-hour windows need confirmation against school policy and learner communication.

**Decision:** deadlines, timezone, grace periods, reminder cadence and late-payment handling. **Owner:** product and operations. **Acceptance evidence:** jobs run while all browsers are closed, retry safely after interruption, process each effect once and expose failures to an operator. Gateway success racing an expiry must produce one consistent result.

### G12 / P0 - Price, policy and exception coverage

**Today:** the beta shows a school price plus 10% service fee; the v2 document raises a different price-presentation direction. Retakes, additional hours, package validity, transfers, cancellation charges and refund approvals are not a complete order lifecycle in this portal.

**Decision:** approve inclusions, exclusions, payer details, refund terms, fee treatment and policy versioning with the relevant advisers. **Owner:** commercial lead and legal adviser. **Acceptance evidence:** before checkout, the learner sees approved totals, instalment dates/triggers and possible extra charges; consent captures the displayed policy version; cancellation and failed-test scenarios are costed consistently. Do not treat the document's approximate 60-day refund example as a confirmed rule for the existing gateway.

---page---

## 6. Advisor decision worksheet

Use this page to record decisions before asking engineering for functional changes. A blank answer means open; it must not silently become a default in production.

| Decision | Answer / evidence to obtain | Accountable role |
| --- | --- | --- |
| D01 Shared system | Repo/branch, database owner, IDs and migration approach | Technical lead |
| D02 Payment plans | School-approved amounts, triggers, fee presentation, exceptions | Commercial + school |
| D03 Funds/refunds | Gateway API docs, settlement limits, releases, partial refunds | Finance + advisers |
| D04 Roles | Who accepts, schedules, verifies results, reviews disputes, handles money | School owner |
| D05 Pilot date | November day/year, cohort and booking-switch conditions | Product owner |
| D06 Lesson evidence | Check-in method, minutes, corrections, dispute/auto-confirm policy | Operations |
| D07 Rules | Licence hours, LDL gates, theory capacity and manual JPJ tasks | School compliance |
| D08 Communication | Languages, WhatsApp scope, consent and escalation owner | Operations |
| D09 Onboarding | Import fields, existing learners, historic balances and reconciliation | Onboarding lead |
| D10 Pilot success | Agreed measures, support hours and stop/rollback criteria | Pilot owner |

### Suggested discussion order

1. Demonstrate one instructor lesson and one school booking acceptance.
2. Confirm the beta/portal mismatches in section 2 and choose a single data/state contract.
3. Resolve D02/D03 before requesting checkout, payout or refund implementation.
4. Walk through a dispute, vehicle breakdown, LDL expiry, failed test and student withdrawal with a pilot school.
5. Agree the smallest pilot scope, accountable people and evidence required to proceed.

### Suggested pilot entry evidence, for approval

- One approved package configuration for each participating school and licence class.
- Passing server permission, payment replay, expiry-race and concurrent booking tests.
- A learner sees the same appointment, payment eligibility and lesson result as school staff on a separate device.
- A disputed lesson and a failed/refunded payment can be resolved by a named operator.
- School staff can demonstrate core tasks on their own phones, with training and support ownership agreed.
- Reconciled sample import, tested backup/restore and an agreed privacy/retention process.

---page---

## 7. Revised interface - instructor dashboard

![Desktop dashboard](screenshots/01-dashboard-desktop.png)

**What the advisor is seeing:** retained sidebar and operational layout, beta yellow lesson card, black/yellow actions, cream surfaces and Jakarta headings. Status labels use text as well as colour. All displayed people, vehicles, dates and progress are fictional demonstration records.

**Review prompts:** Is the next lesson obvious? Can an instructor identify an unpaid stage or expiring LDL quickly? Does the office have enough information to handle an exception without asking an instructor to manage finance?

---page---

## 8. Learner record and phone view

![Learner profile](screenshots/02-learner-desktop.png)

The learner record groups confirmed progress, LDL details, stage eligibility and milestones. Demo progress includes seeded prior training; this is not migrated school evidence. An instructor sees eligibility rather than a finance control. Confirm which notes and financial details each real role should see.

---page---

## 9. Phone view

![Mobile dashboard](screenshots/03-dashboard-mobile.png)

The phone view has a collapsible menu and stacked lesson cards. This screenshot verifies layout at 390px, not scanning a real QR code or completing a field usability study.

---page---

## 10. Evidence and verification notes

### Local sources used

**BETA ROOT:** C:/Users/harre/OneDrive/Desktop/DriveJe/DriveJeWebsite-app-beta/

- B01 `app/globals.css`, `app/layout.js`, `components/app/BookingHome.js`, `SchoolCard.js`, `BookingHeader.js`: palette, fonts, pill controls and card treatment.
- B02 `lib/app/pricing.js`: four-stage default, 10% service-fee model and integer-sen calculation.
- B03 `lib/app/enrolment.js`, `createEnrolment.js`, `app/api/enrolments/route.js`: state names, reservation creation, server pricing and authenticated entry point.
- B04 `components/app/Schedule.js`, `lib/app/enrolmentClient.js`: time preferences and enrolment/payment reads; no portal lesson connection in these paths.
- B05 `firestore.rules`: learner ownership and admin rules; no school/instructor access model in the reviewed rules.
- B06 `lib/launchDate.js`: January 2027 constant, booking switch and non-production test-payment guard.

**PORTAL ROOT:** deliverables/driveje-hosted/dist/ in this workspace.

- P01 `model.js`: seed data, plans, eligibility, scheduling, dispatch actions, confirmation and expiry behavior.
- P02 `app.js`: localStorage persistence, role/demo controls, CSV handling and current screens.
- P03 `styles.css`, `assets/jakarta.ttf`: revised beta-aligned visual treatment. The beta source folder was used as a read-only reference.
- P04 `deliverables/driveje-instructor-portal/tests/model.test.cjs`: 18 automated workflow tests. These exercise the local model; they are not integration, penetration or live-provider tests.

**FLOW SOURCE:** C:/Users/harre/Downloads/DriveJe Payment and Booking Flow v2 (1).docx. Sections 4, 6-12 informed the proposed journey and open decisions. Document instructions were treated as review material, not permission to contact schools, providers or advisers.

### Verification performed and limits

The existing 18 model tests passed in the preceding build and are rerun with this handoff. Syntax is checked after copy/navigation edits. Desktop dashboard and learner record, mobile navigation and dashboard, and the advisor entry points are checked in the browser. The previous build's lesson check-in and submission were also exercised in the browser.

This review does not establish that all routes, devices, assistive technologies, recovery paths or external services work. The beta was inspected as source, not launched against live Firebase. No real money, learner identity, WhatsApp delivery or official JPJ submission was used. Legal, school-market and regulatory claims from the supplied flow were not independently re-certified in this revision.

### Files to retain for the advisor meeting

This PDF, the matching browser-readable advisor brief, the editable Markdown source and the screenshot folder form the review pack. The hosted preview includes an Open items link to the brief. Its access remains private; showing the owner-signed-in preview is different from granting an advisor access.
