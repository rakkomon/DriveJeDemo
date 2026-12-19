# P6: WS5 integrated end-to-end proof (branch `qa/ws5-e2e`)

> Paste the Guardrails block from 00-README first. Targets: the emulator (CI) and the staging Vercel preview (manual trigger). Never production.

## 1. Scripted end-to-end (Playwright; reuse existing tooling if present)
Write `e2e/pilot-journey.spec.*`, parameterised by `E2E_BASE_URL` and `E2E_TARGET=emulator|staging`:
1. A learner signs in with an email link (on the emulator, take it from the oobCodes endpoint; on staging, use a test inbox you control) and completes the profile: name, Malaysian mobile, consent. The SMS phone step only runs when `AUTH_REQUIRE_PHONE=true`.
2. The learner compares schools and books Metro Puchong, B2. Assert the quote is RM800 + RM64 SST = RM864 (86400 sen) and that no DriveJe fee appears. Use Metro's approved stages from staging; if they're not in yet, use the walkthrough placeholders and mark the run as placeholder.
3. Office signs in to the portal (test staff via email-link or a custom-token helper in emulator only). Inbox → Accept. Assert the outbox has an acceptance email event and the WhatsApp button is visible.
4. The learner completes the 4-step registration (a valid IC and DOB aged 17).
5. Office verifies the registration. The admin reveals the IC and an audit entry exists.
6. Office records stage 1 with the exact amount. Assert the learner is auto-placed in the next KPP01 intake.
7. Office exports XLSX for changed learners. Parse the file and assert the DSLR v1 columns, text cells for IC, phone and postcode, and the escaping.
8. Negative checks:
   - an admin of a second school cannot see the learner
   - an instructor sees the learner without amounts or IC
   - a second booking by the same learner is refused
9. Repeat steps 2–3 in BM and assert the key strings in BM.
10. Mobile viewport 390×844 for the learner steps.
Save screenshots to `docs/portal/screenshots-e2e/` and a trace on failure.

## 2. Seed and teardown
`scripts/e2e/seed-staging.mjs` and `teardown-staging.mjs`: create and remove the test identities and the second test school on **staging only**, with an audit entry and a typed confirmation. Learners are tagged `e2eRun: <id>` so the teardown is exact.

## 3. Manual checklist
Write `docs/portal/manual-uat-checklist.md` for Metro's office and Harresh, covering real Android Chrome, iPhone Safari, slow 3G, BM toggle, WhatsApp click-to-chat opening the right number, printing the PDF sheet, and opening the XLSX in Excel (no lost leading zeros).

## 4. Production smoke test (doc only)
In `docs/architecture/go-live-runbook.md`, add the production smoke-test steps using **approved** test identities only, with the clean-up and audit. Codex does not run them.

## Done when
The journey is green on the emulator in CI and runnable against the preview with `E2E_BASE_URL=<preview> E2E_TARGET=staging npx playwright test e2e/pilot-journey.spec`. The report at `docs/portal/checkpoint-ws5.md` lists the pass/fail per step and any gaps.
