# Revision 3 checkpoint

Written 14 Nov 2026, from the uploaded `DriveJe-pilot-lite.zip` (branch `pilot`, a baseline commit was made from the zip as `3442e72`). Everything ran on the emulators only. No deploy, no Firebase project connection, `driveje-9fb19` never touched, `.env*` and `.secrets` never read, nothing pushed.

## Commits (each is a local commit; tests were green after each, see "Test results")

| # | Commit | What changed |
| --- | --- | --- |
| 0 | `a4e6064` design: revision-3 mockups | Seven new mockups (KPP01 stage, computer-test stage, payments, export redo, settings staff, settings vehicles, component sheet) built from the existing `styles.css` tokens, plus `mock-r3.js`, a generator, Chromium screenshots, index and notes. Old mockups now link Payments to its page. |
| 1 | `a681210` ui: shared portal component set | `components/portal/ui.js`: Button (primary, secondary, danger, icon), LinkButton, BackButton, PageHeader, Card, StatCard, StatusChip, PillTabs, DataTable, Field, TextInput, Select, Textarea, ReadOnlyField, Checkbox, Notice, EmptyState, ErrorState, Drawer (dialog, Escape, focus trap and return), ConfirmDialog. 10 tests. |
| 2 | `552fe44` i18n: single-language rendering | The EN/BM toggle is a two-button group that switches the whole UI (`setLanguage`). About 160 new keys in both languages in `staffCopy.js`. Inline "English / Bahasa" strings removed from the shell, inbox, registration and checklist. `portalRules.test.js` fails the build if a portal component holds a bilingual string, if copy keys differ between languages, or if an underline appears. |
| 3 | `f5a428c` ui: buttons not links; hide IDs | Inbox, staff, sign-in, invite, registration and the setup screens rebuilt on the shared set. Underlined links gone; back buttons instead of breadcrumbs. **Server-generated IDs** for vehicles, packages and availability (`vh-0001`, `da-v1`, `av-0001`, per school, allocated in the write transaction; stage IDs and package ID derived). Money typed in ringgit, stored as integer sen. Availability picks an instructor by name, not UID. Learners are edit-only with a link to their registration. |
| 4 | `6e9f8cb` nav | Sidebar: Overview, Inbox, Pipeline, Learners, Payments, Export, Automations, Settings. School switcher, date and EN/BM in the header. Settings gets pill tabs: Setup progress, School profile, Packages, Staff, Vehicles, Hours, Registration form, Availability. Old `/portal/staff`, `/vehicles`, `/classes` redirect. New honest Automations page (no switches). |
| 5 | `e471a3c` fix: the four local-run bugs | See "The section 3.5 bugs" below. |
| 6 | `3fccc26` overview | `GET /api/portal/overview` and the analytics page: request counts, acceptance rate, funnel, learners by stage and class, upcoming KPP01 weeks, collected and balance, recent requests. Listing views, bookings started, lessons booked and revenue trend say **Not tracked yet**. Instructors get no figures and make no request. |
| 7 | `e281c2f` pipeline | Every stage card opens `/portal/pipeline/<stage>`. Stage views per the 3.4 table: Registered (ready / waiting), **KPP01 theory (weekly intakes, seats used and limit, roster, attendance, assign or move with reason and evidence, open new weeks, edit seats)**, computer test (42/50 and 56/70, result calculated), LDL (number, issue date, calculated 2-year expiry, expiry warning), KPP02/KPP03/pre-test (hours against the JPJ minimum), JPJ test, PDL, Retake (reason, next attempt). New audited server commands: record LDL, log hours, mark attendance; milestone and intake move now need evidence. KPP01 nav item removed. |
| 8 | `3624f16` payments | KPI cards, learner table with stage chips and filters, record-payment drawer (exact amount read-only), ledger drawer with clear reversals. |
| 9 | `9b55287` export | DriveJe Standard Learner Record v1 (spec, JSON Schema, code), built-in profiles, every 4.2 guard that can be enforced in code. See `docs/architecture/export-standard-v1.md`. |
| 10 | `816fc96` export | Profile from a sample file: provider adapter, fake provider on the emulator, real-looking data refused, human approval required. |
| 11 | this commit | This checkpoint, the walkthrough update, 27 screenshots, font fallbacks, the registration form on the shared components, and `scripts/portal-screenshots.mjs`. |

## Test results

| Suite | Result |
| --- | --- |
| `npm test` (Jest) | **484 passed, 2 failed** of 486. Baseline before my changes was 386 passed, 2 failed of 388. |
| `npm run test:emulator` | **78 passed, 0 failed** (baseline 53). |
| `npm run portal:build` | Compiles; all new routes listed. |
| `npm run test:local` (launcher) | 3 passed. |
| `npm run test:prototype` | **Not run.** `reference/portal-prototype/` was not in the zip, so the 43 prototype tests could not run. |

The 2 Jest failures are the same two as in the untouched zip and are **not caused by this work**: `practiceBank.test.js` and `Demo.test.js` look for image files under `public/`, which the zip leaves out on purpose. They will pass in your full repo. I did not edit them.

New tests worth knowing: shared components (11), `portalRules` (language, parity, underline, one shell), stage views (15), payments (8), export (13), settings, overview, apiClient, JPJ requirements, export engine (11), mapping suggester (5), and emulator suites `resilience`, `overview`, `pipeline-stages`, `export-profiles` plus extra cases in `setup`. The data screens (overview, pipeline, payments, export, settings, setup) each have a "staff of another school see none of it / are refused" test at the command level (emulator) and a "non-admin is refused and makes no request" test at the screen level.

## The section 3.5 bugs

I could reproduce none of these on a fresh `portal:local` (Linux, fast), so I fixed the causes I could find in the code and added tests. Please confirm on your machine.

- **Pipeline learner dropdown empty.** Found a real defect: the page ran "reconcile placements" and the list fetch in one `try`, so if reconcile failed or was slow, the list was never loaded. The list now loads first and reconcile is best effort. The 15-second request timeout was also far too short for a cold Next dev server that compiles each API route on first use (likely on Windows with webpack); it is now 45 seconds with one retry for reads (`lib/portal/apiClient.js`).
- **Settings "unavailable".** `setupReadiness` threw on oddly shaped imported records (for example a text `stages`). Each check is now guarded; a bad record counts as incomplete instead of failing the screen. The screen shows an error with a **Try again** button.
- **Exports "Unable to load".** `exportOverview` threw when a receipt existed without a mapping, and one unreadable record failed the whole list. Both fixed; a bad row now shows as "Needs fixing".
- **Two Overview pages.** **Not reproduced.** There is one overview route (`/portal`) and the layout wraps every portal page in the shell. A test now enforces that, so a second overview or a shell-less page cannot appear unnoticed. If you still see it, tell me the URL of the page without the sidebar.
- The round "N" at bottom left is the Next.js dev indicator.

## Status

**Done**

- Mockups (all of Phase 1) and screenshots.
- Shared components used on every portal page; one language at a time; no underlined links; back buttons; no raw ID inputs.
- New sidebar; Staff, Vehicles, Hours inside Settings.
- Overview on real data. Pipeline stage views with KPP01 inside. Payments. Export with DriveJe Standard v1, built-in profiles and guards. Profile-from-sample with a fake provider.

**Partly done**

- **Mockups:** only two of the ten stage views are mocked (KPP01 and computer test); the other eight reuse the same layout and their pills link back to the board. The old `pipeline.html` board mockup was not changed to show clickable stages.
- **Payments:** the mockup's "due this week" is **not built**, because Metro has not confirmed due dates; the card is "Payable now" and a note says due dates are not tracked. KPIs are computed from the learners loaded on the page, and the page says so.
- **Export:** a header check exists but works by pasting the template's first row (not file upload). "Imported OK" is per row with a reference; uploading the vendor's import-result file is not built. Password protection is not available (the XLSX library offers sheet protection only, not file encryption). PDF is a plain one-page-per-learner sheet in Helvetica; characters outside Latin-1 print as "?".
- **Staff list:** no staff ID column (staff have no generated ID; Firebase UIDs are never shown). Learners page has no mockup; it is a list with Edit and a link to registration.
- **Hours / Availability / Registration form** keep the generic form layout inside the new shell.

**Not started or deliberately not done**

- A real AI provider. The adapter returns "unavailable" for anything but the fake provider on the emulator.
- MyDiims profile (needs Metro's sample file).
- Automatic import into MyDiims (never: no bots or scraping).
- Instructor scheduling and lessons.

## TO_CONFIRM

Nothing below is policy; each is flagged where it appears.

- **Metro:** payment stages, amounts and due dates (mockups and tests use equal thirds or the seeded RM1,000 + RM2,780); **KPP01 seat limit** (the new-weeks drawer has no default and says TO_CONFIRM; the local seed uses 3); which staff belong to which school; MyDiims sample file and code lists; photo permission.
- **How Metro applies the JPJ figures:** pass marks 42/50 and 56/70 and minimum hours (car 5.5 h circuit and 10 h road, motorcycle 9.5 h circuit and 6 h road, 0.5 h pre-test) are taken from your handoff. Passing below the minimum is allowed only with an explicit confirmation, which is recorded. LDL validity is coded as 2 years. Confirm both against the handbook.
- **Standard fields not collected yet** (export empty, listed on the Export screen): gender, nationality, email, address line 2, city, QTI date, PDL date, assigned instructor, office notes. Gender is not derived from the IC.
- **Lawyer (Hussain):** PDPA for any real AI provider (cross-border processing, processor terms) before one is wired; retention; whether the reasons list for including identity fields is right.
- **Aldo:** unchanged from section 7 of the handoff. Nothing here needed Vercel or production.
- The emulator UI could not be downloaded in my sandbox; I added `PORTAL_LOCAL_NO_UI=1` to `scripts/portal-local.mjs` to skip it. Default behaviour is unchanged.
- Google Fonts and `public/` images were unavailable in my sandbox: screenshots show a broken logo and system-font fallbacks (I added fallbacks to `globals.css`, which also helps offline use).

## Click-through steps

Start: `npm run portal:local`, sign in as `metro.admin@example.invalid` (links print in the terminal). See `docs/portal/local-walkthrough.md`, now updated; section 7 is the revision-3 tour.

1. Press **BM** top right: every page switches to Bahasa Malaysia only; **EN** switches back.
2. **Overview**: real counts; "Not tracked yet" where nothing is recorded.
3. **Inbox** → **Accept booking** → confirm in the dialog. The learner finishes registration on the website (link in the terminal); then **Learners → Review registration → Verify registration**.
4. **Payments** → **Record payment** (amount is read-only) → **Ledger** → **Reverse** with a reason.
5. **Pipeline** → click the **KPP01 theory** card: weekly intakes, seats, roster, **Move** (reason and evidence), **Open new weeks**, attendance once a class has started. Then **KPP01 computer test** → **Record result** (type a score; the result is calculated), **LDL issued**, **KPP02 circuit** (log hours, mark passed), **Retake**.
6. **Settings** → **Vehicles** → **Add vehicle** (no ID field) → **Staff** → **Packages**.
7. **Export** → **DriveJe Standard (XLSX)** → **Use this profile** → select a learner → **Approve selected batch** → **Download file** → **Mark imported OK**. Try **Include identity and personal details…** (needs a reason and a sign-in within 15 minutes) and **New profile from sample file**.
8. Sign in as `instructor@example.invalid` (no money, no IC) and as `other.admin@example.invalid` (sees none of Metro's learners, payments or batches).

## Screenshots (taken with `portal:local`, fictional data)

`docs/portal/screenshots/revision-3/`: 01 overview empty, 02 inbox, 03 and 03b registration, 04 payments, 05 record-payment drawer, 06 ledger drawer, 07 pipeline board, 08 KPP01 stage, 09 computer-test stage, 10 registered stage, 11 overview with data, 12 and 13 export, 14 new profile from sample, 15 learners, 16 settings progress, 17 staff, 18 add-vehicle drawer, 19 packages, 20 automations, 21 to 23 Bahasa Malaysia, 24 instructor, 25 and 26 second school (empty). Mockup screenshots are in `design/mockups/screenshots/`.

## Applying the patches to your repo

The patches are numbered `0001` to `0012` and sit on top of branch `pilot` as it was in the zip (patch 0 of the series is `a4e6064`; the baseline commit `3442e72` is only my import of the zip and is not in the series). Your files use Windows line endings in places, so apply with the keep-CR flag, from your repo on branch `pilot`:

```bash
git am --keep-cr patches/*.patch
```

I checked that applying them to a clean checkout of the zip gives exactly the tree I tested. Then run `npm install`, `npm test`, `npm run test:emulator`.
