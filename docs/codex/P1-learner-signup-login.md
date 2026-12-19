# P1: Learner sign-up and login: passwordless, profile validated on the server (branch `feat/learner-profile`)

> Paste the Guardrails block from 00-README first. Revised 20 Nov after reading the pilot code.

## Context (as it stands in `pilot`)
- Learners sign in **without a password**: an email link (`sendSignInLinkToEmail` / `signInWithEmailLink`) or Google (`signInWithPopup`). See `lib/app/AuthContext.js` and `components/app/SignIn.js`. Keep this; do not add passwords.
- `lib/server/commands/booking.js` `requestBooking` already requires `actor.emailVerified === true`. `lib/server/portalAuth.js` `identify()` verifies ID tokens.
- In the production rules, learners can self-write `users/{uid}` and `learnProgress`, create `quoteRequests` and create `reviews`. That **must stay compatible**; see the runbook's 12 Nov owner corrections. So a validated profile cannot live in `users/{uid}`.
- Use cases: UC-STU-01 (Register) and UC-STU-02 (Sign in) in the "DriveJe Use Cases v1 (Pilot)" doc. Every alternative outcome there needs a test.

## Build
1. **Validators** in `lib/app/learnerProfile.js`: pure functions shared by server and client. The client only mirrors them for the UX.
   - `normaliseName` / `validateName`:
     - trim, collapse whitespace, NFC; 3–100 chars
     - allowed: Unicode letters, combining marks, spaces and `' ’ - . @ /`; at least 2 letters
     - must accept "Nur Aisyah binti Abdullah", "Muthu a/l Rajan", "Siti a/p Kumar", "Ahmad @ Ali bin Hassan", "O'Neil", "Tan Wei-Ling"
     - must reject "a", "John123", "<script>alert(1)</script>" and names made only of punctuation
   - `normaliseMyMobile`:
     - accepts `012-345 6789`, `0123456789`, `60123456789`, `+60123456789`, `+60 12-345 6789` and returns E.164
     - prefixes 010, 012, 013, 014, 016, 017, 018 and 019 take 7 more digits; 011 takes 8
     - reject 015 (`phoneNotMobile`), landlines, non-+60 numbers and wrong lengths (`phoneInvalid`)
     - keep the prefix table in one constant with a `TO_VERIFY: MCMC numbering plan` comment
   - Codes: `nameInvalid`, `phoneInvalid`, `phoneNotMobile`, `consentRequired`. Add EN and BM messages to `lib/app/appTranslations.js`.
2. **Server-only profile** `learnerProfiles/{uid}`: `{fullName, phoneE164, consent: {version, at}, complete: true, phoneVerifiedAt: null, updatedAt}`.
   - In `firestore.rules`, add `match /learnerProfiles/{uid} { allow read: if isSelf(uid); allow write: if false; }` and also `phoneIndex` and `rateLimits` with no client access.
   - Do NOT change `users/{uid}`. Add a rules test proving `users/{uid}` self-write still works.
3. **Command `saveLearnerProfile({db, actor, payload, now})`** in `lib/server/commands/learnerProfile.js`, following the existing command pattern:
   - transaction
   - idempotency receipt
   - audit entry `learner.profileSaved` with masked values
   - rate limit 10 per uid per hour, in a Firestore `rateLimits/{sha256(key)}` fixed window; return 429 `rateLimited` with `retryAfterSeconds`
   - consent must equal `CURRENT_CONSENT_VERSION`
   - collect all field errors into one 400 `{code: 'invalidProfile', fields: {...}}`
   - **Route:** `POST /api/learner/profile`, using `identify()` and requiring a verified email. Add `GET` to read your own profile.
4. **Booking gate:** in `requestBooking`, after the email check:
   - read `learnerProfiles/{actor.uid}` inside the transaction
   - require `complete === true`, else `profileIncomplete` (409)
   - when `AUTH_REQUIRE_PHONE === 'true'`, also require `phoneVerifiedAt`, else `phoneUnverified`
   - the booking/learner record takes `fullName` and `phone` from the server profile, not from the client payload. Check the current payload fields and keep backwards compatibility for tests.
5. **UI (EN and BM)**, using the existing website components and styles:
   - a profile step shown after sign-in when there is no complete profile, and before the enrol page submits
   - field-level errors from the server
   - a consent tick linking Terms and Privacy
   - "Check your inbox" copy that is identical for known and unknown emails
   - existing link-on-another-device handling kept (asks for the email)
6. **Phone OTP behind a flag (build only if steps 1–5 are green by Sat evening; otherwise list it as next):**
   - `linkWithPhoneNumber` with an invisible `RecaptchaVerifier`, a 6-digit input and Resend after 60 s
   - `POST /api/learner/phone/confirm`: needs a fresh token (`auth_time` within 10 min); `phone_number` from the token must equal the profile's `phoneE164`
   - transaction-claim `phoneIndex/{e164}`; another uid gets `phoneInUse`
   - set `phoneVerifiedAt`
   - `AUTH_REQUIRE_PHONE` defaults to `false`. It needs Blaze, so it is off for the pilot.
7. **Docs:** write `docs/architecture/decisions/ADR-012-learner-profile-and-auth.md` (passwordless decision, server-only profile, flags, limits, the staging console checklist). Add `AUTH_REQUIRE_PHONE`, `CURRENT_CONSENT_VERSION` and `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` to `.env.example`.

## Tests (all must exist and pass)
- **Unit** `lib/app/__tests__/learnerProfile.test.js`: 50 or more table-driven cases covering names, every mobile prefix, 011 length, 015, landlines, +65 and spacing variants.
- **Emulator** `tests/portal/learner-profile.integration.test.mjs`, one test per outcome:
  - STU-01: happy path (email link via the emulator oobCodes endpoint); A2 invalid phone, including 015; A3 invalid name; A4 no consent; A7 existing email signs in without a duplicate; A8 booking refused with `profileIncomplete`; A9 rate limit returns 429; A10 Google-style token path; a tampered `users/{uid}.name` is ignored by the booking.
  - With the flag on: wrong-number token gives `phoneMismatch`, `phoneInUse`, stale token refused.
  - STU-02: unverified token refused; a learner token on a portal route gets `notSchoolStaff`.
  - Rules: no client access to `learnerProfiles` (except own read), `phoneIndex` or `rateLimits`; `users/{uid}` self-write unchanged.
- **E2E:** extend the existing local smoke (`npm run portal:local -- --smoke`) or the Playwright tooling: sign in → profile → book Metro DA → booking visible in the inbox.

## Done when
`npm test`, `npm run test:emulator`, `npm run test:prototype`, `npm run test:local` and `npm run portal:build` all pass. The report is at `docs/portal/checkpoint-learner-profile.md`.
