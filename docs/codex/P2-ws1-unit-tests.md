# P2: WS1 unit testing for intricate logic (branch `qa/ws1-unit`)

> Paste the Guardrails block from 00-README first.

## Goal
Prove the command layer and pure logic with focused unit tests, and add a coverage gate: **≥ 90% lines and branches on the command layer** (the server commands directory; find it), ≥ 80% on `lib/**` pure helpers. Don't change behaviour. If a test exposes a bug, write a failing test, fix it minimally, and list it in the report.

## Steps
1. Run coverage first: `npx jest --coverage --coverageReporters=text-summary --coverageReporters=json-summary`. Save the baseline numbers in the report.
2. Add `coverageThreshold` in the Jest config for the command-layer path, set to the targets above. CI must fail below them.
3. Existing tests live in `lib/app/__tests__` (pricing, pilotBooking, jpjRequirements, exportProfiles), `lib/server/__tests__` and `tests/portal/*.integration.test.mjs`. Extend them; don't duplicate. Use the real codes: licence classes `D | DA | B2 | BFULL`; stage keys `registered, kpp01_theory, kpp01_computer, ldl, kpp02, kpp03, qti, jpj, pdl, retake`; `pilotQuote` with `sstBasisPoints: 800` and `serviceFeeSen: 0`.
4. Write tests (table-driven where possible) for:
   - **Pricing:** the legacy `quote()` in `lib/app/pricing.js` still has a 10% service fee for non-v2 packages. Assert that every partner (schemaVersion 2) quote has `serviceFee` 0, and that no partner screen shows the legacy fee. Integer sen only. Price + 8% SST rounded half-up to the sen (assert the rounding rule the code uses and document it). Zero DriveJe fee for partners. Metro fixtures: DA 350000 → SST 28000 → 378000; B2 80000 → 6400 → 86400; B Full 130000 → 10400 → 140400; variants 90000 → 7200 → 97200.
   - **Quote immutability:** after a package price edit, existing bookings keep the frozen quote; any attempt to mutate a quote is refused.
   - **Payment stages:** 2–4 stages; the sum must equal the total; exact amounts only; partial and excess refused; reversal appends and restores the due state; reversing twice is refused; stage 1 is refused without an IC on file.
   - **Registration:** MyKad 12 digits; IC↔DOB (YYMMDD, century inferred, invalid dates such as 990230 refused); minimum age per class at the registration date (B2 16, D/DA 17), including the boundary on the birthday itself and 29 Feb birthdays.
   - **Intake placement:** next weekly intake with seats; overflow to the following week; **capacity race**: simulate two concurrent placements for the last seat with the transaction runner and assert exactly one wins (emulator test if a transaction is needed).
   - **Stage transitions:** computer test 42/50 pass, 41/50 fail to Retake, 56/70 combined; minimum hours car 5.5 circuit / 10 road / 0.5 QTI, motorcycle 9.5 / 6 / 0.5; LDL older than 2 years from first issue is refused; JPJ test blocked until the final stage is paid; evidence required.
   - **Export:** every transform (dates, IC dashes, phone formats, case, value maps); formula escaping for `= + - @`, tab and CR; header check; invalid-date block; stable learner ref; changed-since-export; sensitive fields off by default and needing recent auth.
   - **Idempotency:** the same idempotency key returns the same result, for booking create, payment record and accept.
   - **Cross-school denial:** every command called with an actor from school B on a school A record is refused and audited.
   - **Instructor projection:** no amount or IC field is ever present in instructor-facing serializers.
5. Name tests after the business rule (for example `"refuses JPJ test when final stage unpaid"`) so the report doubles as a rule checklist.

## Done when
All suites and the build pass with the thresholds on. The report at `docs/portal/checkpoint-ws1-unit.md` contains: baseline vs final coverage per folder, the rule-to-test table, bugs found and fixed, and rules marked TO_CONFIRM (Metro stages, seat limit, 24h timers).
