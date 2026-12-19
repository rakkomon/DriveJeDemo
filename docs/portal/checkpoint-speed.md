# Checkpoint: P8 speed (branch `perf/speed`, 24 Nov 2026)

Behaviour is unchanged: every existing test is green, and Overview, Payments and Pipeline return field-for-field
identical results with and without the new `summary` on the metro-demo data. Numbers are in
[perf-baseline.md](perf-baseline.md).

## What changed

1. **Fast demo mode.** `npm run portal:local -- --prod [--scenario metro-demo] [--smoke]` runs `next build` once per
   server (`.next-site`, `.next-portal`) after seeding, then `next start`. The build is skipped while a hash of the
   copied sources, the scenario and the public build settings is unchanged. The existing guards stay (emulator-only
   target, port checks, isolated runtime, no `.env` reading); a `--prod` build is additionally refused unless both server
   and `NEXT_PUBLIC_` settings point at the `demo-driveje` loopback emulators. Unknown launcher flags are now refused.
   The runtime snapshot now includes `lib/learning/**/*.json` (content imported by learning pages, which `next build`
   compiles but `next dev` never opened during the smoke test).
2. **Timing logs.** `lib/server/perf.js` wraps a command and logs `[perf] <command> <ms>ms <reads> reads`, counting
   documents returned to `tx.get`/`tx.getAll`. On with `PERF_LOG=1`, always on in `portal:local`. No payloads, identifiers
   or personal values are logged. Applied to the seven read commands plus `exportOverview` at their definition, so
   routes, scripts and tests are all covered. `npm run portal:perf` measures the five screens on fresh emulators.
3. **Read-only transactions** (`{readOnly: true}`, firebase-admin 14.5 / @google-cloud/firestore 9.3.1) for
   `portalOverview`, `pipelineOverview`, `paymentOverview`, `exportOverview`, `listBookings`, `listSetup` and
   `setupReadiness`. `readStaffInTransaction` remains the first read. Write commands are unchanged.
4. **Enrolment `summary`** `{registrationStatus, receivedSen, totalSen, paidStageCount, firstStagePaid, currentStage,
   intakeClassId, ldlExpiresOn, stageReceivedSen}` on `enrolments/{id}`, rewritten whole in the same transaction by
   `saveRegistration` (draft, submit, verify, edit), `recordPayment` (record, reverse), `placeIntake`, `recordMilestone`,
   `recordLdl`, and also `requestBooking` and `decideBooking` (accept and decline) so every enrolment has one from
   creation. Overview, Pipeline and Payments read it instead of `registrations/{id}` and `stageBalances` per row; records
   without a usable summary are read the old way and logged as `[perf] <command> summaryMissing <count>`.
   `scripts/ops/backfill-enrolment-summary.mjs`: dry run by default; `--apply` only for emulator/staging, with the
   operator confirmation prompt and one audit entry; production is a runbook step. No new index is needed.
5. **Font.** `app/fonts/PlusJakartaSans-variable.woff2` (60,548 bytes, from the 176,288-byte TTF) is used by
   `app/layout.js`. The `wght` axis is still 200–800 with its 7 named instances; only `glyf`, `loca` and `head` differ
   after a WOFF2 round trip, as expected. Converted with `npx wawoff2@2.0.1`; nothing was added to `package.json`. The
   TTF, the OFL licence and `fonts/README.md` are unchanged.
6. **Docs.** `perf-baseline.md` (before/after), the production-region and backfill section in
   `docs/architecture/go-live-runbook.md`, this report.

## Deviations from the prompt

- `summary.stageReceivedSen` (received sen per payment stage) was added to the listed fields. Payments shows each stage's
  received amount; the totals alone cannot say which stage was reversed, so without it Payments would still need
  `stageBalances` per row.
- `requestBooking` and `decideBooking` also write `summary` (not in the list): Payments lists requested and declined
  enrolments, and an accepted learner shows on Overview and Pipeline before any registration exists.
- The read-count rule "≤ 5 documents plus the enrolment page" is tested as: Overview and Pipeline read at most 5
  documents beyond their page queries (bookings, the enrolment page, classes), and the fixed part is the same at 5
  and 40 learners. The 4 staff-membership reads are the only fixed reads.
- `exportOverview` keeps its per-row reads: it needs the restricted registration values to render and pin rows.

## Tests added

- `tests/portal/local-launcher.test.mjs`: flag parsing, refusal of non-emulator `--prod` targets, build-cache key, snapshot
  JSON allow-list (6 tests in `test:local`).
- `lib/server/__tests__/perf.test.js`, `lib/server/__tests__/enrolmentSummary.test.js` (6 Jest tests).
- `tests/portal/speed.integration.test.mjs`: read-only options and staff-first read for all seven commands; refusals.
- `tests/portal/enrolment-summary.integration.test.mjs`: summary equals a fresh recomputation after accept, registration
  submit/verify/edit, payment record/reverse, intake placement, LDL and milestone, and for all 30 metro-demo enrolments;
  screen equivalence with/without/after backfill; backfill dry run, apply, and production refusal; read-count test.

## Results (this laptop)

| Suite | Result |
| --- | --- |
| `npm test` | 95 suites, 571 tests passed (baseline 93 / 565) |
| `npm run test:emulator` | 101 passed, 0 failed |
| `npm run test:local` | 6 passed |
| `npm run test:prototype` | 43 passed |
| `npm run portal:build` (emulator target) | passed |
| `npm run portal:local -- --prod --scenario metro-demo --smoke` | LOCAL CHECK PASSED, LOCAL EMAIL CHECK PASSED |

## TO_CONFIRM / notes

- Firestore location of `driveje-9fb19` and the matching Vercel region (runbook section; Aldo owns `vercel.json`).
- `next build` once stopped with Next's `SecurityFatalError` ("affected by a known security vulnerability … we strongly
  recommend you upgrade") and suggested `next upgrade --agent=security`. As instructed, no upgrade was made; the
  same build passed on retry. Next 16.4.2 is pinned by the lockfile; an upgrade needs its own decision.
- Payments still waits on one ledger query per row, one after another (~350 ms on the emulator). Follow-up: one
  `in` query per page or parallel row queries.
- `next start` logs an Admin SDK `MetadataLookupWarning` (it looks for Google Cloud metadata, which does not exist
  locally); harmless on the emulators.
