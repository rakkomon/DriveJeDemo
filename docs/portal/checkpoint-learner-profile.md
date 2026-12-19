# Learner profile checkpoint

P1 retains Firebase email links and Google sign-in and adds a bilingual learner profile step required only before booking. Ordinary sign-in and Learning Hub use do not require profile completion or a phone number. The server validates the name, Malaysian mobile number and consent version. The pilot booking command requires a completed profile and uses its contact details for the booking, enrolment and learner records.

## Files

- Validation and messages live in `lib/app/learnerProfile.js` and `lib/app/appTranslations.js`.
- `app/api/learner/profile/route.js`, `lib/server/commands/learnerProfile.js`, `lib/server/commands/booking.js` and `firestore.rules` implement verified ownership, idempotent saves, the hourly rate limit, masked auditing, booking and client access rules.
- `components/app/LearnerProfileGate.js`, `SignIn.js`, `SignInFinish.js`, `PilotEnrolFlow.js` and `app/app/profile/notice/page.js` implement the learner flow and bilingual consent notices.
- `scripts/portal-local.mjs` and `scripts/portal-local-fixtures.mjs` extend the email-link smoke path through profile save, Metro DA booking and inbox lookup.
- `.env.example` and ADR-012 document the configuration and staging checks.

## P1 verification — completed 24 November 2026 (before P1b)

The final runs used the actual DJ-P1 checkout on feat/learner-profile, with explicit emulator configuration and demo-driveje. No environment or credential files were read, no real Firebase project was used, and nothing was pushed or deployed.

| Check | Result |
| --- | --- |
| npm test | 92 suites, 560 passed, zero failed. |
| npm run test:emulator | 95 passed, zero failed/skipped, including all 15 previously failing HTTP/profile cases. The website-booking-to-portal test completed in 25.1 seconds; whole emulator suite 145.5 seconds. |
| npm run test:local | 3 passed. |
| npm run test:prototype | 43 passed. |
| FIREBASE_TARGET=emulator FIREBASE_PROJECT_ID=demo-driveje npm run portal:build | Passed. The initial diagnostic build compiled successfully but exited to show a Next.js security advisory; the final build completed with exit 0. No dependency upgrade was performed. |
| npm run portal:local -- --smoke | Not run in this debugging task. |

Logs: C:/Users/harre/AppData/Local/Temp/DriveJe-P1-font-fix-ZT8gEZ/. Test and diagnostic servers were stopped; ports 4280, 4281, 8080 and 9099 had no listeners at final verification. These results supersede the earlier pending HTTP results.

## Root cause

The four-minute timeout hid a compilation failure in the shared root layout, not evidence of a failure in SignIn.js, SignInFinish.js or LearnerProfileGate. The failed run's retained portal log at .next-http-portal-38124/dev/logs/next-development.log repeatedly reported:

- Module not found: Can't resolve '@vercel/turbopack-next/internal/font/google/font'.
- next/font/google queries have exactly one entry.
- Import trace: the generated Plus Jakarta Sans module -> app/layout.js.

The website log did not show the same font-resolution failure. With visible logs and the original mode/environment settings, sequential requests to /app/sign-in on 4280 and /portal/sign-in on 4281 both returned HTTP 200 without redirects, in approximately 3.5 and 4 seconds. That confirms the failure was intermittent; the exact internal Turbopack trigger was not established. No sign-in-route change was intended or needed. The security-upgrade advisory observed during the diagnostic build was a separate interruption, not the font error recorded by the failed portal run.

Fix: app/layout.js now loads the existing Plus Jakarta Sans variable font using next/font/local, bypassing that font's Google-query resolution path. app/fonts/ contains the unmodified font extracted from brand-assets/plus-jakarta-sans.zip, its OFL license and provenance/checksum. The existing CSS variable, normal style, swap display and supported 200–800 weights are preserved. Inter and Manrope remain unchanged; this is not a claim that every font is now offline.

No auth/booking logic, HTTP assertions, startup timeout, test start helper or Firestore rules were changed. The unchanged emulator HTTP/profile suite provides regression coverage and now passes with both test servers started concurrently. No additional test was needed to duplicate those route-compilation checks. The font fix and checkpoint are committed only on feat/learner-profile.

## TO_CONFIRM

- Confirm the EN and BM terms and privacy copy, the deployed consent version and the MCMC mobile prefix table.
- Confirm the email-link and Google configuration against the staging console checklist in ADR-012.
- Phone OTP and its wrong-number, duplicate-number and stale-token tests are deferred under the P1 cutoff. Keep `AUTH_REQUIRE_PHONE=false` for the pilot.

## P1b: booking-only profile gate — 24 November 2026

Checkout: DJ-P1b, branch fix/profile-gate. No other checkout was modified and nothing was pushed or deployed.

- SignIn renders its signed-in account view without LearnerProfileGate, retaining the existing safe next redirect.
- SignInFinish redirects directly to readNextParam() or /app/profile, instead of detouring through sign-in for profile completion.
- PilotEnrolFlow still requires the profile before displaying the booking form. Its production code and the server booking command's profileIncomplete check are unchanged.
- Profile saves now allow 20 attempts per learner per UTC-aligned hour. Attempt 21 returns 429 and Retry-After. Receipt replay, validation counting and newer-window protection are unchanged.
- ADR-012 reflects the booking-only requirement and the 20-attempt policy.

Regression coverage: five new sign-in/email-link tests verify no phone/profile form, no profile API request, preserved booking-next navigation, the default account destination and external-next rejection. The enrolment test explicitly checks that Request a place remains absent while the phone/profile form is displayed. Rate-limit unit tests cover attempts 20/21 with the delayed-hour edge case; emulator coverage allows twenty saves then refuses the twenty-first. The existing emulator test still refuses a verified learner's booking without a profile.

| Check | Result |
| --- | --- |
| npm test | 93 suites, 565 passed, zero failed |
| npm run test:emulator | 95 passed, zero failed/skipped |
| npm run test:local | 3 passed |
| npm run test:prototype | 43 passed |
| FIREBASE_TARGET=emulator FIREBASE_PROJECT_ID=demo-driveje npm run portal:build | Passed, exit 0 |

Logs are ignored artifacts inside this checkout at .next-p1b-checks/. Ports 4280, 4281, 8080, 9099, 4400, 4500 and 9150 were free before the run and clear after it. All Firebase testing was emulator-only. No environment/credential files were read. Existing TO_CONFIRM items above remain unchanged.
