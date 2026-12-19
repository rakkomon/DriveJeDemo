# P5: WS4 pen testing of the web app (branch `sec/ws4-pentest`)

> Paste the Guardrails block from 00-README first. **Targets: the emulator and the staging Vercel preview of `pilot` ONLY.** Never www.driveje.com, never portal.driveje.com in production, never `driveje-9fb19`. Use only test accounts created on staging. Keep request rates low (≤ 5 req/s) on the preview.

## 1. Automated security tests in the repo (run in CI)
Create `__tests__/security/`:
- **IDOR / cross-school matrix:** enumerate every route under `app/api/**`. For each route, run as anonymous, learner A, learner B, instructor (school A), office (school A) and admin (school B) against school A resources. Assert the expected status (401, 403 or 404 with no data leak) and that instructors never get amounts or IC. Generate the route list automatically so a new route without a matrix entry fails the test.
- **Auth abuse** (sign-in is passwordless: email link or Google):
  - the profile-save rate limit returns 429
  - the email-link send UI shows the same response for known and unknown emails
  - a forged or unverified-email ID token is refused by `identify()`
  - a tampered `users/{uid}` profile never reaches a booking
  - phone confirm, when the flag is on, refuses a token whose `phone_number` differs
  - a stale token (`auth_time` older than 10 minutes) on sensitive actions is refused
  - session fixation: session cookies (if any) rotate on sign-in and are `HttpOnly`, `Secure` and `SameSite=Lax`
- **Firestore rules fuzzing** with `@firebase/rules-unit-testing`: for every collection, try random field additions, type changes, other users' `uid`, `schoolId` swaps, and writes to server-only fields (`phoneE164`, `status`, `consent`, ledgers, audits, outbox, `rateLimits`, `phoneIndex`). Every one must be denied. Run 500 or more generated cases with a fixed seed.
- **Injection:**
  - CSV and XLSX export with names and addresses starting with `= + - @`, tab, CR and `=HYPERLINK(...)`: every one is escaped
  - XSS payloads in all learner-entered fields (name, address, review text, quote request) rendered in the portal and website: no execution, no `dangerouslySetInnerHTML`
- **Downloads:** export download links expire (state the TTL) and are bound to the requesting user. Reuse by another user is refused.
- **Headers:** a test that fetches key pages from `next start` and asserts CSP (no `unsafe-inline` for scripts, or nonce-based), `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `frame-ancestors 'none'` (or X-Frame-Options DENY) and HSTS (production config). If headers are missing, add them in `next.config` or middleware, keeping reCAPTCHA, Firebase and Google sign-in working.

## 2. OWASP ZAP (Harresh runs; Codex writes the config)
- `security/zap/baseline.sh`: Docker `ghcr.io/zaproxy/zaproxy:stable zap-baseline.py -t <PREVIEW_URL> -r zap-baseline.html -c zap-rules.conf`.
- `security/zap/auth-scan.md`: how to run an authenticated scan using a staging test admin's session (context file, exclusions for sign-out and destructive routes, a low thread count).
- Git Bash usage at the top of each file.

## 3. ASVS checklist
`docs/security/asvs-l1-checklist.md`: ASVS 4.0.3 L1 plus these L2 items: V2 authentication, V3 sessions, V4 access control, V5 validation, V7 logging, V8 data protection, V12 files, V13 API, V14 config. Each item is marked Pass, Fail or N/A, with evidence (a test name, a file or a screenshot).

## 4. Report
`docs/security/pentest-report-2026-11.md` contains:
- scope and dates
- method
- findings table: ID, title, severity (CVSS-ish High/Med/Low), affected route, evidence, fix, status
- residual risks
- a sign-off line

Residual risks to list include App Check in monitor mode for the whole pilot (by design) and no rate limit on `quoteRequests` create (rules only).

Fix every High and Medium in this branch with a test. Lows can be accepted with a reason.

## Done when
The security tests are in CI and green; the report and checklist are written; ZAP scripts are ready for Harresh to run on the preview; all suites and the build pass.
