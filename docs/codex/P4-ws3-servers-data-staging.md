# P4: WS3 servers, database sync and system design (branch `ops/ws3-staging`)

> Paste the Guardrails block from 00-README first. This prompt writes code, config and docs, and may run commands against the **emulator and staging only**. It must not run anything against `driveje-9fb19`; production steps are written as runbook steps for Harresh and Aldo to execute with approval.

## 1. Rules and indexes
- Make sure `firestore.rules` is the merged website + portal rules (see `docs/architecture/` rules-merge doc) and that `firestore.indexes.json` holds every composite index the portal queries need. Run the emulator suites and the rules tests to check there are no missing-index errors.
- Add `scripts/ops/rules-diff.mjs`: given a saved production rules file (path passed as an argument, which Harresh supplies from his backup), print a diff and classify each change as **additive** or **restrictive**. Output only, no deploy.
- Add npm scripts that deploy to **staging only**, with a hard guard: `ops:staging:indexes` and `ops:staging:rules` run `firebase deploy --only firestore:indexes|firestore:rules --project driveje-school-portal`.
  - The guard aborts unless `FIREBASE_TARGET=staging` **and** the project ID equals `driveje-school-portal` **and** a typed confirmation is given.
  - Codex must NOT run these scripts. Harresh runs them after saying yes, as the runbook requires for every staging rules or index deploy.
  - Do not add a production deploy script; production is a runbook step.
- Rules diff against production: the known restrictive changes are:
  - `schools`, `enrolments`, `payments` and `lessons` writes change from `isAdmin()` to `false`
  - claim-only staff (`schoolId` claim) now need membership docs
  - enrolment and payment reads go to school admins only

  Add a rules test for each that documents the intended new behaviour. Also add a regression test for the unchanged learner paths: `users`, `learnProgress`, `quoteRequests` and `reviews`.

## 2. Portal as a second Vercel project
- Confirm `APP_MODE=portal` builds only portal routes and redirects website routes, and that `APP_MODE=website` (default) is unchanged. Add tests for the middleware/routing.
- Write `docs/architecture/vercel-portal-project.md`: a second Vercel project on the same repo, root directory, build command, `APP_MODE=portal`, domain `portal.driveje.com`, the server-only env var list (names only), preview vs production envs, and authorised domains to add in Firebase Auth.

## 3. Email (Resend), prepared but off
- Behind `EMAIL_PROVIDER=fake|resend` (default `fake`), add a Resend sender using `RESEND_API_KEY` (name only) from `notify@notify.driveje.com`. It must be idempotent per outbox event ID.
- Write `docs/architecture/email-dns.md` with the SPF, DKIM and DMARC records to add for notify.driveje.com (values come from the Resend dashboard; leave placeholders). DMARC starts at `p=none` with an rua address.

## 4. Outbox processing for the pilot (no Cloud Functions)
- `scripts/drain-pilot-outbox.mjs` already exists. Extract its processing loop into `lib/server/outboxDrain.js` so the script and a route share it.
- Add `GET /api/cron/outbox`:
  - Vercel Cron calls it with `Authorization: Bearer ${CRON_SECRET}`; anything else gets 401.
  - It uses the same server runtime credentials as the other route handlers.
  - Each run processes at most 25 pending events, idempotent per event ID. It marks each one sent or failed, with the error and an attempt count, and backs off after 5 attempts.
  - It is disabled unless `OUTBOX_DRAIN_ENABLED=true`. With `EMAIL_PROVIDER=fake`, it only logs.
- Add a `crons` entry to `vercel.json`, but **keep the existing `git.deploymentEnabled` block unchanged**. Note in the report that a Hobby plan allows only daily cron, so Aldo must confirm the plan.
- Add emulator tests for the route: auth, batch limit, retry and idempotency.
- Cloud Functions: not in the pilot. Write no skeleton.

## 5. Backups and monitoring (docs + scripts, staging only)
- `docs/architecture/backups-monitoring.md` covers:
  - PITR (7-day) vs scheduled exports to a GCS bucket in asia-southeast1, with a recommendation
  - budget alerts (RM thresholds TO_CONFIRM)
  - alerts for 5xx rate on Vercel, Firestore errors, SMS spend and outbox failures
- `scripts/ops/export-firestore.mjs`, a staging-only wrapper around `gcloud firestore export`, which prints the command when not authorised.

## 6. Data at go-live
- `scripts/ops/demo-manifest.mjs`: read-only. It lists records with `demo: true`, plus any IDs in a supplied team-test list, per collection. It writes `archive-manifest-<date>.json` with IDs and counts, but no personal values.
- `scripts/ops/archive-demo.mjs --manifest <file>`: acts **only on IDs in an approved manifest**. It copies each record to `archive_demo/{collection}/{id}`, then removes the original, with an audit entry. No blanket deletion and no migration of older-format learners (12 Nov owner corrections). Emulator and staging only; production is a runbook step after Harresh approves the manifest. Add tests.
- `scripts/ops/verify-school-ids.mjs`: read-only. Lists schools and checks for Metro's expected ID (`metro-puchong`, TO_CONFIRM) and a Subang branch.

## 7. Runbook
Update `docs/architecture/go-live-runbook.md` so every production step has the exact command or console click, the owner, the approver, a check and a rollback. Include, in order:
1. save the current production rules and indexes
2. Blaze and budget
3. indexes
4. rules (additive first)
5. Auth settings (email link, Phone with MY-only SMS region, password policy, enumeration protection, authorised domains including portal.driveje.com)
6. Vercel envs and the second project
7. Resend DNS
8. merge and deploy
9. smoke test with approved identities
10. audited clean-up
11. demo archive
12. backups and alerts on
13. rollback (previous Vercel deployment, saved rules, index note)

Add a **staging rehearsal** checklist that runs the same steps against `driveje-school-portal`.

## Done when
All suites and the build pass, the staging scripts are guarded, and the docs are written. The report at `docs/portal/checkpoint-ws3.md` lists what Harresh must click or run himself and what needs Aldo.
