# Fix real sign-in on staging (do this first)

The first account into the portal is the DriveJe team email, **contact.driveje@gmail.com**. DriveJe signs in, checks Metro's setup, and then invites Metro's staff from inside the portal. Nobody at Metro needs access until we've checked everything.

## Why it wasn't working

All of these were found by reading the code; none needed your secrets.

1. **`npm run portal:dev` always forced the emulator.** The emulator says "link sent" but never emails anyone. Fixed: `dev` now uses `FIREBASE_TARGET` from `.env.local`.
2. **The portal ran on `http://127.0.0.1:4181`.** Firebase only trusts listed domains; `localhost` is listed by default, `127.0.0.1` is not. Google sign-in and email links are refused there. Fixed: it now serves on `http://localhost:4181`.
3. **The create-school script didn't load `.env.local`,** so the first school and admin invite were never created on staging. Without them, sign-in shows "This portal is for driving-school staff" even when Firebase sign-in works. Fixed.
4. **Browser settings are baked in at build time.** Rebuild after any `.env.local` change. `portal:doctor` warns you when you forget.
5. **Email limits.** On the free plan, sign-in emails are limited per day and often land in spam. Use **Google sign-in** for contact.driveje@gmail.com; it's a Gmail account, so it works straight away.

## Step 1: put the update in your checkout

```powershell
cd <your DriveJe-Portal folder, on the school-portal branch>
git status        # if your earlier auth patch is uncommitted, commit it now
git checkout -b portal-pilot
git am <path>\0001-*.patch
git am <path>\0002-*.patch
npm ci
npm test
```

If `git am` refuses, run `git am --abort` and unzip `DriveJe-Portal-pilot.zip` over a copy of your folder instead. Keep your own `.env.local` and `.secrets` folder.

## Step 2: Firebase console (your staging project, never `driveje-9fb19`)

1. **Authentication > Sign-in method:**
   - Turn on **Google** and set the support email to contact.driveje@gmail.com.
   - Turn on **Email/Password**, with **Email link (passwordless sign-in)** also on.
2. **Authentication > Settings > Authorized domains:** check that `localhost` is listed.
3. **Firestore Database:** create it if it doesn't exist. Use **asia-southeast1** (Singapore); the region can't be changed later.
4. **Project settings > General > Your apps:** a Web app exists. Its `firebaseConfig` values go into `.env.local`:
   - `NEXT_PUBLIC_FIREBASE_API_KEY`
   - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
   - `NEXT_PUBLIC_FIREBASE_APP_ID`
5. **Project settings > Service accounts > Generate new private key.** Save the file as `.secrets/staging-admin.json` inside the repo folder; it's git-ignored. In `.env.local`, set:
   - `FIREBASE_TARGET=staging`
   - `FIREBASE_PROJECT_ID=<staging project id>`
   - `FIREBASE_SERVICE_ACCOUNT_PATH=.secrets/staging-admin.json`
   - `PORTAL_ORIGIN=http://localhost:4181`

## Step 3: check, deploy rules, build, run

```powershell
npm run portal:doctor
npm run portal:doctor -- --online
npx --yes node@22 node_modules/firebase-tools/lib/bin/firebase.js deploy --only firestore:rules,firestore:indexes --project <staging project id>
npm run portal:build
npm run portal:start
```

- `portal:doctor`: fix every FAIL line it prints.
- `portal:doctor -- --online`: reads your Auth settings, schools and invites. It changes nothing.
- The deploy line puts this repo's rules on staging only. The Firebase CLI crashes on Node 24, which is why it runs with `node@22`.
- `portal:start`: leave it running.

## Step 4: create Metro's school, with DriveJe as the first admin

In a second terminal, run the command below. It asks you to type the project ID to confirm.

```powershell
npm run portal:create-school -- --school metro --name "Metro Driving Academy" --email contact.driveje@gmail.com
```

1. Open the `http://localhost:4181/portal/invite/...` link it prints, in Chrome or Edge.
2. Choose **Continue with Google** and pick contact.driveje@gmail.com.
3. Accept the invite. You land on the Overview with Metro Driving Academy in the sidebar.
4. Test an instructor: from **Instructors**, invite a second email you own as an instructor. Accept it in a private window.

If anything fails, run `npm run portal:doctor -- --online` again; its FAIL lines say what to change. If the portal says your access is still updating, run `npm run portal:sync-auth`.

## Never

- Commit `.env.local`, `.secrets/` or a service-account file. Run `git status` before every commit.
- Paste keys or invite links into chats or docs.
- Run any of this against `driveje-9fb19` until the go-live step in the plan.
