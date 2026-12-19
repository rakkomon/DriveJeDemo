# Metro Puchong local scenario

Run `npm run portal:local -- --scenario metro-demo` and use the Metro administrator’s local sign-in link. The launcher requires the `demo-driveje` project and the loopback Auth and Firestore emulators.

The scenario adds 36 fictional learners to the usual five local test accounts. The normal pending booking remains, so Overview starts with 37 requests. Every date follows the day it runs (Malaysia time); a replay on the same day keeps the saved data and audit counts. The scenario uses the server commands for packages, classes, learner profiles, bookings, evidence, registration, payments, intake placement, milestones and export setup. The seed fixes learner inputs and command keys. A replay with the same clock keeps the saved data and audit counts. On a fresh emulator, Firestore and the commands assign fresh document identifiers.

| Overview at launch | Count |
| --- | ---: |
| Pending / accepted / declined | 5 / 30 / 2 |
| Verified / stage 1 paid / placed | 25 / 21 / 22 |
| Registered / KPP01 theory | 8 / 11 |
| LDL / KPP03 / Retake / PDL | 3 / 3 / 1 / 4 |
| Ready for XLSX export | 21 |
| Collected | RM35,467.20 |
| Outstanding | RM41,644.80 |
| Today: requests waiting / payable now / weekend classes | 5 / 16 (RM16,551.00) / 2 (7 of 20 seats) |
| Setup progress (fictional demo hours saved) | 67% (6 of 9) |

The placed count includes the learner with a reversed payment whose seat is held for office review. The eight weekends (six back, this weekend and next) have 16 KPP01 classes with 10 seats each. This weekend's Saturday class has 7 learners; next weekend's Saturday has 4, who paid in full and asked the office for that weekend (moved with the audited reason `learner_requested`). The Sunday class six weekends ago is full and the overflow learner is in the next Saturday class. Nobody waits for a class: placement seats every eligible learner while a class ahead has a free seat. Opening hours are fictional: Mon–Fri 09:00–18:00, Sat–Sun 08:00–17:00.

## Screenshots

- [Overview](screenshots-metro-demo/01-overview.png) shows the school-wide funnel, balances and next weekend.
- [Payments](screenshots-metro-demo/02-payments.png) shows stage balances for the first 25 loaded rows. The emulator test reconciles all pages with the ledger.
- [Pipeline](screenshots-metro-demo/03-pipeline.png) shows the stage counts, Retake and PDL.
- [Exports](screenshots-metro-demo/04-exports.png) shows the XLSX profile, its guards and the first page of the queue.
- [Package Settings](screenshots-metro-demo/05-packages.png) shows the proposed schedules' descriptions in BM. DA v1 is the original launcher fixture and DA v2 is the scenario schedule.

## Files

| File | Change |
| --- | --- |
| `scripts/portal-local-scenarios.mjs` | Seed and print the emulator history. |
| `scripts/portal-local.mjs`, `scripts/portal-local-fixtures.mjs` | Add the optional launcher scenario and use its capacity-10 class calendar. |
| `lib/server/commands/setup.js`, `components/portal/SetupWorkspace.js` | Save and display bilingual package descriptions in Settings. |
| `scripts/portal-run.mjs`, `tests/portal/metro-demo-scenario.integration.test.mjs` | Add emulator coverage for counts, capacity, overflow, ledger reconciliation, replay, school isolation and XLSX approval and download. |

## Verification

The isolated working tree, including the separately staged learner-profile changes, passed 558 unit tests, 95 emulator tests, 43 prototype tests and three launcher tests. Both Metro emulator tests also passed against the standalone P7 candidate. The portal build passed on retry after Next.js displayed an advisory for the installed version. The Metro launcher reached `DRIVEJE LOCAL IS READY` and the administrator sign-in opened all five captured screens.

The standalone `--scenario metro-demo --smoke` run also passed email-link sign-in, the learner booking and office acceptance flow, the second-school denial and the local email check.

## TO_CONFIRM

- Metro’s proposed payment stage splits and triggers, including the two variant schedules.
- The weekend timetable and the capacity assumptions used in the scenario.
