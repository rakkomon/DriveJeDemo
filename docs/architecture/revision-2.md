# Revision 2 — review, complete and send

## Owner-authorized revision — 12 November 2026

This section supersedes conflicting schedules, migration and vendor-gate wording below. Implementation starts **12 November**, feature freeze **1 December**, conditional go-live **4 December**. Recovered days are buffer, not added scope. Work remains local on pilot, emulators only; each task is tested and committed locally, never pushed or deployed.

Order: (1) verified design fixes, (2) remove campuses, (3) versioned registration and audited identity, (4) email/banner/WhatsApp nudges, (5) append-only manual payment ledger, (6) paid-and-registered stage pipeline, (7) reviewed Excel export with configurable mapping, (8) settings readiness cards. Target core implementation 12–24 November; 25–30 November integration/security/translation and buffer; 1 December freeze; 2–3 December acceptance/rollback fixes; 4 December owner go/no-go. Instructor Today and full scheduling are optional after go-live.

Metro/vendor/lawyer answers **do not block coding**: keep unknown values null/TO_CONFIRM and use synthetic emulator fixtures. Unapproved payment stages cannot collect money, and production identity collection still needs approved notice/retention. Implement a generic reviewed Excel report now with configurable, versioned columns; the MyDiims import template is a later mapping, not a blocker to coding or generic export. Never claim vendor compatibility before its import is tested.

Owner reports no real production bookings as of 12 November: only demo:true and team test records. Drop older-format migration and rollback tooling; revise code/fixtures and exclude identified demo/test records from portal operations. Before go-live, identify team test IDs explicitly and archive only after owner approval. Do not assume an unflagged record is a test.

Production collections reported: enrolments, lessons, payments, schools, users; no composite indexes; Spark. Go-live requires separately approved Blaze upgrade, budget alert and required indexes. Metro Puchong already exists (candidate metro-puchong, **TO_CONFIRM**); Subang ID/existence **TO_CONFIRM**. Import into explicitly selected existing school IDs, preserve photos/google/perks/coords and other public fields; never create a duplicate Metro. No production inspection is authorized here.

Preserve learner users/{uid} self-write including learnProgress, quoteRequests create and reviews create. In pilot mode only partnerStatus=partner schools with published packages can be booked; other listings offer Request a quote. No deploy, real Firebase connection or credential read is authorized.


11 November 2026 · Planning and design only · Target: 4 December 2026

The office should review learner-supplied information, resolve exceptions and send approved records to its management system. This document proposes the next implementation contract; it does not change code or authorize a deployment. ADR-008–011 record the decisions. Earlier documents remain the historical baseline; this revision explicitly proposes changes to their campus, identity, export and pipeline assumptions.

## Reality check: code wins

Inspected `pilot` at `3db1f60` (week 2), following `2edc9f0` and merge `07afa39`. The working tree was clean on entry. Contrary to older planning notes and checkpoint wording, the integration and weeks 1–2 are now committed. The live website branch is still **TO CONFIRM**; a local merge is not deployment evidence.

| Area | What code actually does | Revision-2 gap |
| --- | --- | --- |
| Auth | `lib/server/portalAuth.js` verifies a revoked/verified Firebase ID token; one `portalMemberships/{uid}` and school claim; commands recheck staff/membership | Multiple independent memberships, explicit selected school, cache isolation and revocation per school |
| Booking | `commands/booking.js` requires campusId and v2 payload; atomic guard/receipt/snapshot/events; facts can select a variant | Short v3 request without campus; registration and final-price confirmation after acceptance |
| School acceptance | Makes the first stage due; variant evidence may block acceptance | Acceptance opens registration; verified registration/final quote gates stage-1 allocation |
| Setup | `SetupWorkspace` provides generic forms and IDs; immutable published package versions; missing values stay null | Dedicated learner detail, registration schemas, no-campus school setup and cards |
| Class offers | `classOffers.js` holds a seat before learner accepts; acceptance also accepts the booking and makes stage 1 due | Intake assignment only after registration/payment eligibility; separate offer decision from booking acceptance |
| Payments | `paymentFacts.js` validates a proposed fact; no v2 ledger writer | Manual receipt/ledger, stage allocation and reversal transactions are still to build |
| Privacy/export | Identity subdocument is denied to direct clients; no audited identity API, export writer or registration form | New restricted API and schema/export permissions; do not treat a rules placeholder as delivered security |
| Automation | Booking-created outbox intent exists; offer/decision event history exists, but no general worker | Registration invitation, receipts, retries, digest/notification projections |
| Abuse controls | `portalHttp` bounds bodies and checks origins. Inspected auth/HTTP command paths do not implement App Check verification or persistent rate limiting | Both are explicit tasks, not assumed capabilities |
| Pipeline/analytics | Legacy `enrolment.js` has an older milestone list; v2 does not run a full pipeline, scheduling or aggregates | New versioned transitions, paid/registered eligibility, aggregation worker |

Historical tests are evidence for their original scope, not certification of this proposal. No KPP handout was located under repository/docs filenames; the PDFs found were brand documents. Official JPJ references below resolve stage terminology; Metro still needs to supply its operative handouts and exemptions.

## 1. Website ↔ portal ↔ export infrastructure

**User change:** request briefly on the website, complete the accepted registration on the website, let the office review once, then approve a school-specific export. No copy/paste from chat or email.

Ownership labels: **W** = Aldo/Gerald website; **P** = portal; **S** = shared server/domain/infrastructure. One reviewed combined contract, not two independently maintained writers.

| Component | Owner | Required behaviour and proposed interface |
| --- | --- | --- |
| Sign-in and session | W/P clients; S verification | Firebase ID token in Authorization, never URL; verified learner identity; revoked-token handling; admin membership checked per selected school. School selection is not permission. Reauthenticate for sensitive reveal/export approval |
| App Check | W/P token collection; S observation | Monitor valid/missing/invalid signals as previously agreed; do not block pilot users solely on App Check. No PII in monitoring. Auth/rate limits still mandatory |
| Booking contract | S with W integration | `POST /api/enrolments` v3: schoolId, packageVersionId, contact, consentVersion, optional minimal eligibility facts. No campusId or client prices/status. Idempotency-Key scoped to actor/school/command and canonical payload hash |
| Registration | W form; P review; S commands | Own accepted enrolment only. `GET /api/registrations/:id/schema`; `POST /api/registrations/:id/draft`, `/submit`; separate audited restricted submission/read APIs below |
| School commands | P UI; S domain | `POST /api/portal/schools/:schoolId/bookings/:id/accept`; explicit revision and current membership; acceptance + registration-required state + outbox/audit atomically |
| Consent/security | W/P presentation; S records | Pin notice/schema versions and server receipt time; no marketing consent bundled into required registration; backend allowlists and field privacy classification |
| Notifications | S outbox; W/P authenticated destinations | IDs/references only in outbox; worker resolves authorized recipient at delivery. No raw identity, DOB or address in email. Durable deduplication, retry lease and dead-letter review; fake delivery until authorized release |
| Audit | S | Every restricted read, update, approval and download records actor/school/purpose/field IDs/record revision/outcome/time/request ID. Store no plaintext sensitive before/after values in general audit |
| Export | P review; S adapter/storage | Authenticated bounded batches; immutable approval manifest; restricted fields resolved only inside authorized export job; fresh authorization at download; short-lived private artifact |
| Rate limits | S with W/P UX | Shared durable limits per actor+school+operation, not process memory. Proposed starting limits (tune in tests): 10 booking writes/min, 30 draft writes/min, 10 restricted reveals/min, 5 export generations/hour and 1 active export/school. Return 429 + Retry-After; IP hash only secondary abuse signal. Denial logging has no request bodies |
| Deployment boundary | S, Harresh approval | Separate site/portal bundles/origins; same environment database; explicit CORS allowlist where cross-origin APIs are used; cookie-free bearer requests still enforce origin/content-type/body bounds. No deployment in this session |

**Data changes:** `registrationSchemas`, `registrations`, restricted registration/identity subdocuments, `exportBatches`, `exportReceipts`, `rateLimitBuckets` and per-school aggregate projections. All school-owned records carry schoolId/schemaVersion. Continue immutable quote snapshots, receipts, ledger facts and transactional outbox; use server time UTC, display Asia/Kuala_Lumpur.

**Sensitive boundary:** move IC/passport, full DOB, residential address, licence numbers and any future image references out of ordinary learner documents into `learners/{enrolmentId}/restricted/registration`. Default-deny direct Firestore access even for school admins; only audited server handlers read it. Instructor projections contain name, teaching eligibility, operational pickup point (not a full home address), language and assigned lesson facts, never money or identity. A learner may submit/correct their own restricted values through a narrowly authorized write command after acceptance; ordinary reads return masked values and completeness only. Full reveal is schoolAdmin-only. Learner access/correction rights are handled through a separate audited request process, not denied as a legal right.

Every reveal/read fails closed if its audit cannot be durably recorded. Sensitive response: no-store, no-referrer, no analytics/session replay, no service-worker cache or localStorage, clear on school/sign-out change. Audit stores field IDs and revision hashes; if exact historical values must be retained, use a separately encrypted, tightly scoped revision store with lawyer-approved retention. Collection and export permissions are distinct. Classify these fields as **restricted operational data**; do not assume every ID field falls under the statutory definition of “sensitive personal data.”

**Collection decision:** adopt acceptance → learner registration → office verification → final quote confirmation → stage-1 payment allocation. Prefer this over collecting IDs at browsing/booking (excess collection for rejected prospects) or after payment (office cannot reconcile export-ready identity before enrolling). It increases exposure for accepted people who never pay: retain `retentionClass=accepted_unpaid`, `retentionPolicyVersion`, `reviewAt`/`retentionDecisionPending`, `legalHold`; do not invent a duration. Block production identity collection until notice, purpose, retention and role assignments are approved. No document-image capture in pilot. If later required: private Storage, content/type/size checks, malware scan/quarantine, audited short-lived downloads, no public URLs and independent deletion policy.

The payment boundary must not falsify cash received: if money arrives before verification, record an audited unapplied receipt/exception, without marking stage 1 paid or assigning an intake. Once the prerequisites pass, allocate it atomically exactly once. Metro must approve this reconciliation workflow before payment release.

**PDPA trade-off:** notice/disclosure, security, retention, accuracy and access are design obligations; this is an engineering proposal, not a legal compliance conclusion. The regulator’s [principles](https://www.pdp.gov.my/en/principles-of-personal-data-protection/) support purpose-bound processing, limited retention and correction. Ask counsel about controller/processor roles, lawful basis and minors, mandatory versus optional fields, identity derivation, cross-border processing, DPO/breach obligations, retention/deletion and vendor contracts. Do not use consent alone as a blanket justification for all fields.

**Migration/tests/unchanged:** preserve v2 records and their receipts; introduce v3 validators/read adapters rather than silently altering historical payload semantics. Reclassify existing DOB/address fields through a separately approved data inventory/migration; ordinary legacy endpoints may expose them and must be fenced before enabling restricted collection. Test learner A/B, school A/B, per-school revocation, instructor denial, audit failure, raw-token/PII logging, origin, body limits, concurrent writes and rate limits. Existing signup/profile/progress behaviour stays unchanged until its separately reviewed compatibility rollout.

## 2. Complete registration after acceptance

**User change/screens:** booking remains contact + package + consent. Acceptance sends a secure website task. The mobile form has Identity, Contact/address, Licence history and Review steps; save server-side drafts; highlight exact missing/invalid fields. Office learner detail separates completeness, operational profile, restricted fields, pricing evidence, pipeline and audit. “Ready to export” is an explicit computed state, never an editable checkbox.

**Schema:** `schools/{schoolId}/registrationSchemas/{version}` holds immutable field definitions: stable fieldId, label/locales, type, requiredWhen rule, validationRuleId/version, sensitivity, exportColumnName/code, enum values, maximum length and order. Metadata contains state draft/published/retired, adapterVersion, noticeVersion, effectiveAt and schema hash. Rules come from a vetted registry (no executable code or arbitrary regex supplied by an admin). New required fields create a new schema; existing registrations retain their pinned version until an explicit upgrade/re-consent workflow.

`registrations/{enrolmentId}` contains schoolId, learnerUid, schemaVersion, revision, status (`not_started`, `draft`, `needs_correction`, `submitted`, `verified`), missingFieldIds, validationErrorCodes, duplicateReviewStatus, priceConfirmationVersion, submittedAt/verifiedAt and consent references. Sensitive values reside separately. A safe field-presence map can drive completeness without copying values to the public document. `readyToExport = verified + no blocking errors/duplicates + confirmed price + required payment eligibility + supported adapter mapping`; vendor/Metro must confirm whether registration-only exports before payment are required.

| Field group | Validation/derivation | Exposure/export |
| --- | --- | --- |
| Legal name, contact | Bounded Unicode names; normalized phone using versioned numbering library; country code required where ambiguous; verification separate from valid syntax | Office contact view; instructors get only assigned operational contact if approved |
| MyKad/IC | Normalize permitted hyphens/spaces to 12 digits; reject all-zero/mock identifiers; strict real calendar date. Prefix is not proof of identity/citizenship. No invented checksum or JPN verification claim | Restricted; explicit required vendor mapping only |
| DOB/age | Derive candidate DOB from IC; two-digit century can be ambiguous: ask learner to confirm full DOB, cross-check and send conflicts to office. Calendar-date age in Malaysia; age at application per versioned policy | Store full DOB restricted; safe projection only ageEligible/verification, not DOB |
| Gender/sex marker | IC-derived candidate only if required by approved vendor schema and validated JPN policy; confirm/correct with evidence; never silently infer gender identity | Restricted; optional unless justified; derivation rule TO_CONFIRM |
| Licence eligibility | Current official JPJ FAQ lists B/B2 minimum 16 and D/DA 17; evaluate before payment allocation and practical placement, with exception policy and effective date | Boolean eligibility to instructors; not identity number |
| Passport/non-MyKad | Country/type-specific bounded format, explicit DOB/nationality inputs; do not apply IC derivation or Malaysian-only postcode rules to foreign addresses | Restricted; manual evidence review |
| Address/postcode/state | Five-digit Malaysian postcode format plus versioned approved postcode/state table; mismatch is a review error, not invented correction; country-specific alternative | Restricted; export only mapped required parts |
| Existing licences | Canonical BFULL; class, issue date, evidence status; licence number restricted; dates not future; B2 holding duration in Malaysia calendar | Verified facts drive server variant selection |
| Pickup/language | Enumerations and separate operational meeting point; no forced sharing of residential address | Safe assigned-instructor projection |

**Commands/API:** `registration.schema.publish`; `registration.saveDraft/submit`; `registration.review/edit/verify`; `registration.revealRestricted` (POST with purpose, recent-auth proof); `quote.proposeRevision/confirm`. All commands take actor/school/payload/now and revision/idempotency key. Each office edit is audited with reason code (`learner_correction`, `evidence_verified`, `vendor_mapping_fix`); validation reruns, ready/export approval invalidates if needed. “Edit any field” does not allow changing learnerUid, school ownership, audit, receipt history or payments through a form. Changing licence/package is a dedicated controlled transition.

**Price conflict resolution:** current code fixes a quote before acceptance and demands variant evidence before accepting. Revision 2 labels the short-booking quote provisional where eligibility is incomplete. Acceptance is not final price approval. Registration selects a server-priced immutable revision of the pinned package; learner explicitly confirms changes and stage totals. Never rewrite an old snapshot or paid ledger. Legacy v2 quotes remain binding until an explicit amendment; no silent price increase or automatic decline/rebook.

**Migration/tests/unchanged:** wrap existing `learners/{id}` with schema/status references, mark old records `legacy_unverified`, never mark complete from missing data. Move DOB/address from general data before enabling new reads. Tests include bad IC dates/century, birthday and leap-day boundaries, MyKad ambiguity, passport path, postcode disagreement, old schema pinning, consent mismatch, price change after export approval, concurrent edits and sensitive read denials. Existing integer-sen 8% SST and 2–4 stage validation remain authoritative. DA stays RM3,780; base B2 RM864 inclusive; base B Full RM1,404 inclusive. Variant schedules need separate approved totals.

## 3. Automations and management-system export

**User change:** work from exception queues; review/edit/approve a batch instead of retyping. A file generated or downloaded is not proof of import into MyDiims. No public MyDiims API is assumed.

Ranks are qualitative planning estimates, not measured savings. Save before/after task times during pilot. H = high, M = medium, L = low risk/time saving.

| Priority | Automation | Time saved / risk | Pilot versus later; safety rule |
| --- | --- | --- | --- |
| 1 | Learner self-registration | H / H | Pilot core; accepted owner-only submission, schemas and audited review |
| 2 | Validation and derivation | H / H | Pilot bounded validators; ambiguous IC/age/sex marker → review, never guessed |
| 3 | Ready-to-export queue + delta batch | H / H | Pilot only with vendor-confirmed mapping; manual file transfer and acknowledgment |
| 4 | Server price/approved stages | H / H | Pilot calculation and final confirmation; due-date offsets only if approved, otherwise null |
| 5 | Duplicate detection | H / H | Pilot school-scoped warning/review, no auto-merge/reject; phone sharing is common |
| 6 | Registration/payment → next intake | H / H | Pilot capacity-safe assignment with waitlist; no invented intake/capacity |
| 7 | New-booking and payment-due email | M / M | Pilot minimal outbox; approved recipient/notice; no raw identity; registration instructions precede payment demand |
| 8 | Verified milestone → next stage | M / H | Pilot explicit evidence-backed transitions and exceptions; no promotion by clock |
| 9 | Daily office digest | M / L–M | After go-live unless core gate passes early; counts and authenticated links, not learner details |
| 10 | Instructor suggestion | M / M | After go-live algorithm; pilot manual nomination/filter by class with human confirmation |
| 11 | LDL/test warnings | M / H | Pilot basic warnings from verified dates; no automatic test eligibility certification; full rules later |
| 12 | Overdue reminders | M / H | After go-live pending deadlines/grace/disputes policy; never infer overdue from null dueAt |
| 13 | Automatic due dates/escalations | M / H | Only approved trigger+offset version; otherwise office confirms explicit date. Automatic voiding stays out |

**Duplicate model:** per-school HMAC fingerprints of normalized IC/passport and phone, using managed server key and version, no raw SHA256 for low-entropy identity. Transactional uniqueness guard/flag for exact identity; shared phone is a soft signal. No cross-school search, notification or equality oracle. A dual-member admin must explicitly switch; organizationId does not enable search. Resolve by reviewed linkage or separate genuine learner, never merge financial history automatically. Retention of fingerprints follows the underlying record.

**Data/API:** add `automationPolicies/{version}`, `registrationEvents`, `duplicateReviews`, `exportBatches`, `exportReceipts` and per-record `lastExportedRevision/hash`, `changedSinceExport`, `lastVendorAcknowledgedRevision`. Commands: `export.preview`, `export.approve`, `export.generate`, `export.download`, `export.acknowledge`, `export.retry`; `GET /api/portal/schools/:id/export-queue`; POST sibling endpoints. Adapter interface `validateMapping`, `serializeRows`, `generateArtifact`, `acknowledgeResult`; later `sendApi` with vendor-supported idempotency and acknowledgments.

**Batch flow:** select same-school ready records → show mapping/missing warnings and masked preview → edit via registration commands → server freezes approved record revisions/schema/mapping/field selection → authorized approval → generate private artifact → authorized download → office imports with vendor tool → record row-level acknowledgment/errors. Revision mismatch during generation invalidates approval; no mixed stale/new values. Separate states `review`, `approved`, `generating`, `generated`, `downloaded`, `acknowledged`, `partial_failure`, `failed`. UI “Exported” means acknowledged; downloaded shows “Awaiting import confirmation.”

**Delta export:** candidate rows have a canonical hash of exported fields different from last acknowledged payload; batch uses stable vendor external IDs and row revision. Re-export changes only when vendor supports update/upsert. If vendor supports insert-only, queue changes for manual reconciliation rather than duplicate insert. No per-field patches unless the template supports them. Same approved batch retry yields the same artifact/hash; vendor API timeouts become “delivery uncertain,” not blind resends. Track per-row acknowledgment so successful rows are not replayed with failures.

**Security/export redaction:** operational CSV defaults to no identity, DOB, full address, licence numbers or images. A MyDiims registration adapter may include only explicitly approved required columns with sensitive-export permission, fresh auth, recorded purpose and audit. No image export in pilot. Masks are UI only: never substitute masked identifiers into a purported import file. If mandatory columns are withheld, block the import export and offer a clearly named redacted operational report. Excel-compatible UTF-8/BOM, quoting, embedded newline handling and formula-prefix injection protection must be validated against the actual import parser. IDs/postcodes are text, not scientific notation; no guessing delimiter/header/date order. Export artifact encrypted/private, short-lived download and deletion TTL (proposal: 24h, subject to legal/ops approval), no email attachment or public URL.

**Migration/tests/unchanged:** no existing exporter to migrate; use the week-2 learner records as unverified inputs, not a template contract. Preserve server commands/outbox and payment histories. Tests: golden vendor-approved CSV, Unicode, quotes/newlines/formula cells, leading zero, duplicate batch approval, edit-during-generate, revocation during download, missing mapping, cross-school rows, partial acknowledgment, delta retry, fingerprint rotation and shared-phone false positives. Manual receipt/instructor acceptance stay separate; no gateway/API connector fabricated.

## 4. Remove campuses; one operation = one school

**User change/screens:** replace “Metro campus” selectors with two independent schools, `metro-subang` and `metro-puchong`. Header switcher lists only active memberships, clears all loaded records/filters/pending drafts and reauthorizes requests. No combined brand view. A staff member can hold different roles at each school; two separate memberships, not two identities or global admin.

**Model/commands:** `schools/{schoolId}` owns location, profile and timezone; optional organizationId is grouping metadata only. `schools/{schoolId}/memberships/{uid}` is the authoritative scoped membership; `users/{uid}/schoolMemberships/{schoolId}` is a safe discoverability projection. Claims identify user/session version, not the active tenant. Proposed school-scoped routes require the selected schoolId and reload current membership; never trust a browser header alone. Invitation/revocation/claim reconciliation become school-specific, with school role version and per-school last-admin protection. Revoking Subang does not revoke Puchong unless the whole account is disabled.

| Current dependency | Replacement and breakage |
| --- | --- |
| campuses collection, campus setup/nav | Location fields in school profile; remove live campus route only after migration |
| hours/closures, vehicles, availability campusId | School-owned records; IDs remapped where collisions exist. Dual-school instructor scheduling needs global private collision guard later; until implemented, shared instructors require a manual cross-school calendar check and cannot use automatic booking |
| packages/version IDs prefixed campus | New school-scoped immutable versions with explicit old→new mapping, same price/stages; no destructive rename of snapshots |
| bookings/enrolments/learners/events | New v3 records have schoolId only. History keeps its historical ownership and legacy provenance in a restricted migration manifest, not an active campus dependency |
| KPP01 classes/seat IDs | School-owned intakes and seats; transactional reconciliation of occupancy and held offers |
| public listings/search/book request | Two listings; website routing/package references must switch with server v3, not before |
| StaffContext, session API, rules and invitations | Single-school claims/membership assertions break. Update together; clear state on switch and retest every API/direct read |
| inbox filters/export/analytics/outbox | Partition by new school; reroute future recipients only after confirmation. Old outbox must not deliver twice |
| importer and fixtures | Plan splits source JSON into two school documents, packages/hours/intakes separately; preserve B→BFULL mapping and nulls. No edit to metro-setup.json in this planning session |

**Migration sequence:** inventory non-secret counts/schema/ownership under later authorization → freeze affected writes/worker → explicit `(oldSchoolId,campusId)→newSchoolId` manifest → create schools/memberships and schema versions → dry-run mapping all references → migrate active operational projections with deterministic migration IDs and receipts → reconcile counts, school totals, quote hashes, class seats, active guards, contacts and outbox → validate both website routes → switch feature flag and reject v2 new writes → resume. Historical events/snapshots remain append-only; a school-scoped legacy adapter uses the approved mapping without exposing sibling records. Unknown campus/ambiguous staff membership is quarantined, never assigned to both by default.

Keep global `activeBookings/{uid}` protection during pilot to avoid weakening duplicate prevention; decide later if genuine parallel enrolments across schools are allowed. If desired, use an explicit approved rule rather than accidentally changing scope with the tenant migration.

**Tests/unchanged:** same UID with admin in one school/instructor in the other; stale tab requests after switch; missing/deactivated membership; arbitrary school ID; last admin in each; migration replay and rollback; booked/held seats; export/history ownership; old new website mismatch. Rollback pauses writes and restores compatible readers from the manifest; never blindly restore a whole backup over new receipts. Firebase Auth accounts, pricing arithmetic, restricted-data boundaries and idempotency remain.

## 5. Analytics overview — plan only

Admin-only daily projections; this dashboard moves after go-live. The mock shows the intended mature state, not available measurements. Default time zone Asia/Kuala_Lumpur. Date interval [local start midnight, day-after-end midnight); compare equal immediately preceding days. Percent delta `(current-prior)/abs(prior)*100`; prior zero → “New”/“—”, never infinite growth. Rate differences display percentage points. No IC, contact data or small-group identity drillthrough in aggregates. “Source” means booking acquisition source, not event actor origin.

| Metric | Exact definition | Source/evidence in weeks 1–2 |
| --- | --- | --- |
| Booking requests | Distinct bookingId with first requestedAt inside interval, excluding marked test/migration-only rows | Booking/events present; formal test/provenance flag to add |
| Acceptance rate | For requests created in interval, count accepted as of displayed watermark / all requests in that cohort; pending included in denominator and shown separately | Events + acceptedAt present; aggregate/cohort job missing |
| Enrolled | Distinct enrolmentId whose first stage first became fully paid in interval; reversals show adjusted eligibility separately | No payment ledger writer/firstPaidAt yet |
| Revenue collected | Sum receipt amounts less recorded reversals by occurredAt in interval, inclusive MYR; exclude unapplied cash from allocated revenue and show separately | paymentFact contract only, not persisted ledger |
| Outstanding balance | End-of-day sum max(0,dueSen-receivedSen) for currently due stages, net adjustments; future not-due stages excluded | First-stage balances exist; payment-adjusted balances/daily snapshots missing |
| Average response | Mean first acceptedAt/declinedAt minus requestedAt for requests receiving a first terminal decision inside interval; offers do not stop clock | Decision timestamps/history present; aggregation missing |
| Active students | At interval end, registered+stage1-paid enrolments not completed/cancelled; count by enrolment, not person | No paid projection; legacy active is not equivalent |
| By stage | Active enrolments by canonical current pipeline stage at interval end; unplaced/missing evidence bucket | Pipeline/milestone events not yet delivered |
| By class/package | Active enrolments grouped by immutable licenceClass/packageVersionId snapshot | Snapshot present, active denominator missing |
| By source | Request cohort count by server-accepted acquisition source; unknown/unattributed explicit | Server sets driveje_website only; no campaign attribution yet |
| Decline/loss reasons | Terminal declined/cancelled counts by first effective fixed reason in interval; distinguish decline from later cancellation, no inferred “lost” timer | Decline codes present; cancellation/expiry events absent |
| KPP01 intake fill | Confirmed eligible seat count / approved capacity per upcoming intake; held seats shown separately, not enrolled | Class capacity/held/accepted seats present under old pre-payment semantics; paid intake meaning requires migration |
| Upcoming lessons/tests | Scheduled non-cancelled records in next 7 or 14 local days, grouped type/day; today counted only from now | New lesson scheduler and test schedule not delivered; legacy records excluded unless explicitly adapted |
| Payments due | Unsettled stage balances with approved dueAt in next 7/14 days; null dueAt shown “Date unconfirmed,” not overdue | Balances yes; deadlines not implemented/approved |
| Review rating | Mean published DriveJe review stars and count for reviews created in interval; Google rating shown separately with provenance/date | Existing reviews exist; no daily aggregate. Never combine Google snapshot and DriveJe reviews |
| Website funnel | Unique consented flowId reaching listing_view → booking_started → booking_submitted → accepted → stage1_paid; fixed cohort/window, watermark and consent coverage shown | No top-of-funnel events; server booking/acceptance available; paid missing |

**Aldo event contract:** `school_listing_viewed` (schoolId), `package_viewed` (schoolId,packageVersionId), `booking_started` (schoolId,packageVersionId), optional bounded `booking_validation_failed` (field category/error code only). Common fields: eventId, eventVersion, occurredAtClient, receivedAtServer, consentVersion, short-lived pseudonymous flowId/sessionId, sanitized source/medium/campaign allowlist. No full URLs/query strings, input text, IC, address, DOB, phone or email. `booking_submitted`, `booking_accepted`, `stage1_paid` are authoritative server facts, not browser-reported conversions. Link flowId to booking only under approved analytics consent/retention; dedupe bots/replays and bound timestamps. No registration-field tracking or session replay. Until policy confirmed, do not collect those website events.

**Data/API:** `schoolDailyMetrics/{schoolId_date}` plus daily cohort/stage snapshots and bounded upcoming projections. Event processor dedupes by eventId and projectionVersion; replay/correction/reversal rebuilds affected dates with an audit/reconciliation watermark. Read at most a bounded date range of projections; precompute package/source counts, never scan bookings/identity on load. `GET /api/portal/schools/:id/analytics?from&to&compare` verifies admin and range. Display freshness and incomplete instrumentation, zero versus missing distinctly.

**Migration/tests/unchanged:** backfill only facts proven by v2 history with origin flag; no fabricated page views, payment dates or milestones. Test timezone/DST-independent local boundaries, late events, zero comparison, reversal, deterministic rebuild, no double counts, cohort denominator, period-end snapshots and cross-school denial. Preserve raw audit/event truth; analytics never drives payment or eligibility decisions.

## 6. Licence-stage pipeline and weekly intakes

**Correct terminology:** proposed board: Registered/awaiting allocation → KPP01 theory → Computer theory test (Ujian Bahagian I/KPP01 test) → LDL issued → Practical KPP02 (circuit) → Practical KPP03 (road) → QTI/pre-test → JPJ practical test → PDL issued. Retake is a repeat attempt/exception lane linked to the failed stage, not a licence. The prompt’s computer-test KPP02 label is not used. Official [JPJ KPP Gabungan FAQ](https://www.jpj.gov.my/wp-content/uploads/2025/10/FAQ-KPP-GABUNGAN-NEW.pdf) distinguishes practical KPP02/KPP03 and theory requirements; [JPJ practical terminology](https://www.jpj.gov.my/documents/portlet_file_entry/35811/FAQ.pdf/56415906-7a4b-e3c5-7c0b-653be44d6e27?download=true&status=0) identifies circuit/road. Exact hours, exemptions, QTI policy and evidence per licence/learner cohort remain **TO_CONFIRM** with current handouts. Existing code’s milestone labels lack a full LDL stage and must not be treated as regulatory verification.

**User change:** office sees a board by stage/class and an intake list by week. For a registered, verified and stage1-paid learner requiring theory, the system assigns the next eligible published intake; office can move it with reason, review conflicts and record milestone evidence. Learners with verified KPP exemptions bypass the intake only through a recorded exemption transition. No class repeated simply because another licence was purchased.

**Model:** `pipelineDefinitions/{version}` with stage IDs, evidence/eligibility requirements and allowed transitions; `enrolments.pipelineVersion/currentStage/stageRevision`; immutable `milestoneEvents` with result/date/evidenceReference/actor/correctionOf; `schools/{id}/intakes/{id}` with start/end/capacity/status/revision; `intakeSeats/{enrolmentId}`; `intakeAllocationJobs` and school-scoped bounded queue cursor. Store registration, payment and teaching stage separately; a move cannot manufacture a receipt or exam pass.

**Commands/API:** `pipeline.recordMilestone`, `pipeline.correctMilestone`, `pipeline.move` (fixed reason + evidence + revision); `intake.generate`, `intake.allocateNext`, `intake.move`, `intake.cancelPlacement`; school-scoped POST routes. A verified milestone atomically advances only the next permitted stage; correction recomputes downstream eligibility and flags already scheduled lessons for review, not deleting history. Manual stage move cannot bypass lawful prerequisite gates; use explicit documented exemption evidence.

**Allocation concurrency:** registration/payment transaction emits deterministic eligibility-changed intent. Allocator rechecks registration, quote/payment, school, exemption and current assignment in a transaction; reads a deterministic per-enrolment allocation guard and a bounded ordered candidate intake set. Serialize competing allocators via school queue/version guard; every capacity mutation checks intake revision and deterministic seat ID. Try earliest open, compatible intake, then next week; if none within published horizon, put learner in a visible waitlist/configuration queue. Never invent a class or exceed capacity. Move reads both intakes and updates seat counts/assignment atomically; old seat stays if destination is full. Repeat payment/worker events do not allocate another seat. Reversal marks eligibility blocked and queues office resolution; no automatic release without approved policy.

**Replacement of week 2:** keep capacity counters, deterministic generation, same-school checks and transfer tests. Migrate `classes` into `intakes` with mapping; distinguish existing held offers, accepted-before-payment seats and truly paid/registered learners. Do not auto-enrol held offers; mark reconciliation queue and notify office. `classOffers` currently mixes booking acceptance, payment due and seat confirmation; retire that mutation contract for v3. “Offer another class” becomes “Propose/move to another intake”: before eligibility it is a preference, not a seat; after eligibility it is an audited move with learner notice/confirmation if Metro requires it. Keep a read-only display for old pending offer records until explicitly resolved.

**Tests/unchanged:** final-seat race, two simultaneous allocation jobs for one learner, retry after crash, full next week, no future intake, inactive school, duplicate milestone, pass→corrected fail, exemption, reversal, move race and unauthorized instructor stage advance. Instructor can propose teaching evidence later; office controls regulatory milestones in pilot. Existing lesson scheduling safety gates remain required for any later calendar release.

## 7. Settings as actionable cards

**User change:** nine cards: school profile; packages/prices; payment stages; registration fields; staff; vehicles; hours/closures; export; notification routing. Each has a one-line task, status, missing count and primary action. Header shows setup progress and blocking items; school switcher never combines schools.

**Model/commands/API:** versioned requirement catalogue and `schoolSetupReadiness/{schoolId}` projection computed from authoritative settings, schema/adapter publication and membership. `GET /api/portal/schools/:id/setup-readiness`; existing setup commands emit invalidation intent; no client-written completion flag. Progress = completed applicable required checks / applicable required checks. Separate “not started” (no config), “needs answer” (draft/missing), “complete” (valid/published where required). Optional features do not penalize core readiness; unexplained null is never a completed check.

**Screens/migration:** replace link list and original-import-only missing checklist with cards based on current records; retain the original source-form checklist under an import-history disclosure. No campus card. Registration/external adapter cards do not claim complete until approved versions exist. Routes link to real screens only when shipped; mocks clearly label future screens.

**Tests/unchanged:** completing an answer changes count once; editing/revoking config can reduce readiness; import duplicates do not inflate denominator; unavailable data shows unknown instead of 100%; school switch and deactivation clear readiness. Preserve null/TO_CONFIRM treatment and confirmed Metro values.

## Revised week 3–4 delivery order — ten lines

1. **23 Nov:** freeze v3 contracts; confirm school split, vendor sample, privacy notice and mandatory fields; these are release blockers.
2. **23–24 Nov:** multi-school memberships and no-campus migration tooling/fixtures; prove tenant isolation and rollback before feature work depends on it.
3. **24–25 Nov:** acceptance-triggered versioned self-registration, restricted APIs, audit, validation and office completeness/edit review.
4. **25–26 Nov:** immutable price confirmation, manual payment ledger/allocation and receipt outbox; handle pre-registration cash as unapplied exceptions.
5. **26 Nov:** export review/approval/delta adapter using vendor-approved sample; if no template, do not label any generic CSV “MyDiims import”.
6. **27 Nov:** paid+registered next-intake assignment, capacity/move races and minimal evidence-driven pipeline; manual instructor nomination only.
7. **30 Nov:** end-to-end reconciliation/UAT, redaction and access tests; approved localhost staging/index checks only after separate permission.
8. **1 Dec:** minimal booking/registration/payment email worker, retries and basic verified-date warnings; real provider setup only with explicit release approval.
9. **2–3 Dec:** feature freeze, Metro/vendor import round-trip, mobile/accessibility/BM checks, rollback rehearsal and security fixes; no new scope.
10. **4 Dec:** conditional registration→review→manual payment→approved file pilot, owner go/no-go; confirm live branch with Aldo/Gerald first and separately approve each deployment.

This date is a **conditional narrowed pilot**, not a guarantee that the original calendar plus all new automation fits. Assumption: parallel ownership by website engineer (Aldo), portal/backend engineer and designer/QA, with Metro/vendor answers by 23 Nov. If staffing or required privacy/template inputs are absent, reduce to non-sensitive registration review/manual handoff with owner approval or defer launch; do not bypass controls to meet the date. No MyDiims-compatible export claim without an approved template and successful import test.

**Explicitly after go-live:** production analytics dashboard/website tracking, daily digest, automatic overdue/void timers, algorithmic instructor suggestions, full lesson scheduler/Today (old 4.2–4.5), advanced milestone/logbook/retake automation, vendor API connector, document images, cross-school organization analytics and shared-resource automatic scheduling. Instructor Today is a future-state design reference. Existing payment receipt and booking notifications stay in the narrowed pilot; assignment workflow remains manual until the deferred module is safe. Thus the original week-4 scheduling promise is deliberately changed, not silently claimed delivered.

Release retains stop-and-ask for actual website production branch/SHA, each staging rules/index deployment and each production change. Keep the existing same-day temporary operator-key rule (create go-live day, revoke/delete same day even on failure; outside repo); this plan does not run those actions. No real Firebase or credentials were accessed for this revision.

## Verification references and unanswered policy

Checked 11 Nov 2026: [JPJ current KPP Gabungan FAQ](https://www.jpj.gov.my/wp-content/uploads/2025/10/FAQ-KPP-GABUNGAN-NEW.pdf), [JPJ terminology reference](https://www.jpj.gov.my/documents/portlet_file_entry/35811/FAQ.pdf/56415906-7a4b-e3c5-7c0b-653be44d6e27?download=true&status=0), [JPDP principles](https://www.pdp.gov.my/en/principles-of-personal-data-protection/). These support limited terminology/age/privacy statements; they do not establish a MyDiims import contract, validate an IC holder, or constitute legal sign-off. Source conflicts about training hours are not resolved by guessing: ask Metro for the applicable current handout. See the owner-grouped revision-2 questions in [open-questions.md](open-questions.md).
