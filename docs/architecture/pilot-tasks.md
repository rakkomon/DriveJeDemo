# Four-week implementation backlog

## Owner-authorized revision — 12 November 2026

This section supersedes conflicting schedules, migration and vendor-gate wording below. Implementation starts **12 November**, feature freeze **1 December**, conditional go-live **4 December**. Recovered days are buffer, not added scope. Work remains local on pilot, emulators only; each task is tested and committed locally, never pushed or deployed.

Order: (1) verified design fixes, (2) remove campuses, (3) versioned registration and audited identity, (4) email/banner/WhatsApp nudges, (5) append-only manual payment ledger, (6) paid-and-registered stage pipeline, (7) reviewed Excel export with configurable mapping, (8) settings readiness cards. Target core implementation 12–24 November; 25–30 November integration/security/translation and buffer; 1 December freeze; 2–3 December acceptance/rollback fixes; 4 December owner go/no-go. Instructor Today and full scheduling are optional after go-live.

Metro/vendor/lawyer answers **do not block coding**: keep unknown values null/TO_CONFIRM and use synthetic emulator fixtures. Unapproved payment stages cannot collect money, and production identity collection still needs approved notice/retention. Implement a generic reviewed Excel report now with configurable, versioned columns; the MyDiims import template is a later mapping, not a blocker to coding or generic export. Never claim vendor compatibility before its import is tested.

Owner reports no real production bookings as of 12 November: only demo:true and team test records. Drop older-format migration and rollback tooling; revise code/fixtures and exclude identified demo/test records from portal operations. Before go-live, identify team test IDs explicitly and archive only after owner approval. Do not assume an unflagged record is a test.

Production collections reported: enrolments, lessons, payments, schools, users; no composite indexes; Spark. Go-live requires separately approved Blaze upgrade, budget alert and required indexes. Metro Puchong already exists (candidate metro-puchong, **TO_CONFIRM**); Subang ID/existence **TO_CONFIRM**. Import into explicitly selected existing school IDs, preserve photos/google/perks/coords and other public fields; never create a duplicate Metro. No production inspection is authorized here.

Preserve learner users/{uid} self-write including learnProgress, quoteRequests create and reviews create. In pilot mode only partnerStatus=partner schools with published packages can be booked; other listings offer Request a quote. No deploy, real Firebase connection or credential read is authorized.

Revised 8 November 2026 against [the numbered stories](../product/stories.md) and the owner's planner corrections. Pilot date is 4 December 2026. Story priority does not override the explicit pilot list.
All tasks include school A versus school B denial, missing authentication, stale/deactivated membership, and role checks. Maintain learner signup/profile/progress/quote/review regression coverage. Before feature work, read AGENTS.md and relevant installed Next.js documentation.

## Working environment and approval points
Current work stays on portal-pilot. [branch-integration.md](branch-integration.md) proposes a local pilot branch combining portal-pilot with website-demo-launch ede7f1f, TO CONFIRM. Do not create or merge that branch until authorized.
Staging means website and portal served on localhost against driveje-school-portal. No Vercel deployment before go-live week. For combined-source testing, use separate local build/output directories for the website and portal modes (proposed ports 4180 and 4181) to avoid bundle/configuration contamination.
Outbox and email tests use emulators and an injected fake sender until go-live. Staging may accumulate pending outbox records, but its worker remains disabled; do not drain staging records into the real sender later.
Ask the owner immediately before EACH staging Firestore rules or index deployment, showing the exact project, diff and test results. First expected request is at the week-1 inbox test if the additive rule/index prerequisite is needed; defer other additions to week 2. Further requests occur when setup or scheduling queries require new indexes/rules. An earlier yes never authorizes a later deployment.
Where Metro inputs are missing, mark the task Needs Metro's answer. Use clearly labelled emulator fixtures for tests; never publish guessed prices, contacts, capacity or deadlines.

## Week 1 — 9–13 November
### Must finish
| Stories | Deliverable / files | Tests and acceptance |
| --- | --- | --- |
| Integration prerequisite — first task | Create local pilot from portal-pilot, then merge provisional website-demo-launch at ede7f1f, following branch-integration.md, once implementation is authorized | Preserve uncommitted work and recheck branch heads before integration. Verify website and portal run from the combined source locally. Website production branch remains TO CONFIRM. This planning edit does not create or merge a branch. |
| 3.1, contract foundation | lib/server/commands/booking.js (new), lib/app/createEnrolment.js, enrolment.js, pricing.js, app/api/enrolments/route.js; booking v2 | One transaction writes snapshot, booking, enrolment, idempotency receipt and active-booking guard. Same submission repeats safely; simultaneous submissions yield one booking. Pilot fee is zero, Metro price includes 8% SST. Source/status timestamps and decline codes are stored. |
| 3.1 | components/app/EnrolFlow.js, lib/app/enrolmentClient.js, website launch guards | Website writes v2 shape, displays school collection and immutable price, and receives persisted result. Preserve signup behavior. Needs Metro's answer for publishable stage amounts/triggers. |
| 3.1 — inbox, accept and decline | app/portal/requests/page.js and scoped booking command/API modules (new) | Own-office inbox lists website booking; accept makes first stage due; decline requires a fixed reason code. School B cannot list, open or mutate it. Offer another class is scheduled for week 2 after KPP01 setup (1.8), so full story 3.1 completes in week 2. |
| 1.1, 1.2 | lib/server/portalAuth.js, app/api/portal/**, lib/portal/serverAuth.js, existing invite/sign-in screens | Legacy routes use requirePortalStaff and transactional membership rechecks. Invalid/used/wrong-email invites fail. Deactivated staff and stale tokens fail. Every page, API and direct read is scoped. |
| 1.2, 3.1 | Minimal additive firestore.rules/indexes plus tests/portal integration | Website-to-inbox passes locally against emulator, then localhost against staging when rules/indexes and real setup permit. Ask before the minimal staging deployment. Preserve learner writes. Cloud index readiness is checked separately from emulator tests. |

### Can slip to week 2
Broader index/rule inventory and coverage beyond the inbox's security prerequisites; operator setup/import convenience; full schema documentation polish; setup forms and package publication; notification presentation polish and legacy read-only presentation. Email delivery infrastructure stays in go-live week. Moving learner writes to server endpoints is after the pilot.
Week-1 exit records separately emulator success, staging success, and any Needs Metro's answer blocker. Missing real stages cannot be replaced with test values to claim a staging pass. Tenant isolation and legacy-route authorization never slip.

## Week 2 — 16–20 November
| Stories | Deliverable / files | Tests and acceptance |
| --- | --- | --- |
| 1.3 | app/portal/settings/campuses, lib/server/commands/setup.js (new) | Subang/Puchong addresses, own circuit and test centre saved through UI; read/write school scope enforced. |
| 1.4, 1.5, 1.6 | Package screens/commands; lib/app/pricing.js and learner records | DA/B2/BFULL descriptors match Metro; pre-SST and 8% totals available; DA total 378000 sen with zero DriveJe fee. Variant uses MyKad status/licences held, not arbitrary browser price. Store variant conditions and evidence status. |
| 1.7 | Versioned package stage editor and validation | Two to four stages sum to tax-inclusive Metro price; existing learners retain snapshot. Needs Metro's answer for amounts/triggers and partial/excess payment policy. |
| 1.8 | Campus KPP01 class screens and command | Weekly Saturday/Sunday 10–16 recurrence with bounded generation horizon and deterministic occurrence IDs. Repeat generation adds no duplicates. Capacity races leave one final-seat winner. Needs Metro's answer for seat limits. |
| Complete 3.1 — offer another class, after 1.8 | app/portal/requests/page.js and booking/class-offer command | Offer an existing eligible KPP01 class from the same school; keep the booking pending until the learner accepts. Test capacity reservation, rejection of full/closed/other-school classes, duplicate submissions and atomic transfer/release. Office manages release manually under Metro's approved policy. Needs Metro's answer for capacity and manual deadline policy. |
| 3.3 | Learner detail screen/API and model | Name/contact/campus/class/MyKad flag/licences held/pickup/language support correct variant. IC/passport numbers remain separate and excluded by default. |
| Start 2.5, 2.6, 2.9 | Hours/vehicles/availability screens and scheduling domain tests | Seed known hours through UI; block guessing holidays, lesson length and fleet/roster. Needs Metro's answer. Start reservation/concurrency tests here. |
| Week-1 spillover | Minimal validated Metro import (optional operator helper), rule/index coverage | Dry run, repeat-safe import, explicit B→BFULL mapping. Unconfirmed fields cannot publish. Ask again before any staging rule/index deployment. |

## Week 3 — 23–27 November
| Stories | Deliverable / files | Tests and acceptance |
| --- | --- | --- |
| 3.7, 3.8 | Payment commands, ledger, app/portal/payments (new) | Record amount/method/reference/stage; stage unlocks atomically, audit written and receipt email event emitted. Due/paid/overdue totals filter by campus and reconcile to ledger. Duplicate command adds no second receipt. Needs Metro's answer for stages, deadlines and partial/excess handling. Until confirmed, show outstanding without invented overdue dates. |
| 3.9 | Booking email event, emulator outbox worker, fake sender tests | One email intent per booking/PIC or office fallback, deterministic delivery key and visible failures. Needs Metro's answer for recipients. Validate fake delivery now, real delivery during go-live. |
| 4.1 assignment only | Instructor assignment/request UI and commands, instructorLearners projection | Main instructor nominated; payment-triggered request is idempotent; nominee accepts or declines with reason; decline returns to office. Replay and reassignment races cannot revive stale requests. |
| 2.1, 2.3 | Existing staff screens, staff rules/transition and invite payloads | Invite includes role, campus and licence classes. Only invited email accepts. Deactivation revokes access and lists reassignment work. Needs Metro's answer for approved staff roster. |
| 5.8 | app/api/portal/exports/route.js, lib/server/exports.js, portal export UI (new) | Export learners, lessons and payments as Excel-compatible CSV with UTF-8 BOM, quoting/newline handling and formula-injection protection. Admin-only, scoped by school/campus/filters, paginated/bounded. Default excludes IC/passport. Explicit admin identity inclusion requires current authorized Metro admin and an audit event before release; raw numbers never enter audit logs. Verify role denial, school B denial, totals, spreadsheet formula prefixes and opens correctly in Excel. |
Receipt/booking/assignment emails use only the fake sender before go-live. Per-class/PIC routing is the minimal dependency of 3.9; full 2.4 configuration is deferred unless needed to capture those approved recipients.

## Week 4 — 30 November–4 December
| Stories | Deliverable / files | Tests and acceptance |
| --- | --- | --- |
| Finish 2.5, 2.6, 2.9 | Campus hours/closure, vehicle and instructor availability screens/commands | Outside hours, closure, retired vehicle and blocked time are rejected with reasons. Needs Metro's answer for missing roster, vehicle, holiday and lesson-duration inputs. |
| 4.2 | app/portal/calendar, lib/server/commands/lessons.js, legacy lesson routes | Office books/moves/cancels with atomic instructor/vehicle/learner reservations. Parallel overlapping requests yield one success. Reschedule is all-or-nothing, including old slot release. |
| 4.3, 4.4, 4.5 | Instructor booking and mobile Today | Only own learner; refuse unpaid stage, invalid LDL, depleted hours, clashes and blocked availability. Explain eligibility without amounts. Today orders only own lessons with time/vehicle/campus/pickup. Minimal office entry of required LDL and confirmed-hour facts is a dependency; full milestone/logbook workflows stay deferred. Needs Metro's answer for operational evidence/hours policy. |
| Release prerequisite | target.js, portal-operator.mjs, runbook, worker/email deployment configuration | Confirm production branch with owner and Gerald BEFORE any go-live step. Then approve Vercel portal.driveje.com setup, Blaze, Functions and Resend separately. Use short-lived operator key outside repo with typed confirmation and same-day revocation. App Check monitor only. |
| Release checks | Same local combined build → approved release | Staging localhost journey, Excel exports, fake sender fault tests first; then real email/DNS checks during approved go-live. Ask before each staging rules/index update and before production changes. Smoke-test learner and portal experiences and rollback. |

Feature-complete target is 2 December, fixes 3 December, release decision 4 December. Dependencies may block that target; do not claim completion until acceptance evidence exists.
Required validation is npm test, prototype tests, emulator authorization/rules/concurrency tests, portal build, learner/admin/instructor browser checks and approved staging index checks. Historical 349/43 passing tests do not certify these proposed features.
Outside pilot: 3.5 walk-ins (MyDiims), 3.2/3.6/4.8 automatic deadlines, and every other story outside the explicit list. Office handles overdue work manually with approved policy. 5.8 exports are in week 3. Online payments, review automation, analytics dashboards, Flutter and SQL migration follow later.

