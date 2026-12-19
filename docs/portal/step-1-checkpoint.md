# DriveJe portal: Step 1 checkpoint

Prepared 19 October 2026. **Staff access foundation only; Steps 2–5 are not complete.** Implementation verification used local emulators. Production access was not part of this verification. Source has since been published on the school-portal branch; real staging sign-in remains unverified.

## Build and location

Source branch: `school-portal`, based on `origin/school-portal` at `d6c0e331f41b6c6910797684bdcf283dc2805b2e`. The source foundation and handover documentation are committed. Private environment configuration is excluded from Git. The source ZIP contains this working version, its lockfile, documentation and screenshots; dependencies and local secrets are excluded.

The current local preview is **http://127.0.0.1:4181/portal**. Emulator UI: **http://127.0.0.1:4000**. These addresses work on this computer while the app and emulators are running. The old hosted prototype is a separate artifact and has not been updated with this implementation.

## What works

- Independent staff authentication with email-link sign-in, local persistence, Google provider integration, verified invitation email matching and a clear staff-only refusal. BM/EN copy and the beta app's yellow, black and cream styling are retained.
- `/portal`, `/portal/sign-in`, `/portal/sign-in/finish`, `/portal/invite/[token]` and `/portal/staff`: role-specific shell, phone menu, account overview, staff invitations with licence classes, one-time link copying, pending invitation revocation, and deactivation with a reason.
- API routes: `GET/POST /api/portal/session`, `POST /api/invites/accept`, `GET /api/portal/staff`, `POST /api/portal/staff/invite`, `POST /api/portal/staff/[uid]/deactivate`, `POST /api/portal/invites/revoke`.
- One central transaction function writes membership, invitation status, audit records and reassignment notifications atomically. Firebase Auth claims are reconciled separately through durable pending operations; generation checks close stale-token access and handle an older Auth write finishing after deactivation.
- Operator bootstrap and repair scripts require the operator to type the displayed target project before writing. Emulator/staging targets only. Invites contain 32 random bytes; only their SHA-256 hashes are stored.
- Env-only Firebase SDK configuration, automatic emulators, production guard at boot/API initialization, checked-in rules/indexes, and a staging setup runbook. Portal mode hides learner/marketing routes and legacy staff mutation routes. Site mode hides the portal.
- A deactivated instructor's assigned learners are returned in the staff screen's reassignment list. Actual reassignment is Step 3.

Main implementation: `lib/firebase/target.js`, `lib/firebase/admin.js`, `lib/portal/StaffContext.js`, `lib/server/{transition,authSync,portalAuth,portalHttp}.js`, `components/portal/Staff*.js`, `proxy.js`, `firestore.rules`, and `scripts/{create-school,sync-staff-auth,portal-run}.mjs`.

## Verification

| Check | Result |
| --- | --- |
| Unit/component suite | **345 passed, 69 suites** |
| Auth + Firestore emulator integration checks | **19 passed** after dependency updates |
| Production-style portal build | **Passed**, Next.js 16.4.2 |
| Prototype model reference tests | **18 passed**; reference only, not ported teaching functionality |
| A01 | **Pass in emulator**: bootstrap, verified email-link login, invitation acceptance and school Overview, including browser walkthrough |
| A02 | **Pass in emulator**: instructor invitation with DA licence class, acceptance and instructor-only workspace, including browser walkthrough |
| A03 | **Pass in emulator**: deactivation, stale-token denial, claims removal, audit/reassignment notification and assigned-learner list coverage. Browser: instructor session immediately returned to sign-in after admin deactivation |
| I01 | **Pass for local browser/390px viewport**: invite acceptance, email sign-in and persisted session after reload. Physical-phone/browser-storage behavior remains to validate |
| Authorization refusals | Learner, inactive staff, suspended school, wrong role, another school, stale membership version, expired/revoked/wrong-email invites, self/last-admin removal covered |
| Concurrency | One-time acceptance, cross-school membership, duplicate pending invites and claims reconciliation race covered |
| Rules | Instructor payment amounts denied; school and assignment scopes checked; direct portal writes denied for all client roles; learner own reads retained |
| Route isolation | Local HTTP checks: `/` redirects to `/portal`; `/app`, `/learning`, learner API and legacy staff routes hidden; unauthenticated staff API returns 401 |

The first browser walkthrough found an origin mismatch caused by Next's internal host normalization. Write validation now uses the configured public portal origin, with loopback aliases allowed only for the same emulator port; a regression test covers both local success and staging refusal.

### Explicit limits and release blockers

1. **Google browser walkthrough remains unverified.** The in-app browser did not expose the emulator provider popup and left sign-in waiting. Email-link login was exercised end to end. Verify Google in a normal browser and then on the future staging domain; no real OAuth service was used here.
2. This is not a real multi-device or cloud deployment verification. Realtime sign-out was observed across two independent local origins; offline devices cannot receive a live sign-out event until they reconnect. Server and rules access still requires current active membership.
3. Compatible dependency patches updated the lockfile, including Next 16.4.2 and Sharp 0.35.5, removing the critical advisory. The final `npm audit --omit=dev` still reports **6 findings: 4 high, 2 moderate, 0 critical**. These are dependency-chain entries around Firebase Web's pinned gRPC package and gaxios/UUID; see `dependency-audit.json`. Resolve or formally assess these before any cloud release. No forced downgrade or major override was applied. Development tooling has additional advisories and also needs review before release.
4. Emulator Auth issues unsigned local tokens by design. This checkpoint does not demonstrate production credential, domain, email delivery, rate-limiting, abuse protection or operational monitoring setup. Configure and review those with the staging rollout.
5. Instructor direct reads of rich enrolments are intentionally denied because those documents include financial amounts. Step 3 must supply a price-free projection before instructor learner screens can work.

No other user story is marked passing. A04–A16 and I02–I11 remain for later steps (with A13/A15 listed as later-phase stories in the supplied acceptance file).

## Prototype changes and retained foundations

Browser-local simulator data and mock actions were replaced by real emulator-backed staff membership and server commands. The old prototype is kept under `reference/instructor-prototype` and is never imported by runtime code. Its 18 model tests are preserved separately.

The existing learner AuthContext was not reused for staff because it creates learner profiles and redirects to learner routes. The existing pricing/milestone modules and tests remain for later adaptation. Old claim-only batch-write portal endpoints are fenced off until replaced. Future sidebar entries are visibly disabled, not represented as finished screens. The Overview currently shows account access, not the Step 2 setup checklist or the Step 4 teaching dashboard.

## Defaults and decisions

`lib/policy.js` contains two staff roles and a **7-day invitation lifetime**. Multi-school staff are refused. Invites are copied manually because no mail delivery provider is configured; Firebase email links handle authentication. A lost invite link must be revoked and replaced because plaintext tokens are not retained.

Later-step defaults are centralized but **not implemented workflows**: 24-hour school response window, 72-hour payment window, manual payment recording, 48-hour log confirmation, 30-minute check-in lead, 08:00–18:00 school hours, 240 daily practical minutes, 50 KPP01 seats, supplied module targets, car payment split 40/35/25 and motorcycle 60/40. Confirm these against school operations before implementing the corresponding steps.

## Manual review

1. Open **http://127.0.0.1:4181/portal**. The current local browser review session is an administrator of the fictional emulator school. Switch BM/EN and open **Instructors**.
2. Invite an instructor using a fictional email and select licence classes. Copy the link. Open it in another browser profile/device that can reach this computer, or use `localhost:4181` locally for a separate browser session. A physical phone needs an explicitly configured network-accessible development setup; this preview listens on loopback only.
3. Enter the invited email. In the local emulator terminal, open its email sign-in action link. Finish sign-in and accept the invitation. Reload to check persistence; inspect the instructor navigation.
4. From the admin session, deactivate the instructor with a reason. Confirm the other online session loses access. Learner reassignment itself is unavailable until Step 3.
5. Try `/app` and `/learning` to verify portal isolation. Future navigation entries are intentionally unavailable.

For a clean restart, dependency install, environment setup, bootstrap command, recovery and staging instructions, follow [Running the portal](running-the-portal.md). Emulator records are ephemeral and must be recreated after a reset; no review credentials or live invitation links are packaged.

![Administrator staff access](screenshots/admin-staff.png)

![Instructor at 390px](screenshots/instructor-phone.png)

## Next checkpoint work

Step 2: setup checklist, edit instructor classes, vehicles, school settings/hours, versioned packages and KPP01 capacity. Step 3: learners, requests, manual payments, milestones, reassignment, messages and CSV exports. Step 4: calendar, conflict locks, attendance, logs, confirmation and teaching checks. Step 5: guarded presentation seed, complete presentation walkthrough and deployment readiness. Learner-app changes and a payment gateway are outside this authorized phase.

Stop here for review before Step 2, as requested.
