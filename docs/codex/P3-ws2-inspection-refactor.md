# P3: WS2 code inspection and refactoring (branch `qa/ws2-inspection`)

> Paste the Guardrails block from 00-README first.

Run it in two passes. **Pass A (Fri 20 Nov): report only, change nothing.** **Pass B (Tue 24 Nov): fix**, after Harresh approves the list.

## Pass A: inspect and report
Write `docs/portal/ws2-inspection-report.md` with a table for each item (file, issue, risk, proposed fix, effort S/M/L):
1. **Module type warnings:** find the cause of the Node "type: module" / MODULE_TYPELESS warnings. Propose either `"type": "module"` in package.json or `.mjs`/`.cjs` renames, with the impact on Jest 30, Next config and scripts.
2. **Duplicate helpers:** money formatting, date formatting, IC masking, phone formatting, error mapping, membership checks. List each duplicate and the canonical location.
3. **Native markup outside `components/portal/ui.js`:** raw `<button>`, `<input>`, `<select>`, `<progress>`, `<table>` in portal pages that should use the UI kit.
4. **Dead legacy routes and files:** list them with evidence (no imports, no links, no tests). Don't delete in Pass A.
5. **Error mapping:** every API route returns `{code, message}` with the right HTTP status. List any that don't.
6. **Dependencies:** `npm audit --json` summarised: the 7 high advisories with the package, path, fix version and whether the fix is a semver-major. Never run `--force`.
7. **Secrets:** run `npx gitleaks detect --no-banner --redact --source .`, or the gitleaks binary if installed, over the working tree **and** history (`--log-opts="--all"`). Report findings redacted. Never print a secret value.
8. **Lint:** run ESLint with the repo config and give a count by rule.
9. **Visible developer text:** grep the UI for technical field keys shown to users, `TO_CONFIRM` badges, "fictional" and "demo" wording. List the strings in EN and BM.
10. **Visual polish:** the native progress bar in Settings; the sidebar background stopping on long pages.

## Pass B: fix (only the approved items)
- Fix them in small commits, one theme each: `chore(modules)`, `refactor(helpers)`, `refactor(ui-kit)`, `chore(deps)`, `fix(errors)`, `chore(copy)`, `fix(layout)`.
- **Dependencies:** upgrade one package at a time with `npm install <pkg>@<fixed-version>`, then run all suites after each. If a fix needs a major upgrade of Next, React or Firebase, **stop** and record it as an exception with the advisory, the reachability and the mitigation.
- **Copy:** replace developer text with real EN and BM strings. Keep TO_CONFIRM values in config with a neutral UI ("Not set yet" / "Belum ditetapkan").
- **Progress bar:** use the UI-kit component. **Sidebar:** full-height background (check long pages at 1280 and 390 widths).
- Remove dead routes only if they have no references and the tests pass. Note each removal in the report.

## Done when
`npm audit` shows 0 high, or each remaining one is documented as an exception. gitleaks is clean, or the findings are rotated by Harresh (Codex only reports). Lint has 0 errors. No developer text in the UI. All suites and the build pass. The report is updated with what was done.
