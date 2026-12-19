# Local review for Geraldo

This is the Step 1 school-portal foundation: staff sign-in, invitations, role navigation, access removal, transaction/audit infrastructure and Firebase rules. Booking, payments, scheduling and teaching logbooks remain later steps. Future navigation entries are disabled. See step-1-checkpoint.md for evidence and release blockers.

## Get the code

Requirements: Git, Node.js 24+, npm, and Java 21+ for the Firestore emulator. Install Java or set JAVA_HOME to your own installation; do not copy someone else's machine-specific path.

```powershell
git clone --branch school-portal --single-branch https://github.com/geraldorafaeleffendie/DriveJeWebsite.git DriveJe-Portal
Set-Location DriveJe-Portal
npm ci
Copy-Item .env.local.example .env.local
```

Copy the env example only for a fresh setup. Do not overwrite an existing configured .env.local.

## Run without cloud credentials (recommended first review)

Terminal 1, in the project folder:

```powershell
npm run emulators
```

Terminal 2, in the same project folder:

```powershell
npm run portal:dev
```

Open http://127.0.0.1:4181/portal and http://127.0.0.1:4000 for Emulator UI. Do not run another server on those ports at the same time. On first startup the Firebase CLI downloads emulator runtimes. No Firebase login, service-account JSON or cloud project access is needed.

## Create your own administrator access

In terminal 3, replace the example email with the address you want to use for this local review:

```powershell
node --env-file=.env.local scripts/create-school.mjs --school local-review --name "DriveJe Local Review" --email geraldo@example.invalid --operator local-operator
```

Confirm the printed emulator project ID by typing it. Open the invitation printed by the script. Enter the same email and request a sign-in link. The emulator does NOT send email: open the action link printed in terminal 1, complete sign-in and accept the school invitation. Emulator Google sign-in is a simulated provider dialog, not real Google authentication.

The admin can invite an instructor, set licence classes, revoke a pending invite, and deactivate staff with a reason. To review both roles, use another browser profile for the instructor. Refreshing retains sign-in; deactivating an online instructor removes access. Each computer's emulator data is independent and ephemeral unless import/export is explicitly configured.

## Optional: connect to the same CLOUD STAGING data

Only use a separate non-production project. Ask the staging owner for project membership with appropriate permissions and use your own authorized server credentials. A school invitation grants portal access; it does not grant permission to operate the server or administer the Firebase project. GitHub repository access grants neither of those.

Start from .env.staging.example and fill every REPLACE_ value with the SAME staging project's Firebase web config. Set FIREBASE_SERVICE_ACCOUNT_PATH to your own staging service-account JSON outside this repo, or configure the private server fields. Never send credentials in Git commits, pull requests, issue comments or chat. Local service-account file paths are specific to each machine.

In staging Authentication settings, enable Google and email-link sign-in, and authorize the local hostname you actually use. Remove all emulator host overrides from .env.local. The two project ID fields must match. Do not leave local-emulator-key or local-emulator-app in a staging configuration. Follow running-the-portal.md for explicit staging rules deployment and IAM/key setup.

For cloud staging use:

```powershell
npm run portal:build
npm run portal:start
```

portal:dev deliberately forces emulator mode. Rebuild whenever the public env configuration changes. An existing staging school admin must invite Geraldo's exact verified email; a Google login alone does not grant membership. Each developer can run their local server against the same staging database after server credentials are configured.

## Windows Firebase CLI shutdown error

If Node 24 prints UV_HANDLE_CLOSING after a Firebase CLI command, use Node 22 for the CLI command only:

```powershell
npx --yes node@22 .\node_modules\firebase-tools\lib\bin\firebase.js projects:list
```

This avoids replacing the system Node installation. Inspect actual command results; never blindly retry a deployment or write just because a process crashes on exit. The local emulator flow above does not require cloud login.

## Before committing

.env.local, plain .env, service-account files, private keys, build output and logs are ignored. Only sanitized example env files belong in Git. Keep secrets outside the repository even when ignore rules exist. Verify git status and the staged file list before pushing.

## Verification

```powershell
npm test -- --runInBand
npm run test:emulator
npm run portal:build
```

Stop an already running emulator suite before test:emulator. It resets its synthetic test fixtures. Reference prototype model tests do not mean the later teaching workflows are implemented.
