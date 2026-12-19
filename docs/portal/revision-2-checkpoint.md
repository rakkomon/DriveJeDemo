# Revision 2 implementation checkpoint

12 November 2026. Repository: C:\Users\harre\Projects\DriveJe-Portal. Local branch: pilot. Baseline: 3db1f60.

All work is local. No push, deploy, real Firebase connection, production data change, environment-file read or secret copy was performed. Tests/builds ran in a credential-free source copy under C:\Users\harre\AppData\Local\Temp\DriveJe-week1-1794276790705 with the synthetic demo-driveje project and loopback Auth/Firestore emulators. Other worktrees were not changed.

## Delivery status

| Task | Delivered | Remaining scope / limits |
| --- | --- | --- |
| 1. Mockups | Proportional funnels, pinned instructor navigation, full-height sidebar, separated identity text, accepted-only intake action, clean presentation mode; 25 screenshots retaken across ten normal/clean pages. | Presentation references only; instructor Today remains optional after go-live. |
| 2. Schools | Campus dependencies removed from active booking/setup/class flow. One profile per school. Separate school memberships, roles and revocations for the same UID; explicit tab-local school selection with full navigation reset. Import requires an existing school and explicit operation, preserving public school fields. Partner-only published booking; flagged demo/test records excluded from operations. | Confirm Puchong/Subang existing IDs before importing. No production migration or archive executed. Public booking wire version still says schemaVersion 2; the coordinated v3 naming/cutover described in the proposal is not complete. |
| 3. Registration | Per-school immutable schema versions; four-step learner form after acceptance; server IC/DOB/age, phone and postcode validation; private identity storage; recent-auth admin reveal audited before release; edit reasons, consent version and completeness; office verification. | Fixed vetted field registry, not arbitrary custom fields. Postcode/state reference dataset, duplicate detection and immutable final-price amendment/reconfirmation remain unfinished. Actual notice wording, retention and mandatory fields need approval before real collection. |
| 4. Nudges | Acceptance outbox, unfinished-registration website banner, office WhatsApp click-to-chat with audited unverified nudge event, emulator-only fake email drain. Receipt/reversal fake emails also supported. | No real sender, delivery certification, background deployment, dead-letter operator workflow or notification-routing editor. WhatsApp opens a prepared message; it cannot prove sending or delivery. |
| 5. Payments | Exact approved-stage amounts, current admin authorization, append-only receipts/reversals, deterministic reversal guard, stage balances, audit/outbox, payments screen. | No partial/excess/unapplied-cash handling; no guessed due dates or automatic refunds. Metro must approve actual stage amounts/triggers. |
| 6. Pipeline | Paid + verified registration automatically attempts earliest published KPP01 intake, capacity-safe seats and overflow waitlist; durable pending jobs; board/intake views; audited eligible intake moves; dated evidence-backed milestones through licence stages and retake. | Milestone corrections, evidence-backed exemptions, versioned pipeline definitions, intake cancellation policy and full scheduling remain unfinished. Board is bounded to 100 learners/classes. No deployed queue worker. Reversal retains an existing seat and flags office review until policy is approved; it never silently releases a seat. |
| 7. Export | Configurable immutable column mappings; reviewed batches pin record revision and exported-field hash; Excel download; default identity exclusion, explicit sensitive-field purpose/recent auth, current approver/downloader checks, audit, 15-minute approval expiry; per-row import acknowledgment and changed-since-export. | Generic operational workbook, no claim of MyDiims compatibility. 25 rows per batch/page. Batch history/recovery UI and vendor mapping/round-trip remain unfinished. No stored artifact or public download link. |
| 8. Settings | Nine bilingual cards, server-derived progress from current settings, missing/not-started states, failures never display 100%, links only to working screens. | Notification routing is explicitly not started, not counted complete. Progress is setup evidence, not go-live authorization. |

No requested task was left wholly unstarted. Several broader ADR capabilities remain partial, as listed above; this is not a fully production-ready release.

## Verification

Final verification: **79 unit suites / 388 tests, 53 emulator tests, 43 prototype tests, portal build and website build all passed.** Earlier task gates passed before each local commit:

- Task 2: 381 unit tests, 41 emulator tests.
- Task 3: 385 unit tests including two new form interactions, 44 emulator tests.
- Task 4: 385 unit tests, 46 emulator tests.
- Task 5: 385 unit tests, 48 emulator tests.
- Task 6: 385 unit tests, 48 emulator tests.
- Task 7: 385 unit tests, 51 emulator tests, plus 13 targeted tests after the stricter approver check.
- Task 8: 387 unit tests, 52 emulator tests.
- Final hardening: 388 unit tests and all 53 emulator tests passed. Fixed failures found during development: canonical-profile fixture assertions, ordinary-vs-transaction membership reads, school-rule function replacement, and reconciliation when both old and new seat references were absent.
- Both portal and website production builds passed using fake emulator configuration and separate output directories. No deployment followed.
- All 43 prototype tests passed.
- Automated HTTP checks run the real local website and portal, submit a learner booking, accept in the own-school inbox, verify the learner result, deny another school's access, and compile the new screens. Component tests cover form actions, settings failure/progress and the school selector.
- Manual browser sign-in, device/accessibility review, end-to-end visual acceptance and a production security assessment have not been completed. Emulator rules tests do not certify cloud index readiness.

## Local commits

- 0daf85a — plan revision and verified presentation mockups.
- 74a0b53 — school-scoped setup/import and campus removal.
- c499da8 — versioned registration and restricted identity review.
- d165997 — email outbox, banner and WhatsApp nudges.
- 4eb3d33 — manual ledger, reversals and payments workspace.
- c9ac80e — capacity-safe intake placement and stage pipeline.
- bbc5244 — reviewed Excel batches and import acknowledgment.
- d492122 — authoritative setup readiness cards.
- 3621e95 — isolated memberships, explicit school switching, canonical school profile and policy-safe reversal review.

Full changed-file inventory: [revision-2-changed-files.txt](revision-2-changed-files.txt). This checkpoint is committed separately after the implementation commits.

## Local review and click-through

Use an isolated source copy with no .env files or credentials, as done for verification. Do not run the historical cloud-staging commands in older walkthroughs as part of this checkpoint. Set fake web configuration, FIREBASE_TARGET=emulator, FIREBASE_PROJECT_ID and NEXT_PUBLIC_FIREBASE_PROJECT_ID=demo-driveje, loopback emulator hosts, NEXT_PUBLIC_PILOT_BOOKING=true, NEXT_PUBLIC_BOOKING_OPEN=true and NEXT_PUBLIC_DEMO_SCHOOLS=false. Use separate NEXT_DIST_DIR values and APP_MODE=site/portal for the website/portal. Java 21+ is required for the Firestore emulator.

The existing automated runnable check is npm run test:emulator. It seeds synthetic learners/admins/packages, runs website and portal on ports 4280/4281 and tears them down; it is not a persistent presentation server. Fixtures are in tests/portal/fixtures/booking.mjs and registration.integration.test.mjs. Never copy their amounts, notices or identities into real Metro configuration.

For a persistent local review, start the emulators with npm run emulators, then separate site and portal dev processes with the flags above (suggested site 4180 and portal 4181). Create local school/admin invitations through the existing operator flow, or use approved synthetic fixtures. The emulator never sends real email. A local Google provider dialog is expected. Do not execute an operator that loads your existing local environment during this no-credentials review.

1. Admin: /portal/settings -> school profile, packages/stages, registration fields and KPP01 classes. Publish only synthetic test terms and capacities in the emulator. Missing Metro values remain missing.
2. Learner: /app -> choose a partner school with a published package -> request a place. Non-partners offer a quote.
3. Admin: /portal/requests -> accept. The learner is awaiting registration, not already paid or scheduled. The accepted row links to intake management; pending rows cannot move.
4. Run node scripts/drain-pilot-outbox.mjs with loopback emulator configuration. Inspect emulatorMail in the Emulator UI for the acceptance link. No real email is sent.
5. Learner: follow the registration banner/link to /app/registration?id=<enrolment-id>, complete four steps and submit.
6. Admin: /portal/learners/<enrolment-id> -> explicitly reveal if needed after recent sign-in -> edit with a reason -> verify. The WhatsApp button prepares an office message and audits only an unverified nudge.
7. Admin: /portal/payments -> record the exact approved first-stage amount with method/reference. /portal/pipeline -> refresh placements. Capacity-full learners wait for the next published intake. Record a milestone only with date and evidence reference. Reversal retains financial history and flags any existing seat for review.
8. Admin: /portal/exports -> publish a column mapping -> review records -> select ready rows -> approve -> download Excel. Only after actual manual import, select successful rows and record its reference. Changed records invalidate the old approval. Identity fields require explicit authorization and fresh sign-in.
9. Admin: /portal/settings -> check progress, follow Review links, change configuration and Refresh. Imported historical missing fields are separate from current progress.
10. Isolation: sign in as the second school's admin and check inbox/learner/payment/export access. For one UID invited into both schools, use School / Sekolah in the shell. A school switch reloads the page; a role in one school never grants that role in the other. Removing one membership preserves the other.

## Inputs and release gates still TO_CONFIRM

- Existing school IDs: candidate metro-puchong and metro-subang are not verified. Importer must reuse confirmed existing documents and preserve public photos/google/perks/coords.
- Approved payment stages, variant prices/evidence, partial/excess/refund and seat-release policy; no invented deadlines.
- KPP01 capacity, exemptions, test schedules, roster, fleet, operating/holiday policy, lesson duration, pickup and confirmed regulatory evidence rules.
- Actual registration notice, retention, legal review, mandatory/custom fields and document handling policy.
- Notification recipients/routing and real email provider; fake sender only at present.
- Vendor column mapping, external-key/update semantics and an actual import round-trip. These do not block generic workbook coding.
- Website production branch/SHA remains TO CONFIRM. Stop and ask the owner/Geraldo before go-live; never infer it from this local merge.
- Owner approval before archiving demo/team-test records. Identify unflagged team test IDs explicitly; do not infer them from names.
- Separately approved Blaze upgrade with budget alert, required rules/index deployment, staging verification and every production change. Short-lived production operator key is created on go-live day and deleted/revoked the same day, including failure paths.
- App Check/rate-limit rollout, dependency findings, accessibility/BM review, stale-tab/browser walkthrough, monitoring/recovery and rollback rehearsal remain release work. Passing tests is not a penetration-test certificate.

Schedule remains start 12 November, feature freeze 1 December and conditional go-live 4 December, with recovered days used as buffer. No release is authorized by this checkpoint.
