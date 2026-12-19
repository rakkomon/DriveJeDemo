# Login and collaborator handover

Status: Step 1 staff-access foundation, not a complete school portal. Automated emulator checks and builds are not a penetration test. Booking, payment, scheduling and teaching functionality remain later steps. Real staging login must be verified before describing it as working.

## Fix the owner's staging login locally

1. In the separate staging Firebase project, open Project settings > General > Your apps and select the web app. Use the Firebase web configuration, not Google provider Web client ID/secret.
2. In your private .env.local, set FIREBASE_TARGET=staging. Set FIREBASE_PROJECT_ID and NEXT_PUBLIC_FIREBASE_PROJECT_ID to the same staging project ID.
3. Fill all NEXT_PUBLIC_FIREBASE_* fields from that web app. The API key and app ID must not retain emulator placeholders. Copy values only; no JavaScript object or commas. Never put real environment values into either checked-in example file.
4. Keep FIREBASE_SERVICE_ACCOUNT_PATH pointing to your authorized staging JSON outside this repo. Keep the inline credential fields blank when using the file path. Remove FIREBASE_AUTH_EMULATOR_HOST and FIRESTORE_EMULATOR_HOST.
5. Keep PORTAL_ORIGIN consistent with the URL you use, e.g. http://127.0.0.1:4181, and PORT=4181. Authorize that hostname in staging Firebase Authentication settings. Keep ALLOW_PORTAL_ON_PRODUCTION=false.
6. Enable Email/Password + email-link and Google in staging Authentication. Stop the running portal, run npm run portal:build, then npm run portal:start. Confirm the console target is staging. Rebuild after public env changes.
7. Request one email sign-in link. Read any displayed error; do not claim delivery succeeded just because the form is visible. Check spam. If Firebase reports an email quota issue, use the enabled Google provider for verification or address the documented quota; do not repeatedly resend.
8. Create the first school invitation through create-school.mjs only if the staging school has no administrator yet. Use your exact intended admin email. Existing admins use the portal's staff invitation screen. A valid login alone does not grant school membership.
9. Open the invitation, authenticate with the matching verified email, accept, reload and confirm the server grants the expected school/role. Test a separate instructor session and deactivation. Report failures before committing runtime fixes.

The operator command (replace YOUR_EMAIL before running):

```powershell
node --env-file=.env.local scripts/create-school.mjs --school demo-school --name "DriveJe Demo School" --email YOUR_EMAIL --operator driveje-operator
```

Check the displayed target/project before typing confirmation. If this school already has administrators, do not create a duplicate to bypass access; request a staff invite from its admin.

## How Geraldo runs it from GitHub

Use the single school-portal branch. Follow local-review.md. For an independent emulator review he needs Git, Node and Java, copies .env.local.example to his private .env.local, starts the emulators and portal, then creates a local admin invitation. No cloud credentials or real email delivery are needed. His emulator accounts/data are separate from yours.

For the SAME cloud staging records, Geraldo needs two distinct kinds of access:

- Developer access to the staging Firebase project, approved by its owner, with his own authorized backend credential. Never send or commit the owner's service-account JSON. Each developer keeps their own .env.local and credential outside Git. The sanitized .env.staging.example documents required variables.
- A portal school invitation addressed to Geraldo's verified sign-in email. This grants a school role only; it does not grant developer access to Firebase or GitHub.

After his own server is configured, he builds/starts the app and opens his own localhost URL. No public hosting is required for this local workflow. Google/email-link sign-in and invitation acceptance must use the same intended email. GitHub access alone does not configure credentials or grant a school membership.

## Git and review boundaries

.gitignore excludes private env files, service accounts, private keys, generated output and logs. Only sanitized examples belong in Git. Before the next requested commit, review the staged file list and scan for secrets. Files already tracked are not protected merely by adding an ignore rule; check that private files are untracked.

The branch organization is separate from the login-fix commit. Do not merge/deploy as a production-ready portal. Review the existing dependency audit, authorization/security rules, abuse controls and key permissions; arrange security testing before a real release. Do not claim the portal was penetration tested.
