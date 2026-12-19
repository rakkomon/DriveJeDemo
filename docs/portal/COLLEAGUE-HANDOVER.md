# DriveJe instructor portal: colleague handover

Delivered 20 October 2026. Repository: https://github.com/geraldorafaeleffendie/DriveJeWebsite. Branch: **school-portal**. No new branch was created for this demo.

## Pull and open it

From your existing repository folder:

```powershell
git switch school-portal
git pull origin school-portal
npm run portal:demo
```

Open **http://127.0.0.1:4181/portal** in Chrome or Edge. Alternatively, double-click **START-DEMO.cmd** on Windows. Keep the terminal running. It is normal for it to stay on the ready message. Ctrl+C stops it.

The demo requires Node.js 22 or newer. It does **not** require npm install, a build, Firebase, an invitation email or credentials. If port 4181 is occupied, stop your previous portal server first, or set `$env:PORT="4182"` and run it again.

This address is localhost: it opens on whichever computer is running the command. Pulling GitHub does not create a public hosted link. Each browser owns a separate fictional school state; changes are not synchronized between you and another colleague.

## What changed and why

The earlier build exposed only the Firebase staff-access foundation, so most navigation was unavailable. Authentication troubleshooting was delaying the workflow review. We have added a fully interactive **browser-local demo mode in the same branch** to make the school and instructor flow reviewable immediately.

Firebase has not been deleted or commented out across the live app. Instead, **the demo launcher does not load any Firebase code, credentials or API routes at all**. It serves local demo assets and blocks outbound network requests. The existing Firebase build/start commands retain their authentication and school-access checks. This allows us to return to real staging integration later without reintroducing removed security code.

The demo uses the prior prototype's workflow engine and beta-style yellow/black/cream UI, extended with school setup, manual payments, classes, packages, staff changes, correction flows and visible role selection. Local authentication diagnostic fixes from the prior handover are also preserved. Real staging Google/email login remains unverified; this demo does not claim to fix it.

## Update: payment-triggered instructor acceptance

Payment now creates a request for the nominated instructor. Open **New learners** as the instructor and accept or decline with a reason. Both admin and instructor scheduling require acceptance and all existing eligibility checks. Declines appear in **School admin → Instructor assignments → Needs assignment**. Reassigning creates a new request; later instalments retain acceptance and show a stage notification. Payment reversals flag affected lessons for review.

Read [Instructor acceptance architecture and walkthrough](instructor-acceptance-architecture.md) for exact review steps, source locations, event contracts, package inventory and Firebase integration work remaining. The demo remains browser-local. Its four sample packages are not synchronized with the full learner-app catalogue.

## Update: staff notifications and future beta payment bridge

The bell now opens **Notifications** with a per-role unread badge; **Today** shows actionable learner cards. Reading an alert never accepts a learner. Accepted, declined or superseded requests resolve their old alerts; new assignments notify the new instructor. Message drafts remains separate.

Read [Notifications and beta payment integration](notifications-and-payment-integration.md) for the tested event contract, exact beta-code findings, proposed authenticated API/shared-backend plan, funding-model mismatch and remaining implementation steps. No live payment API or Firebase connection was added. The demo now has 43 checks; the existing 356 app tests pass.

## Instructor flow

1. In the header, change **View demo as** from School admin to **Rahim Abdullah** or **Farah Hassan**. This is a presentation role selector, not authentication.
2. **Today** lists only that instructor's lessons with learner, time, stage and vehicle. The attention panel flags pending logs, outstanding payment gates and LDL issues.
3. **My learners** shows assigned learners, confirmed minutes against module targets, licence information, teaching notes and the learning journey. Instructors see payment eligibility without amounts. Admins handle money records and official milestone evidence.
4. **My schedule** provides day/week views with an admin instructor filter. Schedule or move a lesson and choose learner, stage, date/time and suitable vehicle. The model refuses unpaid stages, invalid LDL, unqualified instructors, inactive/retired resources, school-hour violations, instructor/vehicle/learner clashes, daily caps and entitlement overruns. Use **Block time** to mark unavailable time.
5. Open Aiman's 09:00 lesson on Today, then click **Check in**. The initial demo clock is 18 October 2026 at 08:50 Malaysia time, so this is inside the 30-minute check-in window. Manual check-in records “Learner present”. QR illustrates the later learner-app touchpoint; it does not synchronize another device's browser data.
6. Teach the lesson. For review, open **Demo lab & settings** and advance the clock by two hours. The simulation does not change the computer's real clock.
7. Reopen Aiman's lesson, click **Log this lesson**, enter actual minutes (at most the booking), tick skills, choose a rating and leave a teaching note. Submitted minutes are pending; they do not count as confirmed training yet.
8. Switch to **School admin → Lesson logbook** and click **Confirm with learner**, then confirm. This represents the office confirming in person until learner-app confirmation exists. Confirmed minutes update once. Demo lab can simulate learner confirmation or dispute; disputed logs stay frozen. Undisputed logs may auto-confirm after the 48-hour demo window when the clock advances.
9. Admins can **Correct log / Resolve dispute** with a required reason. Before and after values remain in Audit history. Instructor readiness requires confirmed circuit/road targets and QTI evidence.
10. No-show and cancellation require reasons and add no teaching minutes. New lesson slots become available after cancellation. Teaching notes can be updated from the learner profile.

## How school admin work connects

- **Overview/setup checklist:** links to instructors, vehicles, hours, packages and classes. Seeded setup lets reviewers start immediately.
- **Instructors:** create local demo invitations, accept/revoke them, edit supported licences and deactivate staff. Inactive staff disappear from role selection. Affected learners appear in the reassignment list. Existing lessons preserve their original assignment and must be reviewed separately.
- **Vehicles:** add/edit/retire. Retiring preserves history and prevents new bookings.
- **School settings:** edit fictional profile and operating hours. New schedule validation uses the configured hours.
- **Packages:** editable totals/stage amounts with sum validation, three stages for cars and two for motorcycles. Each edit increments the package version; existing learners retain their enrolled snapshot.
- **KPP01 classes:** open/edit/close groups, enforce up to 50 seats, manage rosters and record bulk attendance after a six-hour class has ended. Payment 1 and mySIKAP registration are required before attendance.
- **Booking inbox:** accept, decline with reason or propose another class. Acceptance makes Payment 1 due. Add walk-ins with contact, date of birth, licence, matching package, class and qualified main instructor.
- **Payments:** manually record exact due amount, method, reference and date. Void a paid entry with reason; the stage becomes outstanding and new lessons are blocked again. History and CSV are retained locally. No actual financial transaction occurs.
- **Learner milestones:** record registration, KPP01 attendance, theory result, LDL issue/expiry, QTI result, JPJ booking/result and P licence. JPJ date requires training/readiness, calendar-month LDL maturity and a valid LDL date. P licence is recorded separately after a JPJ pass.
- **Messages, exports and audit:** generated drafts can be copied, learner/lesson/payment CSVs can be downloaded, and local changes have a history. Nothing sends a WhatsApp/email or updates mySIKAP/JPJ.

## State, reset and architecture

Demo state is stored under its own browser storage key. Reload keeps changes; **Reset demo** restores fictional records and the fixed clock. Use only fictional details. Demo fixtures do not get written to Firebase.

```text
npm run portal:demo
  -> scripts/demo-server.mjs (Node HTTP, explicit static-file allowlist)
  -> demo/portal/index.html + local fonts/logo + UI
  -> operations.js -> model.js workflow rules
  -> browser localStorage (fictional records only)

Retained separately in this same repository:
  Next.js portal -> Firebase Auth -> school/role API checks
  -> server transactions -> Firestore + audit + claim reconciliation
```

The demo server never loads `.env.local`, Firebase SDKs or Next.js. `/api/*`, private files and arbitrary filesystem paths are not served. Role switching demonstrates access differences; it is not a production security boundary.

## What remains for the real portal

Port the reviewed workflows to the authenticated server transaction architecture, finish real staging login/invitations, create safe instructor read projections, verify concurrent slot locking, connect learner-app requests/confirmation and test the cloud deployment. Resolve the recorded dependency/release findings and agree school policies with the advisor. Gateway collections, payouts, refunds, official government integrations and automatic WhatsApp delivery are not connected here.

The interface is English in this demo; full BM/EN parity remains for the production UI. Richer holiday/maintenance management remains a refinement. A full service-level concurrency, deployment, accessibility and security review is still needed. This is not penetration tested or production ready.

See [Demo review walkthrough](demo-review.md) for the review script. Run `npm run test:demo` for demo workflow/HTTP checks; the existing app test suite is `npm test -- --runInBand` after installing dependencies. The screenshot in the chat and demo walkthrough evidence show locally verified flows, not live Firebase verification.
