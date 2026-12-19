# ADR-012 Learner profile and authentication

Email sign-in links and Google remain the learner sign-in methods. A link opened on a different device asks for the original email address. The learner profile API checks a verified Firebase ID token and derives the profile owner from the token UID.

Profile completion is required only before booking, through PilotEnrolFlow and the server booking check. Ordinary sign-in and Learning Hub use do not require a phone number. Email-link completion returns directly to its safe next destination, or /app/profile when absent.

Before booking, the learner completes their profile by supplying a name, a Malaysian mobile number and consent to the current learner terms and privacy notice. The same validators give immediate feedback in EN and BM and validate each save on the server. The API returns the active `CURRENT_CONSENT_VERSION`, which defaults to `learner-terms-v1`.

The validated record lives at `learnerProfiles/{uid}`. Its read rule allows only the owner. The booking transaction reads it directly and copies the name and E.164 phone into the school booking, enrolment and learner records. Pre-booking records have `schoolId: null` because the learner has yet to choose a school. The existing self-owned `users/{uid}` record continues to hold learner preferences and other legacy app details.

Saves use an idempotency receipt and create a masked audit entry. The Firestore rate limit allows twenty attempts per learner per UTC-aligned hour, including field validation failures. Successful idempotent retries replay the receipt without consuming quota. The API returns HTTP 429 with `Retry-After` when the quota is exhausted.

Keep `AUTH_REQUIRE_PHONE=false` for the pilot. Setting it to `true` closes booking for learners without `phoneVerifiedAt`. Phone linking, the confirmation endpoint and the phone ownership index writes are deferred. `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` is reserved for the phone verification rollout.

## Staging console checklist

- Use the staging project. Confirm the email-link and Google providers, authorized domains and email action link configuration for the staging learner site.
- Confirm the EN and BM notices and the corresponding consent version with the owner.
- Verify the 015 distinction and mobile prefix lengths against the MCMC numbering plan.
- Review the Firestore rules diff with the owner before any staging deployment.
- Keep App Check in monitor-only mode.
- Verify email-link sign-in on the original and a second device, Google sign-in, profile completion and booking visibility in the school inbox.
- Before any future phone rollout, confirm Blaze billing, SMS regions, authorized domains, reCAPTCHA and the separate verification and recovery flow.
