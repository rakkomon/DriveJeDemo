# Run the complete local pilot

From Git Bash:

```bash
cd /c/Users/harre/Projects/DriveJe-Portal
npm run portal:local
```

Stop any earlier emulator/server terminal with Ctrl+C first. The launcher checks ports and refuses to take over an existing process. Node 24+, npm, Git and Java 21+ are required. It discovers Java under your .jdks directory, or uses JAVA_HOME (including Git Bash /c/... paths). First launch installs locked dependencies into an isolated temporary runtime and may download the Firebase emulator/UI; later launches reuse those dependencies. Internet may be needed for those downloads, but no real Firebase project is used.

The launcher uses Next's webpack development mode to avoid a Turbopack font-compilation problem seen during repeat-start testing. This changes only the local runner, not feature code.

Wait for **DRIVEJE LOCAL IS READY**. Keep the terminal open.

| Screen | Address |
| --- | --- |
| Learner website | http://localhost:4180/app |
| Metro office/instructor portal | http://localhost:4181/portal |
| Firebase Emulator UI | http://localhost:4000 |
| Direct DA booking | http://localhost:4180/app/schools/metro-puchong/enrol?package=da |

This command starts both servers and Auth/Firestore emulators, seeds the accounts below, a published DA package, registration fields, KPP01 weekend intakes with three seats each, and one pending request. Intakes are generated ahead of today's date. Each run starts with fresh ephemeral emulator data. Ctrl+C stops the session; restarting resets changes. Temporary source/dependency/build caches are retained, not emulator records.

## Sign in

The terminal prints a fresh **Sign-in link** for each account. Open that link in the browser profile you want to use for that person. Follow the local Firebase action page if shown. If the app asks for an email, enter the exact address below. Do not use a real Google account or wait for a real inbox message.

Alternatively open the appropriate website/portal sign-in page, enter the address and request an email link. The terminal prints **[LOCAL AUTH EMAIL]** with the local action link. Request another link if one has expired or was already used.

| Person | Email | Use |
| --- | --- | --- |
| Aina Rahman | learner@example.invalid | Fresh learner, ready to book |
| Amir Hakim | pending@example.invalid | Learner whose request is already pending |
| Sofia Noor | metro.admin@example.invalid | Metro Puchong school administrator |
| Hafiz Omar | instructor@example.invalid | Metro instructor with restricted access |
| Nadia Hassan | other.admin@example.invalid | Second school's administrator |

Use separate Chrome/Edge profiles for different people. Multiple tabs in one browser profile share authentication on the same origin. A normal window plus an incognito window is enough to compare learner and office; use another profile for the second-school check. Local sign-in links grant access to this disposable session, so do not post them publicly.

## 1. Inspect the request already waiting

1. Sign in as **metro.admin@example.invalid** at the portal.
2. Open **Inbox**, or http://localhost:4181/portal/requests.
3. Amir Hakim's pending request is already there. This lets you inspect the inbox without creating a booking first.
4. Leave it pending for now if you want to compare pending and accepted states.

## 2. Book as the fresh learner

1. In a separate profile, sign in as **learner@example.invalid** on the website.
2. Open the direct DA booking link above, or choose Metro Driving Academy (Puchong) from the school list and its DA Automatic package.
3. Enter Aina Rahman and a synthetic contact number such as 0100000000, review the package and tick the terms box.
4. Submit **Request a place**. The result should be waiting for the school, not paid or scheduled.
5. Press **Refresh** on the Metro Inbox page. Aina's new request appears alongside Amir's seeded request.

## 3. Accept, then see the learner result and email

1. As the Metro admin, accept Aina's request.
2. Refresh the learner's http://localhost:4180/app/enrolment page. It now requests registration before payment.
3. The terminal prints **[LOCAL EMAIL]**, the learner's address, and a **Finish registration** link. This comes from the existing outbox/fake sender, polled about every two seconds.
4. Open that link in the learner's profile, or use the unfinished-registration banner.

No real email or SMS is sent. The Emulator UI's Firestore viewer also shows the emulatorMail collection. Auth sign-in emails and application acceptance/payment emails are separate streams in the terminal.

## 4. Complete registration and office review

Use synthetic values only, for example:

- Full name: Aina Rahman
- Document type: ic
- IC number: 000101101234
- Date of birth: 2000-01-01
- Phone: +60100000000
- Address: 1 Jalan Latihan
- Postcode: 40150
- State: Selangor
- Existing licences / licence number: blank
- Language: ms or en

These values are for local validation, not a real person's identity. Follow the four form steps, tick the local notice consent and submit.

As the Metro admin, open **Learners**, then **Review registration** on that learner's row. Use **Reveal (audited)** if needed; a sign-in within the last 15 minutes is required. Choose an edit/review reason and verify registration. If fresh authentication is required, obtain a new local sign-in link and return to the record.

## 5. Record payment and inspect intake placement

1. Open **Payments** (http://localhost:4181/portal/payments).
2. Press **Record payment** on the learner's row. The drawer shows the exact stage amount, read-only (**RM1,000.00**). Choose a method, enter a local receipt reference such as LOCAL-001 and record it. **Ledger** shows every entry and lets you reverse one with a reason.
3. Open **Pipeline**, then the **KPP01 theory** stage (http://localhost:4181/portal/pipeline/kpp01_theory). A paid, verified learner occupies a seat in the next open weekly intake; the roster, seats used and limit, attendance, **Move** and **Open new weeks** are all on that page.
4. The terminal prints a fake payment receipt. Original ledger entries remain if a payment is reversed; an existing seat is held for office review, not silently released.

The synthetic DA total is RM3,780: RM3,500 before 8% SST, with test stages of RM1,000 and RM2,780. The amounts, stage triggers, three-seat capacity and notice versions are **not Metro-approved policy**. Never import them into a real project.

## 6. Prove the second school cannot see it

1. Use another browser profile and the **other.admin@example.invalid** sign-in link.
2. Open Inbox, Learners, Payments, Pipeline and Export. Aina and Amir must not appear.
3. Copy a Metro learner detail URL into this second-school profile. The protected record must refuse to load; knowing its ID grants no access.
4. As **instructor@example.invalid**, check that the portal uses instructor navigation and does not expose office payment/export actions. Instructor Today/scheduling functionality remains limited to what the current build has already shipped; this launcher adds no product features.

## 7. Revision 3 click-through (language, stages, export)

1. **Language.** Press **BM** at the top right. Every label on every page switches to Bahasa Malaysia, one language at a time; press **EN** to switch back. No page shows both.
2. **Sidebar.** Overview, Inbox, Pipeline, Learners, Payments, Export, Automations, Settings. Staff, Vehicles and Hours are pill tabs inside **Settings**; there is no separate KPP01 item (http://localhost:4181/portal/classes redirects to the KPP01 stage).
3. **Overview** shows real counts only. Website views, lessons booked and revenue trend say **Not tracked yet**.
4. **Pipeline.** Every stage card opens its stage view. Try **KPP01 computer test** (**Record result**: the result is calculated from the 42/50 or 56/70 pass mark), **LDL issued** (expiry is calculated, valid 2 years), **KPP02 / KPP03 / Pre-test** (hours logged against the JPJ minimum), and **Retake**.
5. **Settings → Vehicles → Add vehicle.** There is no ID field; the server creates `vh-0001`, `vh-0002`, ….
6. **Export.** Choose **DriveJe Standard (XLSX)**, press **Use this profile**, select a ready learner, **Approve selected batch**, **Download file**, then **Mark imported OK** with a note. Identity number, date of birth and address are off; **Include identity and personal details…** needs a reason and a sign-in within 15 minutes. **New profile from sample file** lets you paste a fake template header row and review suggested mappings.
7. Screenshots of all of this are in `docs/portal/screenshots/revision-3/`; `node scripts/portal-screenshots.mjs <local-log> <out-dir>` retakes them while `npm run portal:local` is running.

## Stopping, restarting and troubleshooting

- **Ctrl+C** in the launcher terminal stops its own process tree. It does not kill unrelated servers.
- Port already in use: stop your older emulator/server terminal, then rerun. Ports used: 4000, 4400, 4500, 8080, 9099, 9150, 4180, 4181.
- Java missing: install Java 21+ or set JAVA_HOME. For this machine in Git Bash: export JAVA_HOME=/c/Users/harre/.jdks/corretto-21.0.12.1.
- First install/download is slow: keep the terminal open and inspect its npm/Firebase progress.
- Login opens the wrong account: sign out or use a separate browser profile; request a new email link.
- Code changed while running: stop and rerun. The launcher snapshots source at startup; edits in the original repo are not live-synced into the isolated copy.
- Existing real .env files are not read, printed or copied. No credentials/service-account files are copied. Inherited cloud configuration is removed from child environments. Fixture seeding refuses any target other than demo-driveje with the exact loopback emulator hosts. An ephemeral in-memory key satisfies the Admin SDK locally; no key file is created.
- No Firebase login, deploy or Git push is performed. The runtime path is printed at startup. There is no production-auth bypass in feature code.

If the Firebase Emulator UI cannot be downloaded (restricted network), start with `PORTAL_LOCAL_NO_UI=1 npm run portal:local`; everything except the UI on port 4000 works.

## Verification commands

```bash
npm run test:local
npm run portal:local -- --smoke
```

The first tests source exclusions, environment isolation, fixture target guards and occupied-port safety. The smoke run starts everything, validates fixture sign-ins, booking/acceptance/learner visibility, second-school denial and fake mail, then shuts everything down. Use normal portal:local for an interactive session; smoke mode intentionally exits and consumes its disposable sign-in links.

Verified 13 November 2026: all three launcher safety tests passed; two consecutive webpack smoke runs passed all five email-link sign-ins, Emulator UI, learner booking page, new booking, seeded-request acceptance, learner status, second-school denial and fake acceptance mail. All launcher ports were free after shutdown. Feature code was not changed.
