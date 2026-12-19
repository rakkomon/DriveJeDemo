# Interactive portal demo: reviewer handover

This demo is on the same `school-portal` branch. It does not replace, weaken or connect to Firebase authentication. It runs as a standalone demo process from the same repository.

## Start here

```powershell
git pull origin school-portal
npm run portal:demo
```

Open http://127.0.0.1:4181/portal in Chrome or Edge. Node.js 22+ is enough: no credentials, npm install, Next build, Firebase login or invitation is required. Stop another server on 4181 first. If needed, set `$env:PORT="4182"` and run the command again, then open that port instead.

The localhost link works on the computer running the command. A colleague must run their own copy. This Git push does not publish a shared hosted URL. For an explicitly shared LAN demo, `DEMO_HOST` can select a network interface, but each browser still has its own fictional state.

## What to click

1. Starts as **School admin**. The setup checklist opens instructors, vehicles, school hours, packages and classes. Use the header's **View demo as** selector whenever you want to switch roles.
2. **Booking inbox:** accept Adam's request or decline with a reason. Acceptance makes the first payment due. Add a walk-in with name, phone, date of birth, matching package, class and qualified instructor; it appears as an unpaid request.
3. **Payments:** record an exact due stage with method, reference and date. Void a paid stage with a reason; its future teaching bookings are blocked again. Export payments to CSV.
4. **Learners:** search, open a profile, record mySIKAP reference, theory and LDL evidence, reassign an instructor, review progress, book a JPJ date and record a P licence. Prerequisite refusals are deliberate; the demo won't fabricate training evidence.
5. **KPP01 classes:** open/edit/close a class with 1–50 seats, enrol learners and tick bulk attendance. Paid registration and a completed six-hour class are required. The past Saturday group can be used for this walkthrough; use Demo lab to advance time for future groups.
6. **Packages:** edit total and stage amounts. They must sum exactly. Car has three stages; motorcycle has two (set third amount to zero). New versions apply to new learners, while existing learners keep their snapshot.
7. **Instructors:** create a local invitation, accept it with **Accept demo invite**, then choose the new instructor from the header. No email is sent. Deactivate Rahim and inspect **Learners needing reassignment**. Reassign them to a qualified instructor. Existing scheduled lessons retain their original instructor and require separate calendar review.
8. **Vehicles / School settings:** create/edit/retire vehicles and change hours. Past records retain retired vehicles; new bookings reject them. Hours affect booking validation.
9. Switch to **Rahim** (before deactivating him). **Today** has Aiman's 09:00 lesson. Open it and **Check in**. In **Demo lab**, advance the clock until after 10:30; open the lesson and log actual minutes, skills and a rating. The log is pending and does not yet increase confirmed hours.
10. Switch to **School admin → Lesson logbook → Confirm with learner**. Hours update once. Correct a log with a reason; audit history retains before/after. Demo lab can simulate learner dispute/confirmation and advance the automatic confirmation window; disputed logs remain frozen until reviewed.
11. **Schedule:** book, move and cancel a lesson; block instructor time. Learner/instructor/vehicle clashes, unpaid stages, expired LDL, unmet training prerequisites, daily cap, remaining minutes, qualifications and school hours are checked. QR links demonstrate local check-in only.
12. **Message drafts:** copy generated follow-up text. No WhatsApp/email is sent. **Audit history**, learner CSV and schedule CSV are available. The **Reset demo** button restores the original fictional school, clock and records.

## Coverage and boundaries

The UI covers the discussed A01–A16 and I01–I11 workflows as a browser-local demonstration. A01/I01 use role selection rather than identity authentication. A02 uses explicit simulated invitation acceptance. This is not acceptance of the production stories: there is no real account security, shared persistence, concurrent database transaction, email delivery, gateway payment, mySIKAP/JPJ submission or learner-app synchronization in the demo.

Fictional data and workflow rules are loaded from `demo/portal`; the original prototype remains unchanged under `reference/`. `scripts/demo-server.mjs` serves only an explicit asset allowlist. It does not load `.env.local`, Next or any Firebase SDK; all API paths are unavailable. Content Security Policy blocks outbound network connections from the demo. Browser-local role checks illustrate permissions and are not a security boundary.

The Firebase foundation and the uncommitted diagnostic changes from the previous handover are preserved and included in this delivery. Real staging sign-in remains unverified. Use the existing Firebase runbook when returning to that work. No real Firebase configuration is changed by this demo.

The demo uses a reproducible clock (18 October 2026, Malaysia time), 24-hour request response, 72-hour first payment and 48-hour automatic log confirmation. Training targets and school policies still require advisor validation. All current records are fictional. Never enter real learner or financial details.

## Checks

`npm run test:demo` covers local payment gates, snapshot versions, capacity, attendance, scope changes, lesson progress, audit corrections, conflicts and the isolated HTTP server. `npm test -- --runInBand` verifies the retained app foundation. These checks are not a penetration test or evidence of a production-ready portal.

Verified locally on 20 October 2026: **23 demo workflow/HTTP checks passed**; retained app suite **356 tests across 70 suites passed**. Browser walkthrough verified request acceptance, payment recording, walk-in creation, class roster editing, role switching, check-in, lesson submission, admin confirmation, persisted progress and day view. Mobile layout checked at 390px. These are local demo results.
