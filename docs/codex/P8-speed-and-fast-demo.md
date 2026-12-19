# P8: Speed: fast demo mode, fewer reads, read-only transactions, timings (branch `perf/speed`)

> Paste the Guardrails block from 00-README first. Do it after P7. Behaviour must not change: every existing test stays green, and the numbers on every screen must be identical before and after.

## 1. Fast local mode (the Metro demo)
- `scripts/portal-local.mjs` currently runs `next dev --webpack`, so each page and API route compiles on first open.
- Add `--prod`:
  - build once with `next build`, using separate `NEXT_DIST_DIR`s for the site and portal modes (`.next-site`, `.next-portal`)
  - start both with `next start` against the same emulators and fixtures
  - keep all the existing guards (emulator-only target, port checks, no `.env` reading)
- Cache the build: skip rebuilding if the source snapshot hash hasn't changed since the last `--prod` build.
- Combine it with the scenario: `npm run portal:local -- --prod --scenario metro-demo`.
- Add a launcher test for flag parsing and for the refusal of non-emulator targets.

## 2. Timing logs
- Add `lib/server/perf.js`, which wraps a command and logs `[perf] <command> <ms>ms <reads> reads`.
- Count reads by wrapping `tx.get` and `tx.getAll` inside the wrapper.
- It's on when `PERF_LOG=1`, and always on in `portal:local`. Never log payloads or personal values.
- Apply it in `portalHttp.handlePortal` or per route.
- Write `docs/portal/perf-baseline.md` with before and after numbers for Overview, Inbox, Pipeline, Payments and Export, measured on the `metro-demo` scenario (~28 learners) and on a 100-learner synthetic run.

## 3. Read-only transactions for screens that only read
- `portalOverview`, `pipelineOverview`, `paymentOverview`, `exportOverview`, `listBookings`, `listSetup` and `setupReadiness` only read.
- Run them with `db.runTransaction(fn, {readOnly: true})`, which takes no locks and causes no contention retries. Check the firebase-admin 14.5 API in `node_modules` first.
- Keep `readStaffInTransaction` as the first step.
- Write commands are unchanged.

## 4. Remove N+1 reads with summary fields
Add a denormalised `summary` map on `enrolments/{id}`:
`{registrationStatus, receivedSen, totalSen, paidStageCount, firstStagePaid, currentStage, intakeClassId, ldlExpiresOn}`
- Every command that changes one of these updates `summary` **in the same transaction**: `saveRegistration` (verify and edit), `recordPayment` (record and reverse), `placeIntake`, `recordMilestone` and `recordLdl`.
- The overview and list commands read `summary` from the enrolment query result instead of fetching `registrations/{id}` and `stageBalances` per row.
- Keep a fallback for records without `summary` (read the old way and log `summaryMissing`).
- Add `scripts/ops/backfill-enrolment-summary.mjs`: dry run by default; `--apply` is for emulator and staging only; production is a runbook step.
- Add an index if any new query needs one (update `firestore.indexes.json`).
- **Tests:**
  - For every command that writes `summary`: an emulator test that `summary` equals a fresh recomputation from the source records.
  - An equivalence test: `portalOverview`, `paymentOverview` and `pipelineOverview` return identical results with and without `summary` on the `metro-demo` data.
  - A read-count test: overview reads ≤ 5 documents plus the enrolment page, regardless of learner count.

## 5. Production region (doc only)
Add a section to `docs/architecture/go-live-runbook.md`:
- confirm the Firestore location of `driveje-9fb19`
- set the Vercel function region to match (for example `"regions": ["sin1"]` for asia-southeast1)
- note why: every Firestore read is a round trip

Do not edit `vercel.json` (Aldo owns deployment).

## Done when
All suites and `portal:build` pass, the perf baseline doc shows the before and after numbers, and `npm run portal:local -- --prod --scenario metro-demo` opens every screen without a compile wait. Report at `docs/portal/checkpoint-speed.md`.
