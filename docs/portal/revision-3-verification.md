# Revision 3 verification — 16 November 2026

Repository: `C:\Users\harre\Projects\DriveJe-Portal`. Branch: `revision-3`. Starting commit: `3f10ed0`.

All 12 patches applied with the authorized tolerant command. No patch was skipped and no manual conflict resolution was needed. Local fixes are committed as `acde23c`. Nothing was merged into pilot, pushed or deployed. No real Firebase project was used; environment files, secret folders and service-account files were not read or copied.

## Patch outcomes

Applied using `git am --keep-cr --3way --ignore-whitespace --exclude="design/mockups/screenshots/*"`, in filename order.

| Patch | Content | Result / commit |
| --- | --- | --- |
| 0001 | Design mockups | Applied, `1f626cc` |
| 0002 | Shared UI components | Applied, `5c3ae68` |
| 0003 | EN/BM rendering | Applied, `1742520` |
| 0004 | Buttons, back actions, IDs | Applied, `3d10304` |
| 0005 | Navigation and Settings | Applied, `7fe932c` |
| 0006 | Four reported local bugs | Applied, `2aae5de` |
| 0007 | Overview analytics | Applied, `78104b7` |
| 0008 | Pipeline stage views | Applied, `4d317dd` |
| 0009 | Payments | Applied, `f9a08aa` |
| 0010 | Export profiles and guards | Applied, `2389562` |
| 0011 | Fake mapping provider | Applied, `f9aaf08` |
| 0012 | Checkpoint, screenshots and fonts | Applied, `a0c8a68` |

Git emitted CRLF warnings, but no conflicts. Images under design/mockups/screenshots were excluded as requested. Patch 0001's HTML applied, so the conditional manual mockup recreation was not required. The author's screenshots in docs/portal/screenshots/revision-3 are historical; use the newly captured [screenshots-rev3](screenshots-rev3/README.md).

## Tests and execution boundary

Tests/build ran in a credential-free full-source copy at `C:\Users\harre\AppData\Local\Temp\DriveJe-week1-1794276790705`, including public/, reference/ and the schema documentation. Fake configuration explicitly targeted demo-driveje with loopback Auth/Firestore emulators. The source checkout's environment files were excluded. `portal:local` separately used its own sanitized temporary runtime.

| Check | Final result |
| --- | --- |
| npm ci --ignore-scripts --no-audit --no-fund | Passed in isolated copy |
| npm test -- --runInBand | 90 suites, 490 tests passed |
| npm run test:emulator | 78 passed, none skipped |
| npm run test:prototype | 43 passed |
| npm run portal:build | Passed |
| npm run test:local | 3 passed |
| Browser walkthrough | 27 portal screenshots; no page errors or API 5xx responses |

Both practiceBank and Demo pass with the full public/ directory. The initial full suite found a different Windows path-separator assertion failure; it is fixed. Emulator permission-denied messages come from negative security-rule tests. Node module-type and metadata-lookup warnings did not fail the suite.

The final unit/build rerun includes all product code fixes. The subsequent fixture-only coordinate correction was exercised through a fresh portal:local session and successful public-school rendering; local-launcher safety tests were also rerun.

## Fixes made during verification

- Normalize paths in the source-layout test so Windows and POSIX agree.
- Escape dangerous CSV headers and cells at serialization, including leading whitespace/control characters. XLSX cells remain explicitly typed as text.
- Reject impossible calendar dates and duplicated/extra template headers.
- Recheck the vendor header check at download time: an approved batch cannot bypass a subsequently failed template check.
- Add regression tests for these export cases.
- Translate the export field-picker labels into BM; test coverage for every standard field.
- Remove the artificial minimum bar width in Overview: zero is zero and small counts remain proportional.
- Correct synthetic school coordinates to the website's [latitude, longitude] format. Extend the local smoke routine to visit the school detail page.
- Make the screenshot script usable with local Edge and the existing Playwright tooling; wait for actual fonts, check logos, sidebar count, learner visibility, cross-school visibility, errors and overflow. Output browser-checks.json alongside images.

## Checkpoint claims versus code and browser evidence

| Claim | Verdict | Evidence / qualification |
| --- | --- | --- |
| All portal pages use one shared component set | True at page-layout level | StaffShell wraps the portal; screen workspaces use components/portal/ui.js. Small helpers still contain native markup, so this does not mean every HTML element is abstracted. |
| No underlined text links | True in checked screens | Source rule passes; computed-style checks found none in all 27 captures. Not an exhaustive hover-state audit. |
| Single language from EN/BM toggle | Partly true | Main interface switches correctly; BM overview, pipeline and payments captured. Fixed English-only field-picker options. Imported setup field paths and export not-tracked field keys are still technical metadata; approved export headers and school-provided names keep their original language. Full translation coverage is not proven by matching dictionary keys. |
| No raw ID inputs | True for the converted entity selectors | Package/vehicle/availability IDs are generated; instructors selected by name. Export references can still be shown as data; operational evidence/reference fields remain intentional inputs. |
| Sidebar order; Staff/Vehicles/Hours under Settings; no KPP01 nav item | True | staffNavigation.js and browser screenshots agree. |
| Clickable pipeline stages with KPP01 intakes inside | True | Stage routes render; accepted, registered and paid learner appears in KPP01 theory and its intake roster. Backend milestone/seat tests pass. |
| Payments and Export match mockups | Partly true | Cards, tabs, tables and drawers follow the mockups. Actual bounded data and unconfirmed dates replace invented dashboard values; this is not a pixel-identical implementation. Settings still uses a native green progress bar in Edge; the long-page sidebar background ends at viewport height. |
| Export guards | True for tested cases, with format limits | XLSX text types, date formats/calendar validation, formula handling, value maps, header checks, school scope, recent-auth sensitive opt-in and audit are covered. CSV has no text-cell type: use XLSX to preserve leading zeros reliably. PDF currently has limited character support. |
| AI mapping only through fake provider on emulator | True | mappingSuggester.providerFor selects fake only for emulator; other targets return unavailable. No real AI provider is implemented. Suggestions require human approval; no learner data is fetched for suggestions. Personal-data detection is heuristic, not a guarantee. |

## Four reported bugs

| Report | Observed result in fresh emulator session |
| --- | --- |
| Settings: Setup status unavailable | Not reproduced. Setup cards and 5/9 readiness checks loaded; screenshot 16. |
| Export: Unable to load exports | Not reproduced. Queue, built-in profile selection and fake mapping suggestions loaded; screenshots 12–14. |
| Empty pipeline learner list | Not reproduced. Amir Hakim appeared after acceptance, verified registration and exact first-stage payment, then in the KPP01 intake; screenshots 07–08. |
| Overview without sidebar | Not reproduced. Exactly one sidebar in empty, populated and BM views; screenshots 01, 11 and 23. |

These results establish the supplied synthetic local flow, not every historical database state or production connectivity. Second-school payment and pipeline views showed none of Metro's learner data. Emulator integration tests separately exercise cross-school denial and revoked membership.

## Public-site font review

The globals.css patch only appends fallbacks to the sans/display variables. Inter and Plus Jakarta Sans remain first. Captures of `/`, `/app`, and `/app/schools/metro-puchong` were pixel-identical when comparing patched rules against an injected copy of the original rules in the same rebuilt site. The app and school-page element geometry also matched. Homepage geometry snapshots differed while screenshots matched, so do not treat the geometry metric alone as a full regression proof.

Real local fonts and the real DriveJe logo loaded in the portal captures. The school-page comparison initially exposed the fixture coordinate bug above; its final capture passed after correction. External requests were blocked for the public comparison. This checks the font change, not every public-site change across the patch series or an offline production build.

## Before merging / remaining limits

1. Finish presentation copy: technical not-tracked field keys, imported setup paths, TO_CONFIRM badges and the fictional-preview wording remain visible in places. Use friendly labels without hiding genuinely missing policy decisions.
2. Style the native Settings progress bar and extend the long-page sidebar background if exact brand consistency is required.
3. Confirm Metro's stage triggers, class/testing rules, opening hours, vehicle/setup data and vendor mappings before live use. Synthetic fixture amounts are not approved policy.
4. MyDiims remains a draft without a real sample and reviewed mapping. A file download is not evidence of successful vendor import; acknowledgment remains explicit.
5. PDF uses Latin-1 replacement for unsupported characters and lacks robust long-field wrapping. Prefer XLSX until PDF typography/layout is strengthened. CSV must be imported as text where leading zeros matter.
6. The fake mapping helper is not a production AI integration; real-provider privacy, access, retention and operational controls remain future work.
7. Counts are bounded to loaded records where the interface says so. Due dates, some analytics and instructor functionality remain intentionally incomplete.
8. No staging/production sign-in, deployment, external email delivery or penetration test was performed. Desktop screenshots do not replace a complete mobile/accessibility audit.

## Preview and reproduce

From Git Bash in this repository:

```bash
cd /c/Users/harre/Projects/DriveJe-Portal
npm run portal:local
```

The launcher must own free local ports; stop an earlier launcher with Ctrl+C before starting another. It prints fresh sign-in links and fake emails; do not reuse expired links.

- Website: http://localhost:4180/app
- Portal: http://localhost:4181/portal
- Emulator UI: http://localhost:4000
- Metro admin: metro.admin@example.invalid
- Existing pending learner: pending@example.invalid
- New learner: learner@example.invalid
- Instructor: instructor@example.invalid
- Second school admin: other.admin@example.invalid

Use separate browser profiles for separate people. In Metro's Inbox accept Amir, follow the fake registration email as the learner, complete the four steps, verify registration as admin, then record the exact first-stage payment. Open Pipeline → KPP01 theory and Export. Sign in as the second school's admin and confirm its lists remain empty.

To reproduce screenshots against a fresh running launcher, capture its terminal output to a local log and run:

```bash
node scripts/portal-screenshots.mjs /path/to/local-log.txt docs/portal/screenshots-rev3
```

The script changes synthetic fixture records through the UI. It needs Playwright either installed in the project or under design/mockups/.tools, and uses Edge on Windows when available. Do not run it against staging or production. No local email sign-in tokens were included in the screenshots metadata or this report.
