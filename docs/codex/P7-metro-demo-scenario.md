# P7: `metro-demo` scenario for the local launcher (branch `demo/metro-scenario`)

> Paste the Guardrails block from 00-README first. **Emulator only.** This is test data for a sales demo on Harresh's laptop. It never goes into the product, staging or production, and there is no "demo" wording in the UI.

## Goal
`npm run portal:local -- --scenario metro-demo` starts the normal local session and also seeds a realistic Metro Puchong history. Every number on Overview, Payments, Pipeline and Export must come from the real code. **Every write goes through the same server commands the API routes call.** Read each route in `app/api/**` to copy the exact payload shapes. Never write `bookings`, `enrolments`, ledgers, balances or classes directly.

## Build
1. `scripts/portal-local-scenarios.mjs` exports `seedMetroDemo({db, auth, now})`. Call it from `scripts/portal-local.mjs` after `seedLocalFixtures()` when `--scenario metro-demo` is passed. Without the flag, behaviour is unchanged.
2. Keep `assertLocalTarget()`: refuse anything but `demo-driveje` on the loopback emulators.
3. Packages, through `saveSetup` as the admin `local-admin`, with Metro's prices from the onboarding form (sen, SST 800 bp, fee 0, all "until pass"):
   - DA: 350000. Stages 40/35/25 of the 378000 total: 151200 / 132300 / 94500. Triggers: before KPP01, after LDL, before KPP03.
   - B2: 80000, variant without MyKad 90000. Stages 60/40.
   - B Full (`BFULL`): 130000, variant for B2 holders 90000. Stages 60/40.

   Stage amounts must add up exactly to the total. Label every stage set "Proposed – for Metro to confirm" in the package description shown in Settings, not in learner-facing copy.
4. KPP01 classes through `generateClasses`: 8 weekends from 6 weeks ago to 2 weeks ahead, capacity 10. Make one past weekend full so overflow shows.
5. About 28 learners, created as Auth users plus `users/{uid}`, like `LOCAL_USERS`. They use obviously made-up Malay, Chinese and Indian names; `@example.invalid` emails; `+6010000xxxx` phones; and fictional ICs that are valid in format and match the DOB and the class age. Drive each one with a backdated `now` (spread over 42 days) through the commands below, in this mix:
   - 4 requested (`requestBooking` only)
   - 2 declined (`decideBooking` with a fixed reason)
   - 3 accepted, no registration
   - 2 registered, not verified (`saveRegistration` as the learner)
   - 3 verified, stage 1 unpaid
   - 6 paid stage 1 and placed in KPP01 (`recordPayment` → `placeIntake`), including the full weekend
   - 4 with a computer test via `recordMilestone`: 3 passed (42 or more of 50) and 1 failed (Retake)
   - 3 with LDL (`recordLdl`) and KPP02/KPP03 hours (`logHours`), one also paid stage 2
   - 1 JPJ passed and at PDL, all stages paid
   - 1 stage-1 payment recorded and then reversed with a reason (`recordPayment` action `reverse`)

   Mix the classes: about 60% DA, 30% B2, 10% B Full.
6. The scenario must be repeatable: same seed, same data. Use a fixed PRNG seed and fixed idempotency keys.
7. Print a summary when it finishes: counts per stage, RM collected and outstanding, and the full and next weekend classes.

## Tests
`tests/portal/metro-demo-scenario.integration.test.mjs` runs the seeder on the emulator and asserts:
- `portalOverview` returns the expected counts and money totals
- the full class is at capacity and the overflow learner is in the next week
- `paymentOverview` totals match the ledger
- an XLSX export of the ready learners passes every guard
- the second school sees none of it
- the seeder refuses a non-emulator target

## Done when
All suites and `portal:build` pass, `npm run portal:local -- --scenario metro-demo` reaches **DRIVEJE LOCAL IS READY** with the data visible, and the report is at `docs/portal/checkpoint-metro-demo.md`, with the summary and a list of screenshots.
