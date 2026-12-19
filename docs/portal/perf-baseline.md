# Portal speed baseline (P8)

How measured: `npm run portal:perf` (`scripts/perf-measure.mjs`). It starts fresh Auth + Firestore emulators, seeds the
`metro-demo` scenario through the real commands, and calls each screen's server command directly (no HTTP, no browser):
one warm-up call, then the median of 7 calls. "Reads" are documents returned to the command's transaction
(`tx.get` / `tx.getAll`, counted by `lib/server/perf.js`). It then copies the visible Metro learners inside the same
synthetic school up to 100 learners and measures again. Emulator timings are relative only: production adds a
network round trip per read (see the region note in `docs/architecture/go-live-runbook.md`), so the read count is the
number that matters most.

| Screen | Command |
| --- | --- |
| Overview | `portalOverview` |
| Inbox | `listBookings` (status `requested`, first page) |
| Pipeline | `pipelineOverview` |
| Payments | `paymentOverview` (first page of 25) |
| Export | `exportOverview` (first page of 25) |

Machine: Windows 10 laptop, Node 26.13.1, Firestore emulator 1.22.0, 24 Nov 2026.

## Before (pilot `f94be81` + timing logs only)

| Screen | metro-demo (23 learners) | | 100 learners | |
| --- | ---: | ---: | ---: | ---: |
| | median ms | reads | median ms | reads |
| Overview | 106 | 121 | 259 | 388 |
| Inbox | 42 | 9 | 43 | 9 |
| Pipeline | 79 | 73 | 113 | 214 |
| Payments | 401 | 88 | 395 | 80 |
| Export | 907 | 160 | 1114 | 195 |

Overview and Pipeline grow with the learner count: one `registrations/{id}` read (and, for Overview, a
`stageBalances` query) per learner. Payments and Export are paged at 25 rows, so they are bounded but still read
2–3 extra records per row.

## After (read-only transactions + enrolment `summary`)

| Screen | metro-demo (23 learners) | | 100 learners | |
| --- | ---: | ---: | ---: | ---: |
| | median ms | reads | median ms | reads |
| Overview | 35 | 80 | 50 | 220 |
| Inbox | 30 | 9 | 32 | 9 |
| Pipeline | 33 | 50 | 46 | 120 |
| Payments | 350 | 45 | 352 | 34 |
| Export | 852 | 151 | 1129 | 190 |

## Before → after

| Screen | metro-demo reads | 100-learner reads | metro-demo ms | 100-learner ms |
| --- | --- | --- | --- | --- |
| Overview | 121 → 80 (−34%) | 388 → 220 (−43%) | 106 → 35 | 259 → 50 |
| Inbox | 9 → 9 | 9 → 9 | 42 → 30 | 43 → 32 |
| Pipeline | 73 → 50 (−32%) | 214 → 120 (−44%) | 79 → 33 | 113 → 46 |
| Payments | 88 → 45 (−49%) | 80 → 34 (−58%) | 401 → 350 | 395 → 352 |
| Export | 160 → 151 | 195 → 190 | 907 → 852 | 1114 → 1129 |

What is left, by screen:

- **Overview / Pipeline** now read exactly the 4 staff-membership documents plus their page queries
  (bookings, the enrolment page, classes): 80 = 4 + 30 + 30 + 16 on metro-demo. Nothing is read per learner
  (asserted in `tests/portal/enrolment-summary.integration.test.mjs`). The remaining growth with learner count is the
  page itself (capped at 100 rows, `bounded: true` beyond that).
- **Payments** no longer reads `registrations/{id}` or `stageBalances` per row, but still runs one
  `paymentLedger` query per row, one after another, to list the entries. That sequential wait is most of its
  350 ms. Follow-up (not in P8): one `enrolmentId in [...]` query per page, or run the row queries in parallel.
- **Export** is unchanged by design: it renders each row from the restricted registration values and re-checks
  pins, so it must read `registrations`, `learners/{id}/restricted/registration` and `stageBalances` per row. Only the
  read-only transaction applies. Small differences are emulator noise.
- **Inbox** was already a single page query.

Numbers on every screen are identical with and without `summary`: `portalOverview`, `paymentOverview` and
`pipelineOverview` are compared field-for-field on metro-demo before and after stripping and backfilling `summary`.

## Payments: one ledger read per page (feat/today-whatsapp)

`paymentOverview` used to run one `paymentLedger` query per row, one after another (the remaining cost noted above).
It now runs one `enrolmentId in [...]` query for the page (at most 25 ids, under Firestore's 30-value `in` limit),
alongside the fallback reads for records without a `summary`. Each row still gets at most 100 entries in document-ID
order, filtered to the school and sorted by `recordedAt`, exactly as before; if a page ever holds more entries than
that query's limit allows, it reads row by row as before. No new index: `in` on one field uses the single-field index.

`tests/portal/today-whatsapp.integration.test.mjs` compares every page on metro-demo with the old per-row version
(kept in the test as the reference): identical result, identical documents read, fewer queries; also with a stray
other-school ledger entry and one record without a summary.

Measured with `npm run portal:perf` (same machine and method, 24 Nov 2026):

| Payments | metro-demo ms | metro-demo reads | 100-learner ms | 100-learner reads |
| --- | ---: | ---: | ---: | ---: |
| P8 (per-row ledger queries) | 350 | 45 | 352 | 34 |
| Batched ledger read | 55 | 46 | 45 | 35 |

The other screens in the same run: Overview 47 ms / 80 reads, Inbox 20 / 9, Pipeline 35 / 50, Export 878 / 158
(100 learners: 64 / 220, 28 / 9, 64 / 120, 1049 / 183). Read counts for the paged screens (Payments, Export) move by a
few between runs because the seeded enrolments get fresh random document IDs, so a different 25 land on the first page;
within one run the batched and per-row versions read the same documents.

## Fast demo mode

`npm run portal:local -- --prod --scenario metro-demo` builds both servers once (`next build` into `.next-site` and
`.next-portal` in the isolated runtime folder) and serves them with `next start`. Measured on this laptop:

- Cold run (sources changed): seeding 31 s, both builds 33 s, servers ready in about 0.5 s; `--smoke` passes in 84 s in total.
- Warm run (unchanged sources and scenario): "Production build is up to date; skipping next build", servers ready
  1 s after seeding (38 s from the command to DRIVEJE LOCAL IS READY).
- First request to all 22 portal and 10 website pages: HTTP 200 in 28–251 ms (no compile wait). The two
  outliers of ~2.1 s on the first `localhost` request per server are the Windows client trying `::1` first; the
  same page via `127.0.0.1` answers in 43 ms. In `next dev` each page's first open compiles it instead.
