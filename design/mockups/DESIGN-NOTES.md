# DriveJe revision 2 — designer handoff

11 November 2026. Static design references, not application code. Open `index.html` by double-clicking it; no server, build or internet connection is needed. Rebuild these compositions as native Figma components. Nothing here should be imported into the production app.

## Read before drawing

The main job is **review → correct → approve → send**, reducing office typing. The detailed contract and delivery gates are in [revision-2.md](../../docs/architecture/revision-2.md). Schools are independent operations, not campuses. Subang is the illustrated tenant; the Puchong switch explains isolation rather than pretending to load sibling data.

The code baseline was `pilot` at `3db1f60`. Source visual references: `components/portal/StaffShell.js`, `StaffManagement.js`, `BookingInbox.js`, `SetupWorkspace.js`, and `app/globals.css`. Existing branding uses cream/paper surfaces, white cards, black pill buttons with yellow labels and bold display headings. No green-based theme was introduced.

## Tokens

Authoritative mock tokens are at the top of `styles.css`.

| Token | Value | Use |
| --- | --- | --- |
| Paper | `#faf9f4` | Page background (existing portal) |
| Cream | `#fff8dd` | Notices, subtle fills (existing portal) |
| Yellow | `#ffde59` | Main accent, button text, chart fill (existing portal) |
| Ink / white | `#000000` / `#ffffff` | Text, buttons, surfaces |
| Muted | `#545454` | Secondary text |
| Border | black at 12% | Hairlines, controls |
| Orange | `#ff8315` | Accent basis; subdued amber for needs-answer statuses |
| Blue | `#3b82f6` | Focus and informational state basis |
| Error | `#9d3325` on `#fff1ed` | Validation; always include text, not colour alone |
| Type | 11 / 13 / 15 / 20 / 30 / 32 px tokens | Small metadata, body, headings, metrics; some 9–10 px dense chart labels are candidates to increase in Figma |
| Weight | 400 / 650 / 700 / 750 / 800 / 900 | Body through branding; headings usually 800 |
| Fonts | Inter + Plus Jakarta Sans in the app | No font files/CDNs in this mock. Uses installed Inter/Jakarta if available, otherwise Segoe UI/Arial. Do not claim screenshot typography is an exact webfont match |
| Radius | 10 / 18 / 24 px; pill 999 px | Fields, cards, large surfaces, actions |
| Spacing | 4 / 8 / 12 / 16 / 24 / 32 / 48 px | Base spacing scale |
| Shadow | `0 8px 28px -18px #0003` | Restrained card elevation |
| Layout | 1440×900 desktop viewport; 390×844 phone | Full-page PNGs may be taller; phone viewport-only alternatives also supplied |

The desktop sidebar is slightly compacted versus the app’s 245 px reference to give dense board/table views more space (224 px in this mock). Header retains school selection, language and user context. Mobile pages are separate role-specific layouts; no office sidebar on phone.

## Components to rebuild

| Component | Anatomy / variants |
| --- | --- |
| Office shell | Sidebar, active black/yellow nav pill, tenant selector, role identity, design-reference ribbon (remove only in real product) |
| Metric card | Label, tabular value, change vs prior, inline SVG sparkline; loading/empty/unavailable/zero-baseline variants |
| Sparkline | Decorative local trend with accessible label; actual production series must carry period/data freshness |
| Status badge | Neutral, yellow attention, amber incomplete, dark ready, blue changed, red failed; status words required |
| Stage column | Stage title, count, learner cards, overflow count; ten wrapped columns here rather than a hidden horizontal board |
| Learner card | Name, licence class, next task/intake, evidence state, move action; no IC or amounts on teaching cards |
| Data table | Column headers, row divider, person cell, status, contextual actions, selection, empty/error variant |
| Toggle row | Automation name/description, rollout badge, last run, switch; policy-blocked and after-go-live actions stay gated |
| Setup card | Icon, title, one-line task, readiness badge/missing count, primary action; optional/unknown state |
| Form section | Heading, field label, hint/error, requiredness, read-only/derived value; restricted masked/reveal variant |
| Audit item | Safe event title, actor/time/purpose; no raw changed identity values |
| Intake summary | Date/time, occupied/approved capacity, eligibility/waitlist explanation, review action |
| Export batch | Selection, masked column preview, approved revision banner, blocked/generating/downloaded/acknowledged states |

## Screens and key states

| File | Purpose | Busy state and interactive/alternate states |
| --- | --- | --- |
| `index.html` | Contents with nine inline-SVG thumbnails and links | Suggested journey; links to architecture/design notes |
| `analytics.html` | Proposed future business overview | Eight cards, cohort funnel, stage/class/source/reason breakdowns, upcoming work and recent bookings. Period selector exposes empty state; compare hides/shows deltas. Figures/sparklines are illustrative, not computed |
| `pipeline.html` | Evidence-driven licence progress and weekly intake | Ten stage/retake columns, counts and intake fill. Licence filter hides sample cards; counts remain labelled all-class reference. Move opens a gated review dialog; not drag-to-pass |
| `inbox.html` | Short request review | Pending/accepted tabs; accept invites registration; decline requires fixed category; intake proposal explains unpaid eligibility |
| `learner.html` | Office registration editing and completeness | Two missing answers, masked IC, explicit audited-reveal dialog, local audit illustration, package totals and save action. Verify stays blocked for invalid/missing sample inputs |
| `export.html` | Reviewed management-system batch | Ready/fixing/exported/changed tabs, row selection, review/edit, preview. “Generate MyDiims file” is deliberately blocked pending template; exported means acknowledged, not downloaded |
| `automations.html` | Explain automation behaviour and exceptions | Local toggles for pilot examples; later/policy-dependent rows show why they cannot be enabled. No actual worker runs |
| `settings.html` | Card-based next actions | Nine areas, missing counts, overall 18/30 illustrative checks; card actions describe editor destination |
| `instructor-today.html` | Future assigned-lesson phone view | Three lessons, time/vehicle/pickup/eligibility, office escalation. No amounts, IC, DOB or address. Full scheduler is deferred from the narrowed pilot |
| `learner-register.html` | Website-side registration after acceptance | Step 2/4, restricted purpose copy, invalid fictional identifier, consent checkbox, passport variant and save draft. Continue shows validation block, not fake verification |

Payments appears in the shared office navigation because it belongs to the target information architecture. It opens an explanation dialog; a separate Payments screen was not requested. Links representing different learners can open the same exemplar detail page; the export Aina row explicitly indicates an alternate mock state. Do not mistake this for shared production state.

## Mock versus confirmed

- **Confirmed supplied prices:** DA RM3,500 pre-SST / RM3,780 inclusive; B2 RM800 / RM864; B Full RM1,300 / RM1,404. Zero DriveJe fee. Variant amounts from the source form are not silently applied to sample learners.
- **Fictional:** every learner/staff name, phone, identity string, address, timestamp, count, cohort capacity, vehicle registration, lesson, metric, stage progress, schema number and audit event. `000000-00-0000` is intentionally invalid. No real learner data was accessed.
- **Unknown:** Metro stage amounts/deadlines/capacity, full field schema, retention policy and MyDiims template. These remain labelled as unknown or illustrative; no functional import file is generated.
- **Future-state mock:** analytics, full instructor scheduling, advanced automation and export UI. Existing week-2 code does not implement these simply because a mock depicts them.
- KPP02 is **circuit practice**; KPP03 is **road practice**. Computer theory test has its own stage. Exact policy/hours/exemptions need the applicable Metro/JPJ handout; example progress figures are not regulatory requirements.

## Accessibility and sensitive states

Use visible keyboard focus, labelled controls, status text in addition to colour, readable errors adjacent to fields, and retain table headers. Native dialogs support keyboard dismissal; real production dialogs need focus return, screen-reader labels and tested mobile behaviour. Avoid relying on tiny screenshot labels; validate WCAG contrast and text scaling in the actual design. No external fonts/images, tracking, fetch calls or backend connections are used.

Restricted reveal is purpose-bound, masked by default, time-limited in the future app and fails closed if auditing fails. The mock’s “audit” is a temporary DOM illustration only. Phone typing must not leak into analytics/session replay or persistent browser storage. Export preview stays masked until separately authorized; a masked identifier must never be output as a valid import value.

## Open design questions

1. Should office users start on Inbox/Ready to export rather than Analytics? Recommend Inbox for the narrowed pilot.
2. Do staff need a conspicuous role change confirmation when switching schools? Never show sibling data while loading.
3. Does Metro prefer a horizontally scrollable stage board or the wrapped two-row reference? Preserve stage order and full labels on small screens.
4. Which registration fields are truly required by MyDiims, and which sections should be optional/hidden by learner type?
5. Who reviews IC-derived DOB/sex-marker ambiguity, and what wording avoids implying identity verification?
6. What distinguishes ready for registration export from eligible for intake if Metro allows exporting unpaid records?
7. How should an unapplied early payment exception appear without encouraging staff to hide actual receipts?
8. Does intake change require learner confirmation or just notice? Show both before choosing a final interaction.
9. Which readiness checks block launch versus remain optional? The 60% progress bar is illustrative, not a legal/security score.
10. Confirm BM copy, icon choices, type-size accessibility, empty/permission-denied/revoked-session states and narrow-screen tables with real users.

## Screenshots and reproducibility

`screenshots/` contains full-page PNGs captured at 1440×900 desktop or 390×844 phone viewport, plus the two phone viewport-only captures and analytics empty state. `QA-RESULTS.json` records viewport dimensions, horizontal overflow and interaction checks. Screenshot review is design QA, not application testing.

`build-mockups.mjs` regenerates the ten HTML files. `mock.js` contains local-only interactions. `capture.mjs` uses Playwright with local Microsoft Edge, blocks HTTP(S) requests and stores its browser profile under ignored `.tools/`. Playwright tooling/cache is also confined there; exclude `.tools/` from any handoff. It is not required to open the mockups. If Edge is installed elsewhere, adjust only the renderer's executablePath.

```powershell
node design/mockups/build-mockups.mjs
node design/mockups/capture.mjs
```

Do not copy generated HTML, mock data or prototype scripts into app/, components/ or lib/. Production implementation follows the reviewed contracts and tests, not the prototype’s local interactions.

## Presentation fixes — 12 November 2026

Append `?clean=1` to any HTML page (for example `index.html?clean=1`) for client presentations. Links preserve this mode, banners and developer labels are hidden or rewritten, including dialogs. Default mode retains design annotations. Missing answers and blocked exports remain blocked; presentation mode adds no backend functionality.

Funnel widths share a 480-view denominator: 100%, 20%, 10%, 7.5%, 5%. The office sidebar spans the document, with name and role on separate lines. Phone navigation stays at the viewport bottom with content clearance. Only accepted inbox requests show Move to intake; accepting a pending request reveals it.

Screenshots include both normal and clean variants: 25 PNGs total. Files ending in -clean.png are presentation views, and -clean-viewport.png are phone viewport captures.

## Revision 3 mockups — 14 November 2026

New pages: `pipeline-stage-kpp01`, `pipeline-stage-computer-test`, `payments`, `export` (redone), `settings-staff`, `settings-vehicles`, `components`. Generated by `build-mockups-r3.mjs` (run after `build-mockups.mjs`), behaviour in `mock-r3.js`, extra classes at the end of `styles.css` (same tokens, no new colours). Screenshots: `node capture-r3.mjs` (any Chromium via Playwright).

Rules shown: every action is a button (no underlined text links; back buttons replace breadcrumbs); one language at a time via the EN/BM toggle (try it on any new page); generated IDs are read-only; instructors never see amounts or IC numbers.

Illustrative or TO_CONFIRM: all names, counts and plates; payment stages shown as equal thirds of the SST-inclusive price (DA RM3,500 + 8% = RM3,780); KPP01 seat limit (20); the MyDiims profile is a draft until Metro sends a sample file. JPJ figures (pass marks 42/50 and 56/70) come from the KPP Gabungan FAQ/handbook as supplied in the handoff. Only two stage views are mocked; the other stages follow the same layout and their nav pills link back to the board.
