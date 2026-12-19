# Demo polish checkpoint — 26 November 2026

Branch: `fix/demo-polish`. Base: `origin/pilot` at `69f1058` (`origin/fix/today-alignment` did not exist).
Working folder: `C:\Users\harre\Projects\DriveJe-Portal`.
Only this branch was pushed. No deployment, real Firebase connection, or credential changes.

## Completed and pushed
- `a6fcfd9`: school-neutral EN/BM wording. 587 unit tests passed.
- `6c6fe36`: Today count/label/button columns; desktop and 390 px checked in EN/BM. 587 unit tests passed.
- `a030b21`: school-wide server Payments totals and tab counts, independent of the 25-row page. 588 unit tests passed.
- `65a4b67`: Automations describes automatic invitations/seat placement, office-triggered WhatsApp/payment reminders, setup-dependent void rules and 60-day LDL visibility. 590 unit tests passed.

## Final verification
Clean detached verification checkout: `C:\Users\harre\Projects\DJ-Demo-Polish-Verify`.
- Unit: 97 suites, 590 passed.
- Emulator: 107 tests, 92 passed, 15 failed in the shared HTTP startup hook.
- Local launcher: 6 passed.
- Prototype: 43 passed.
- Portal production build: passed.
- `npm run portal:local -- --prod --scenario metro-demo --smoke`: passed.
  Both production servers built and started. Five email-link sign-ins, learner profile, Metro DA booking, office acceptance, learner result, second-school denial and fake acceptance email passed.

The new Payments emulator regression passed: 16 payable learners, 1,655,100 sen (RM16,551.00), identical across pages and matching Today. Batched ledger equivalence and cross-school/instructor refusals also passed.

## Remaining verification issue
During the emulator suite, /app/sign-in returned 200; /portal/sign-in returned 500 from Next's generated Manrope font module:
`Module not found: Can't resolve '@vercel/turbopack-next/internal/font/google/font'`
with `next/font/google queries have exactly one entry`.
The shared startup helper timed out at 240000 ms, failing its 15 dependent HTTP tests. No timeout or expectation was changed. This suite is NOT fully green. Production builds and the production-mode smoke passed; investigate/retry the development-server font compilation separately before merging.

## Architecture / limits
Payments headline statistics are calculated inside the existing membership-guarded read-only transaction. They reuse payableStage (Today's rule), query only the caller's school, use integer sen and include month-net reversals in Malaysian time. The table and ledger remain paginated; headline counts intentionally describe the whole school, not local search results. Missing cached summaries fall back to registration/balance reads.
The aggregate currently reads all school enrolments and payment ledger records on each page request. For larger schools, introduce transactionally maintained rollups with equivalence tests. Today's existing 100-record bound remains unchanged.
No payment-write, membership, security-rule or package changes were made.

Logs: Windows temporary folder, `demo-polish-final-test-emulator.log`, `demo-polish-final-test-local.log`, `demo-polish-final-test-prototype.log`, `demo-polish-final-portal-build.log`, `demo-polish-final-portal-local.log`. Local smoke logs contain synthetic sign-in links; do not publish them.
