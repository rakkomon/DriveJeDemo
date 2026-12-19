# Step 1 implementation scope

Base: fetched `origin/school-portal` at `d6c0e331f41b6c6910797684bdcf283dc2805b2e`.
Working branch: `school-portal`.

The user approved the existing portal branch, `/portal`, email-link/Google staff login, invitation membership and emulator-only verification. Steps 2-5 require a new go-ahead after this checkpoint.

## Reused

- Existing Next.js 16.3 app, beta brand tokens/fonts and site-wide BM/EN language preference.
- Firebase web/Admin libraries, ID-token API pattern, Firestore configuration and public/learner read foundations.
- Existing school-scoped pricing/milestone modules and tests retained for deliberate adaptation in Steps 3-4.
- Prototype copied under `reference/instructor-prototype`; never imported by application runtime.

## Replaced or fenced

- Portal password provider and top navigation replaced by separate staff auth, one-time invites and a role-specific sidebar. The learner AuthContext remains independent; copying its provider would write learner profiles for staff and redirect email links to the wrong application.
- Prior APIs authenticate only a schoolId claim and write through batches. Their routes are blocked until replaced with transaction-backed commands in the relevant later step. Prior components/modules remain as reference, not reachable functionality.
- `.firebaserc` no longer chooses a real project. Firebase target and SDK configuration are environment-owned; the emulator target is the default.
- Instructor reads of rich enrolment documents are denied. Existing documents contain financial amounts, and Firestore cannot redact fields. Step 3 must create the price-free `instructorLearners` projection or first migrate prices to a separate finance document.

## Technical clarifications

- Firestore writes, audit and notifications commit through `transition()` in one transaction. Firebase Auth claims cannot participate in that transaction. `authOperations` durably records the required change; `syncMembershipClaims()` reconciles it and acknowledges completion through the same transition function.
- `portalMemberships/{uid}` prevents simultaneous invitations at different schools from creating two memberships. The canonical staff/membership generation is checked by APIs and security rules; stale or deactivated claims do not grant access.
- A staff account's realtime membership subscription signs out when access is removed. Server token verification also checks revocation. Removing a school membership does not remove an unrelated DriveJe `admin` claim.
- There is no mail provider integration in Step 1. The one-time invite link is returned once for copying. The recipient signs in using Firebase email link or Google with the invited email. A hashed invite cannot be reconstructed later; revoke and replace if the link is lost.
- The PDF describes working-hour escalation and cover-instructor permissions beyond the narrower Step 1 prompt. Those remain tracked for later steps. No request expiration or teaching-policy transition is implemented here.

## Acceptance list

Use the supplied `DriveJe-Portal-User-Stories.md`: A01, A02, A03 and I01 for this step. The other stories are deferred, not silently treated as passing. Google in the Auth emulator is a local provider simulation, not verification of a real Google OAuth deployment.
