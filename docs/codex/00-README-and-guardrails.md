# DriveJe pilot: Codex prompt pack (20 Nov 2026)

Run each prompt in Codex from the repo root `C:\Users\harre\Projects\DriveJe-Portal`. Each one is self-contained. Paste the **Guardrails** block at the top of every prompt; Codex also reads `AGENTS.md`.

| File | What it does | When |
| --- | --- | --- |
| P0-git-bash-merge-revision-3.md | Git Bash commands only (no Codex): merge `revision-3` into `pilot`, verify, push | Fri 20 Nov |
| P1-learner-signup-login.md | Passwordless sign-up kept; server-validated learner profile + booking gate (UC-STU-01/02) | Sat 21–Sun 22 |
| P2-ws1-unit-tests.md | WS1: unit tests and coverage gate | Sat 21–Sun 22 |
| P3-ws2-inspection-refactor.md | WS2: inspection, refactoring, audit, secrets, lint, polish | Fri 20 (report) / Tue 24 (fixes) |
| P4-ws3-servers-data-staging.md | WS3: code and scripts for staging, portal mode, backups, runbook rehearsal | Mon 23 and Sat 28–Sun 29 |
| P5-ws4-pen-test.md | WS4: security tests and report, staging preview only | Wed 25–Fri 27 |
| P7-metro-demo-scenario.md | Emulator-only Metro scenario (~28 made-up learners via real commands) for the Metro meeting | Before the meeting (half a day) |
| P8-speed-and-fast-demo.md | Fast `--prod` demo mode, read-only transactions, summary fields to kill N+1 reads, timing logs | Mon 23–Tue 24, after P7 |
| P9-instructor-minimum.md | Stories 4.1 + 4.4: assignment, My learners, can't-teach reasons, behind INSTRUCTOR_WORKSPACE | Mon 23–Wed 25 (ships off if not green by Fri 27) |
| P6-ws5-e2e-proof.md | WS5: integrated end-to-end and manual checklist | Thu 26, re-run Mon 30 |

Branch per prompt: `git switch pilot && git pull && git switch -c <branch>`. Merge back into `pilot` only when green. Freeze tag `pilot-rc1` on Tue 1 Dec.

## Guardrails (paste at the top of every Codex prompt)

```
GUARDRAILS (non-negotiable)
- Repo: DriveJe-Portal, Next.js 16.4 App Router (read node_modules/next/dist/docs before using any Next API, per AGENTS.md), React 19, Tailwind 4, Firebase JS SDK 12.19, Admin SDK 14.5 in route handlers, Jest 30, firebase-tools 15.34.
- Never read, print, copy or edit .env*, .secrets or any credential file. If you need a variable, reference it by name and add it to .env.example with a placeholder.
- Never target the Firebase project driveje-9fb19 (production). Use FIREBASE_TARGET=emulator by default; staging (driveje-school-portal) only where this prompt says so. Do not run any firebase deploy or operator script against production.
- Never git push, never deploy, never change Vercel settings. Commit locally on the named branch only.
- Every portal write is a server command ({db, actor, payload, now}) in a Firestore transaction with a membership check and an audit entry (plus an outbox event where needed). The browser never writes portal data.
- Every record carries schoolId. Instructors never see amounts or IC numbers. IC stays in the restricted sub-document.
- Money is integer sen. No demo wording in the product. Every user-facing string exists in EN and BM.
- Do not use npm audit fix --force. Do not upgrade major versions unless this prompt says so.
- Staging deploys (rules/indexes) need the owner's explicit yes each time; prepare the command and diff, do not run it.
- App Check stays monitor-only for the whole pilot.
- Before finishing: run npm test, test:emulator, test:prototype, test:local and `npm run portal:build`; all must pass. Write a short report at the path this prompt names: what changed, files touched, tests added, anything left TO_CONFIRM.
```

Real script names (from package.json): `test`, `test:emulator`, `test:prototype`, `test:local`, `portal:build`, `portal:local`, `portal:create-school`, `portal:sync-auth`. Operator scripts: `scripts/import-school-setup.mjs`, `scripts/drain-pilot-outbox.mjs`, `scripts/portal-operator.mjs`.

Source-of-truth order when documents disagree: DriveJe-context-transfer (16 Nov) > runbook 12 Nov owner corrections > revision-3 verification > stories.md (its 30 Nov–4 Dec scheduling stories 4.2–4.5 are out of the pilot).
