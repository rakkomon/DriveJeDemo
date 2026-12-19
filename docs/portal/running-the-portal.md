# Running the portal

Step 1 uses the Firebase Emulator Suite exclusively. Do not use a real Firebase project for this checkpoint.

## Local setup

Requirements: Node.js 24+, npm, and Java 21+ available through `PATH` or `JAVA_HOME`. Firebase CLI and rules-testing packages are pinned through the lockfile. The CLI downloads official emulator runtimes on first use.

1. Run `npm ci`.
2. Copy `.env.local.example` to `.env.local`. The example contains a synthetic `demo-` project name and non-secret emulator web values, never real credentials. Leave `FIREBASE_TARGET=emulator`.
3. If Java is not on PATH, set `JAVA_HOME` in the ignored local env file to your installed Java folder.
4. Run `npm run emulators` in one terminal. Auth listens on `127.0.0.1:9099`, Firestore on `127.0.0.1:8080`, and Emulator UI on `http://127.0.0.1:4000`.
5. Run `npm run portal:dev` in a second terminal. Open `http://127.0.0.1:4181/portal/sign-in`.

The development and emulator commands explicitly select the emulator target. `FIREBASE_TARGET` also defaults to `emulator` when unset. A real project name is rejected in emulator mode. Client and Admin SDK automatically use the same local emulator addresses; no service-account key or cloud login is needed.

The emulator processes have no persistent data unless an operator explicitly configures import/export. School records created in the emulator are real saved emulator documents, shared by browser sessions, and disappear when that emulator's data is reset. They are never presentation data in production.

## Create the first school and invite

With the emulators running:

```powershell
node --env-file=.env.local scripts/create-school.mjs --school my-school --name "School name" --email admin@example.invalid --operator driveje-operator
```

The script prints its target and project and asks you to type the project ID before any write. Cancellation changes nothing. It refuses a production target. Existing directory schools can be linked without replacing their profile; a new school is unlisted by default. A portal with no active administrators can receive a fresh bootstrap invitation when the prior one expires. A portal that already has administrators cannot be bootstrapped again.

The printed invitation is a one-time secret; deliver it only to its intended recipient. Only a SHA-256 hash is stored. The recipient must use that exact verified email and either email-link sign-in or Google. Links expire according to `POLICY.inviteValidDays`.

For emulator email sign-in, Firebase displays an action link in the emulator terminal and exposes the local Auth action-code flow. It does not send email. Open that link locally, enter the same email on the finish screen, and accept the school invitation. Google sign-in in this environment opens the emulator's local provider dialog; it never proves a real Google OAuth integration.

Admins can invite additional school administrators or instructors, choose licence classes, copy a newly generated link, revoke a pending invitation and deactivate another staff member. Staff cannot deactivate themselves or remove the last active school administrator. After deactivation, the staff list shows any learners still assigned to inactive staff; actual reassignment is Step 3.

## Failure recovery

Claims and refresh-token revocation are separate Firebase Auth operations. If Auth is temporarily unavailable after the database transaction commits, access remains denied by active membership/version checks. The API reports pending synchronization. Signing in again repairs a committed active membership, or an operator can run:

```powershell
node --env-file=.env.local scripts/sync-staff-auth.mjs
```

This command also prints the target and requires typed confirmation. It retries only pending `authOperations` and never creates a school membership.

## Verification

```powershell
npm test -- --runInBand
npm run test:emulator
npm run portal:build
node --test reference/instructor-prototype/tests/model.test.cjs
```

`test:emulator` starts Auth + Firestore on the configured local ports, executes transaction and rules checks, then stops them. Stop an already running emulator suite before running it. Synthetic test fixtures are generated only by verification code and are never loaded by the portal. The prototype's 18 tests remain reference coverage until the teaching rules are ported in Step 4; they are not described as implemented production teaching functionality in Step 1.

`APP_MODE=portal` redirects `/` to `/portal` and returns 404 for the learner `/app`, `/learning`, marketing and learner APIs. `APP_MODE=site` hides portal pages and portal APIs. APIs authenticate separately; route isolation is not used as a replacement for authorization.

Production-style local rendering: `npm run portal:build`, then `npm run portal:start`, with emulator target still selected. The public directory reads are skipped during portal builds so hidden learner pages do not require a database query at build time.

# Connecting a staging project

These are future setup instructions only. No real project is created, accessed or deployed during this checkpoint.

## Firebase console

1. Create a new, separate Firebase project for staging. Do not select the production project.
2. Create a Cloud Firestore database in Native mode in **asia-southeast1**. Choose the region deliberately before creating the database.
3. Register a web application and copy its web configuration.
4. Open Authentication -> Sign-in method. Enable Email/Password and its **Email link (passwordless sign-in)** option; enable Google and choose the required support email.
5. Open Authentication -> Settings -> Authorized domains. Add the staging portal domain, its intended Vercel deployment domain and localhost only if local development needs it. A new Firebase project may not authorize localhost automatically. The `authDomain` in the web config must be the registered Firebase auth domain.
6. In Project settings -> Service accounts, generate a new Admin SDK private key for staging. Store it outside the repository. Configure least-privilege access and key ownership with the team; never place the JSON in `public`, commit it or send it in chat.

## Environment values

In the ignored `.env.local` and in the separate Vercel project's environment settings, fill in:

```text
APP_MODE=portal
FIREBASE_TARGET=staging
FIREBASE_PROJECT_ID=<staging-project-id>
NEXT_PUBLIC_FIREBASE_PROJECT_ID=<same-staging-project-id>
NEXT_PUBLIC_FIREBASE_API_KEY=<staging-web-api-key>
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=<staging-auth-domain>
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=<staging-storage-bucket-if-used>
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=<staging-sender-id>
NEXT_PUBLIC_FIREBASE_APP_ID=<staging-web-app-id>
PORTAL_ORIGIN=https://<staging-portal-domain>
ALLOW_PORTAL_ON_PRODUCTION=false
```

Choose one private Admin SDK credential option:

- Locally: `FIREBASE_SERVICE_ACCOUNT_PATH=<absolute path to staging service-account JSON>`.
- Vercel: `FIREBASE_CLIENT_EMAIL=<staging service-account email>` and `FIREBASE_PRIVATE_KEY=<private key; literal backslash-n sequences are supported>`, together with `FIREBASE_PROJECT_ID`.
- The existing private `FIREBASE_SERVICE_ACCOUNT` JSON environment alternative is also supported. Never prefix credentials with `NEXT_PUBLIC_`.

Remove local emulator address settings for clarity. Non-emulator Admin initialization also clears emulator address overrides; the browser selects local or cloud services from its build-time target. Rebuild after changing `NEXT_PUBLIC_*` or target values. Do not reuse an emulator-built client bundle for staging.

Deploy the same checked-in rules and indexes, explicitly naming staging:

```powershell
npx firebase deploy --only firestore --project <staging-id>
```

The repo deliberately has no Firebase default project. Operator commands print their selected target and require confirmation for staging writes, just as they do locally.

## Separate Vercel deployment

Create a second Vercel project using the same repository/branch. Set the variables above, build with `npm run portal:build`, and configure its portal domain. Use a real staging target only after this local checkpoint is approved. The site deployment uses `APP_MODE=site` and its own explicit Firebase target/configuration. Keep learner changes for the next phase.

The protected production ID is denied at boot and on API initialization unless **both** `FIREBASE_TARGET=production` and `ALLOW_PORTAL_ON_PRODUCTION=true` are deliberately set. Setting only one is insufficient. These switches are documented for the guard contract; they must not be enabled for this build.

## Later steps

No auto-confirm cron is installed in Step 1. Staff setup, packages and classes are Step 2; learners/manual payments are Step 3; teaching rules and the protected auto-confirm job are Step 4; presentation seed and full walkthrough are Step 5. Their sidebar entries are visibly unavailable until their implementation step, rather than pretending to save data.

References: [Firebase email-link authentication](https://firebase.google.com/docs/auth/web/email-link-auth), [custom claims](https://firebase.google.com/docs/auth/admin/custom-claims), [revoked token verification](https://firebase.google.com/docs/reference/admin/node/firebase-admin.auth.baseauth).
