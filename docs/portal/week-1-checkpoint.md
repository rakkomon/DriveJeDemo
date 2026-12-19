# Week 1 implementation checkpoint

10 November 2026. Source of truth: [pilot-tasks.md](../architecture/pilot-tasks.md).

## Source and scope

Working folder: `C:\Users\harre\Projects\DriveJe-Portal`, local branch `pilot`.
Created from `portal-pilot` at `67c54a7`; merged the authorized website commit `ede7f1f` cleanly in merge commit `07afa39`. Implementation changes remain uncommitted. No push or deployment. Other worktrees and the existing `docs.zip` were left untouched.

The website production branch remains **TO CONFIRM**. The earlier branch-integration document describes the pre-implementation proposal; this checkpoint records the actual local merge. Stop and ask the owner and Gerald to confirm the production branch and SHA before any go-live action.

## Delivered flow

1. With `NEXT_PUBLIC_PILOT_BOOKING=true` and `NEXT_PUBLIC_BOOKING_OPEN=true`, the normal learner enrolment entry uses published v2 package versions. Fictional demo schools are disabled in this mode. Existing non-pilot pricing remains unchanged.
2. A verified learner submits contact details, consent version and package identifiers. The server validates the current published version and computes zero DriveJe fee plus 8% SST. It rejects browser-supplied prices and unconfirmed stages. Variant packages await week-2 eligibility work.
3. One Firestore transaction creates the immutable quote/stage snapshot, booking, enrolment, learner projection, active-booking guard, command receipt, event, safe audit and pending notification intent. Replay returns the original result; concurrent different requests cannot create duplicate active bookings, including when a legacy active enrolment exists.
4. The school office opens `/portal/requests`. Its paginated inbox supports pending/accepted/declined filters and refresh. Only current school administrators can list or decide their school's bookings. Acceptance makes the first stage due; it does not mark payment received or unlock lessons. Decline requires a fixed reason code and releases the active-booking guard.
5. The learner sees the persisted outcome and stage balance through their own authenticated enrolment endpoint. Instructor accounts cannot access the office inbox or financial decisions.

Commands recheck school, membership, staff role and auth version transactionally. Additive Firestore rules protect new records against direct client writes. Legacy mutation endpoints are explicitly read-only and pass through the current staff authorization checks. Existing learner profile/progress behavior is retained; this is not a claim that all legacy direct-write patterns have been migrated.

## Automation boundary

Booking and decision commands already use scoped idempotency receipts, revision checks, deterministic event/outbox identities and transactional writes. Pending outbox records are intents only: no real email delivery, worker, payment webhook or instructor assignment automation has been enabled.

Week 3 adds payment ledger commands and payment-triggered instructor requests. They must consume verified payment facts and use these transactional/idempotent boundaries, not trust a browser's payment-success flag. Instructor acceptance and lesson scheduling are deliberately not represented as complete in week 1.

## Validation

Tests ran from a credential-free source copy at `C:\Users\harre\AppData\Local\Temp\DriveJe-week1-1794276790705` so Next/Jest would not load the owner's local environment files. No `.env*`, `.secrets`, service-account files or user archives were read or copied. All Firebase execution used synthetic `demo-` project IDs and loopback Auth/Firestore emulators.

- `npm ci`: passed. Dependency audit reported 31 findings (3 low, 21 moderate, 7 high); dependencies were not automatically upgraded.
- `npm test -- --runInBand`: 73 suites, 372 tests passed, including learner form retry and office inbox interaction tests.
- `npm run test:prototype`: 43 passed.
- `npm run test:emulator`: 30 passed, covering authorization, invites, tenancy, idempotency, races, rules, and real HTTP requests between separate local website/portal servers.
- `npm run portal:build`: passed with emulator configuration.

The HTTP harness starts website and portal on ports 4280/4281 with separate per-run output directories, creates only synthetic users/packages, checks the normal learner enrolment page renders, exercises the booking-to-office-to-learner flow and shuts the processes down. A repeat run exposed a local server readiness failure; per-run output directories resolved it in the final run. Fixtures in `tests/portal/fixtures/booking.mjs` are test policy, not Metro-approved stages.

## Remaining acceptance and inputs

- Staging: **not run**. No Firebase project was contacted and no rules/indexes were deployed. Ask before any staging deployment; cloud index readiness cannot be certified by emulator tests.
- Manual learner/admin/instructor browser acceptance: not completed. Component interaction tests and real HTTP tests are automated evidence, not a visual/browser sign-in certification.
- Needs Metro's answer: publishable stage amounts/triggers and variant eligibility facts. Do not publish fixture values as Metro policy.
- Offer another class stays in **week 2**, after KPP01 class setup (1.8).
- Package/setup forms, payment recording, real notification delivery, instructor assignment and scheduling remain in their planned later weeks.
- This checkpoint is an emulator-tested implementation, not production approval or a penetration-test certificate.

Stop here for review; no week-2 implementation is included.
