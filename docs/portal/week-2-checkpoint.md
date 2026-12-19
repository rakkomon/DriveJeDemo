# Week 2 checkpoint

Implementation date: 10 November 2026. Scheduled scope: 16–20 November.

Working folder: `C:\Users\harre\Projects\DriveJe-Portal`. Branch: `pilot`, starting at `2edc9f0` (week 1). Changes are uncommitted. No push, deployment, production access or staging connection. No environment or secret files were read or copied. Existing generated build directories were left in place and are now ignored.

## Delivered and remaining acceptance

| Stories | Local implementation | Remaining |
| --- | --- | --- |
| 1.3 | Campus form and school-scoped command: name, address, own circuit, test centre, active state; revision conflict detection | Metro test-centre values are missing, not inferred from own-circuit status |
| 1.4–1.5 | Package descriptors, integer pre-SST sen, 8% SST, zero fee; DA 350000 → 378000 sen; latest published version in learner directory | Real publication awaits stages and approved terms |
| 1.6 | B2 no-MyKad and B Full B2-under-ten-years conditions; server calculates quote from declared facts; office verifies learner evidence before acceptance | Office must verify actual evidence. Changed eligibility refuses acceptance rather than silently changing the immutable price; decline/rebook is the current correction path |
| 1.7 | Draft versions, 2–4 stage rows, exact inclusive-total validation for standard and variant prices; published versions immutable; clone to new version | Metro amounts/triggers, partial/excess-payment policy and approved consent version |
| 1.8 | Weekly Saturday/Sunday 10:00–16:00 Malaysia-time KPP01 generation, bounded 1–12 weeks, deterministic IDs; occupied-seat counts; capacity/close controls | Real seat limits. Cannot close an occupied class; release its pending offers first. Accepted seats are retained for later operational workflows |
| 3.1 remainder | Own-office inbox offers a same-campus KPP01 class; hold seat while learner responds; replace/reject/manual release atomically; learner accepts through own enrolment screen, which makes stage 1 due | Metro manual deadline policy. No automatic expiry, email delivery or cross-campus transfer |
| 3.3 | Office learner record: name, contact, campus/class, MyKad flag, licences held/B2 issue date, pickup, language, evidence verification | IC/passport capture remains separate/deferred. Campus/class transfer is explicitly refused, not performed by editing the profile |
| 2.5, 2.6, 2.9 — started | Hours/closure, vehicle/retire and availability/block forms and commands; scheduling predicates tested for unknown policy, closures, retired vehicles, blocked time and adjacent intervals | **Partial by plan:** no lesson reservation/calendar writer yet. Resource-day concurrency and actual lesson enforcement remain week 4; class-seat concurrency is implemented/tested now. Fleet/roster, holidays and lesson length need Metro |

New office navigation: Learners, Vehicles, Classes, Settings. Settings links Campuses, Packages, Hours and Availability. Payment/calendar navigation remains hidden. New setup/offer copy is English; BM parity is not yet completed.

## Importer

With the local emulators running, from the project folder:

```powershell
node scripts/import-school-setup.mjs --dry-run
```

Dry run reads only the supplied `docs/handoff/metro-setup.json`, validates the planned records and lists missing paths; it does not connect to Firestore.

To write, use an **existing active emulator school administrator** and its school ID (created through the existing bootstrap/invitation flow):

```powershell
$env:FIREBASE_TARGET="emulator"
$env:FIREBASE_PROJECT_ID="demo-driveje"
node scripts/import-school-setup.mjs --write --school metro --admin-uid <emulator-admin-uid>
```

The script prints its target and requires the exact typed confirmation `IMPORT demo-driveje metro`. It refuses non-emulator targets and non-loopback emulator hosts. It does not load `.env` or credentials. It uses the same `saveSetup` commands as the UI and current membership checks; it cannot bootstrap an admin or bypass authorization.

The importer stores all `TO_CONFIRM` values as null, records missing paths, explicitly maps B → BFULL, creates per-campus draft package versions and known hours, and preserves existing records on rerun. Existing records are never overwritten by an import; make later corrections in the UI. A private onboarding record retains the normalized form and missing-answer checklist, shown under Settings. It invents no class capacity, vehicle registration or instructor roster.

## Emulator setup fixes

`npm run test:emulator` now sets the synthetic API key, app ID, auth domain, target and loopback hosts itself. The HTTP child servers also set their own fake web key. No manual `NEXT_PUBLIC_FIREBASE_API_KEY` is required for that command.

HTTP startup now defaults to 240000 ms and can be configured between 1000 and 900000 ms:

```powershell
$env:PORTAL_HTTP_STARTUP_TIMEOUT_MS="360000"
npm run test:emulator
```

## Analytics groundwork

Booking creation/status/offer events record deterministic event ID, schema version, school/campus/enrolment references, source, UTC time, actor role and fixed reason codes. Current records retain status timestamps. No personal free text is written to event reasons or audit diffs.

`lib/server/paymentFacts.js` defines and validates the future append-only payment fact, including source, occurrence time, currency, reversal reference and fixed reversal reasons. **No v2 payment-recording command exists yet:** persisting that fact atomically with ledger/stage balances is explicitly week 3. This is a tested data contract, not a claim that live payment tracking is complete.

## Verification and limits

- Unit/component suite: 75 suites, 379 tests passed.
- Emulator integration suite: 41 tests passed, including authorization, tenancy, stale/deactivated membership, setup revision races, immutable pricing, variants, import, deterministic classes, final-seat contention, offer transfers/replays/acceptance and direct-rule denials.
- HTTP integration exercises both Next server modes, setup API and new screen routes; the fake API key was removed from the calling shell for the run.
- The added school-detail HTTP check exposed missing-rating assumptions in the existing website. Listing/detail/review views now omit unavailable Google ratings, rather than fabricate values, and published v2 packages supply an empty inclusion list when none is provided. Pilot detail copy describes staged payment instead of legacy pay-once wording.
- Prototype tests: 43 passed.
- Portal build: passed with emulator configuration.
- Importer dry run: passed; import plan writes tested only with synthetic emulator schools.
- No manual browser journey or visual sign-off, real staging/index verification, real Metro publication or security penetration test was performed.
- Rules/indexes were not deployed. Existing scoped school-admin rules cover these setup collections; class seat records remain server-only under default deny. Existing learner writes remain unchanged.

Tests/builds ran in the existing credential-free temporary copy `C:\Users\harre\AppData\Local\Temp\DriveJe-week1-1794276790705`, refreshed from current non-secret source. Logs there: `week2-unit-verified.txt`, `week2-emulator-final.txt`, `week2-build-final.txt`, `week2-prototype.txt`, `week2-import-dry-run.txt`.

## Needs Metro's answer

Payment stages and variant stages; partial/excess policy; class seat limits; manual release/deadline policy; campus test-centre details; holiday policy; lesson duration; actual instructor roster and vehicle registrations/counts; pickup pricing; contacts/PIC and alert preferences; SSM/JPJ registration details and dates; Puchong fortnightly test anchor/capacity; confirmation of extra charges; approved terms/consent version. The normalized onboarding record retains all original missing paths; none were filled with test values.

## Changed files

Added:

- `app/api/portal/setup/route.js`, `app/api/portal/class-offers/route.js`, `app/api/booking-offers/route.js`.
- `app/portal/settings/page.js` and `settings/{campuses,packages,hours,availability}/page.js`; `app/portal/{classes,learners,vehicles}/page.js`.
- `components/portal/SetupWorkspace.js`, `MissingSetupAnswers.js`, `__tests__/SetupWorkspace.test.js`.
- `lib/server/commands/setup.js`, `classOffers.js`; `lib/server/metroImport.js`, `scheduling.js`, `paymentFacts.js`.
- `lib/app/__tests__/week2.test.js`, `tests/portal/setup.integration.test.mjs`, `scripts/import-school-setup.mjs`, this checkpoint.

Modified:

- `.gitignore`, `scripts/portal-run.mjs`, `tests/portal/booking-http.integration.test.mjs`.
- `lib/server/commands/booking.js`, `lib/app/pilotBooking.js`, `lib/app/schoolRepository.js`, `lib/portal/staffNavigation.js`.
- `app/api/enrolments/route.js`, `components/app/PilotEnrolFlow.js`, `PilotBookingStatus.js`.
- `components/app/SchoolDetail.js`, `SchoolCard.js`, `Reviews.js`, `BookingHome.js`, `lib/app/schoolInfo.js` (missing-rating compatibility for imported schools).
- `components/portal/BookingInbox.js`, `components/portal/__tests__/BookingInbox.test.js`.

Stop at this checkpoint. No week-3 payment writer, instructor assignment, email worker or deployment is included. The live website branch remains TO CONFIRM before go-live.
