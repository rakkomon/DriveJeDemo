# Handoff prompt: DriveJe staging authentication investigation

Please investigate and finish staging authentication in the existing app. Review the actual running browser and server configuration once, reproduce the failure and verify an end-to-end result. Do not start a new portal or replace access controls with demo bypasses.

## Workspace and Git

- Work in C:/Users/harre/Projects/DriveJe-Portal, outside the older Codex worktree.
- Repository: https://github.com/geraldorafaeleffendie/DriveJeWebsite.git
- The single portal branch is school-portal. Latest published organization commit: 60c82d3; foundation commit b22bd9c. The extra portal branch was removed at the user's explicit request, with the original school-portal history preserved.
- The user was upset that a prior assistant pushed when they asked for instructions. Do not commit, push, merge, rename branches, deploy, or change Firebase configuration unless the user explicitly requests the next action. Local diagnostic code changes below are uncommitted. Inspect git status before editing; preserve them.
- Keep every actual environment value in ignored .env.local. Never commit actual web API configuration, service-account JSON, keys, ID tokens, email action links or private logs. Sanitized examples are .env.local.example (emulator) and .env.staging.example (placeholders).

## Current issue and evidence

The user is trying to sign in to their real, separate staging Firebase project. Email-link requests show the application's success message, but no email arrives, including spam. Google sign-in is also reported as not completing; the actual provider/browser error has not yet been captured. Do not infer that a success message proves inbox delivery.

An earlier server on port 4181 was an emulator preview. A later screenshot now confirms the NEW project folder's server reports staging and Next.js 16.4.2 Ready at http://127.0.0.1:4181. Do not continue attributing every failure to the old server without identifying the current process/browser build.

The user corrected .env.local after initially leaving the emulator API key and app ID. Read-only local checks subsequently confirmed: FIREBASE_TARGET=staging; both project IDs match; API key and app ID are no longer the known emulator placeholders; the latest build target is staging; env timestamp predates the build; the configured external credential file exists. These checks do not prove every value belongs to the intended cloud project or that the running browser uses the latest bundle. Do not print the values to verify them.

Firebase CLI login and project listing worked. Windows Node v24.19.0 plus firebase-tools 15.34.0 crashed after output with UV_HANDLE_CLOSING. Running the CLI through Node 22 avoided that crash:

```powershell
npx --yes node@22 .\node_modules\firebase-tools\lib\bin\firebase.js projects:list
```

Do not confuse that CLI exit bug with Firebase email delivery. The MODULE_TYPELESS_PACKAGE_JSON startup warning is not a sign that the local Next server is stuck. Ready means the server should stay running while the user opens the browser.

The user uses Opera, where F12 is intercepted. Ctrl+Shift+I or the browser Developer Tools menu is the alternative; a normal Chrome/Edge window can isolate browser popup/storage behavior. Do not disable browser protections globally. Avoid further long guess-and-check setup loops.

## Current local code patch (uncommitted)

A review found Google catch discarded Firebase error codes and session/membership errors could be invisible on public sign-in. Local changes now:

- lib/portal/authErrors.js: allowlisted Firebase error-to-copy mapping; unknown SDK messages/customData are never rendered. Covers popup blocked/closed, unauthorized domain, disabled provider, invalid web configuration, network/rate/quota failures, invalid email/action links and browser storage failures.
- lib/portal/staffCopy.js: English/BM messages, including a Google popup-waiting explanation.
- components/portal/StaffSignIn.js: preserves safe error codes for Google/email failures; shows public-page session errors; no longer swallows the Google error reason.
- lib/portal/StaffContext.js: preserves safe session/persistence failure reasons and bounds API fetches with a 15-second timeout.
- components/portal/StaffShell.js: shows the preserved safe failure explanation.
- components/portal/__tests__/StaffPresentation.test.js and lib/portal/__tests__/authErrors.test.js: cover popup failure without sensitive payload leakage, email quota refusal versus success, hidden backend failure visibility and error classification.

Verification: 356 tests passed across 70 suites; git diff --check passed. Production build and real-browser sign-in have NOT yet been rerun for this patch because the user's server was still running. Do not claim the actual Google/email delivery root cause is fixed. A read-only cloud configuration check attempted from the sandbox failed with EACCES; no remote configuration was changed. Do not request or expose credentials merely to get around that restriction.

## Architecture and files to inspect

- lib/firebase/client.js: Firebase web SDK config from NEXT_PUBLIC_FIREBASE_*.
- next.config.mjs and lib/firebase/target.js: build target injection, matching project IDs, production guard.
- lib/firebase/admin.js: lazy Admin SDK; external service-account path or private credential env fields.
- lib/portal/StaffContext.js: browser-local persistence, onIdTokenChanged, Google popup and email-link flow, server membership verification and claim repair, realtime removal.
- app/api/portal/session/route.js; lib/server/portalAuth.js; lib/server/portalHttp.js: ID token verification including revocation, membership authorization and error responses.
- components/portal/StaffInvite.js and app/api/invites/accept/route.js: invitation acceptance.
- lib/server/transition.js and authSync.js: authoritative database transitions plus durable claims reconciliation.
- scripts/create-school.mjs: confirmed operator bootstrap; scripts/sync-staff-auth.mjs: confirmed repair. No unauthenticated admin creation.
- firestore.rules: server-only portal writes and current school/staff/version checks.

Authentication and membership are separate: Google/email identity sign-in alone must not grant school access. First admin needs the operator-generated school invitation. The user has been guided through that command, but a successful STAGING school creation/invitation acceptance has not been verified. Determine whether a school/admin invitation exists before rerunning bootstrap. Never create a duplicate school as a workaround.

## Safe investigation sequence

1. Read applicable AGENTS.md and installed Next.js docs before runtime changes. Review the current diff and the patch above.
2. Have the user stop ONLY their current portal server with Ctrl+C before rebuilding. Build/start from the new project folder. Verify the displayed target and browser assets correspond to staging. Do not kill unrelated Node processes or operate the old worktree's server.
3. Open http://127.0.0.1:4181/portal in a normal Chrome/Edge window. Use the same origin throughout. Verify Google sign-in popup result and safe error shown by the patched UI.
4. Verify Firebase Google/email-link providers and authorized hostname in the correct staging project. Keep server and browser web configuration tied to that same project; web config is not the service-account JSON. Do not display actual configuration values in chat.
5. If email still says success but never arrives, inspect the actual identitytoolkit sendOobCode request destination, status and redacted response. Do not copy its URL/API key, email, headers or action link into a report. Firebase's documented Spark email-link sending quota is five emails/day, but only diagnose quota if the response/configuration supports it. Stop repeatedly sending requests.
6. If Google identity succeeds but the portal fails, inspect GET/POST /api/portal/session and the server's safe error codes. Distinguish missing invite/membership from invalid Admin credentials, IAM, wrong project, absent Firestore or a network timeout. Preserve all authorization checks.
7. If needed, guide the user through the existing confirmed create-school operator script for staging and their intended admin email. The script must print target/project and request typed confirmation. Never put a live invitation link in Git.
8. Verify invitation acceptance, correct school/role, browser reload persistence and a separate instructor's role restrictions/deactivation. Document actual results; emulator unit tests alone do not prove cloud authentication works.
9. Only after user acceptance, prepare the next minimal commit. Never silently push or merge it.

## Non-negotiable boundaries

- Protected production project driveje-9fb19 must not be contacted or enabled for this troubleshooting. Do not change production flags/guards.
- No password fallback, hard-coded admin UID/email, client-written membership, allow-all rules, role bypass or fabricated success.
- Step 1 is the staff-access foundation only. Booking, payments, learner management, scheduling and teaching logbooks remain later steps and are visibly disabled. Do not label the whole portal functional.
- The portal has not been penetration tested. Existing dependency-audit.json and checkpoint list unresolved release concerns. Security validation and remaining functionality must be completed before a real release.

## Geraldo's eventual local access

He clones school-portal. For independent emulator review he needs no cloud credentials and creates his own local invitation. For shared staging he needs approved developer/project access and his own authorized backend credential outside Git, plus a separate school invitation for his verified sign-in email. GitHub access, backend Firebase access and school membership are distinct permissions. He opens his own localhost after building/starting his copy. Never share the owner's private JSON through Git or chat.
