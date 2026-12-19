# Decisions and remaining questions

## Revision 2 — 11 November 2026: owners and release blockers

The historical answers below are retained. [Revision 2](revision-2.md) and proposed ADR-008–011 change campus and identity timing assumptions; no feature change or deployment is authorized by these notes.

### Metro
- **Blocker:** approve Subang and Puchong as separate school operations; identify staff memberships, administrator and export approver for each. Which instructors work across both?
- **Blocker:** provide every management-system registration field, requiredness, evidence and corrected sample (fictional/redacted), plus current KPP handouts/exemption rules. Confirm test-centre details and school identifiers.
- **Blocker:** approve full registration after acceptance, before first-stage allocation; how is money received early recorded/reconciled? May a registration be exported before first payment?
- Confirm package/variant stage amounts, triggers, due-date offsets, partial/excess/refund handling, price-change consent and disputed payments. Until then, no guessed due dates or overdue automation.
- Confirm weekly intake capacity, availability preference/cutoff, seat release, overflow/waitlist and manual move/notification policies; no automatic 24-hour expiry assumed.
- Provide fleet/roster/lesson length/holiday rules, office/PIC recipients and an authorized data-correction process. Is the IC sex marker actually required by the management system?

### MyDiims vendor
- **Blocker:** supply the supported CSV/Excel import template, field dictionary/order, encoding/delimiter, date formats, leading-zero rules, allowed enums and version/change policy; validate a synthetic round-trip.
- **Blocker:** identify stable external ID, insert/update/upsert and duplicate semantics; does it accept changed rows and return per-row acknowledgments/errors? How are corrections and deletions reconciled?
- Which identity/address/licence columns are genuinely required? Can images be excluded? Who controls school separation and the receiving user account?
- Is there a supported partner API, sandbox, authentication model, rate limit and idempotency contract? Do not infer absence/presence from public search.

### Aldo/Gerald — website
- **Blocker:** confirm actual www.driveje.com deployment branch/SHA before go-live and name the owner for simultaneous v3 website/portal cutover and rollback.
- Own the short request, acceptance task link, mobile versioned registration/correction form, final quote confirmation and two-school listings. What is the delivery capacity by 25 November?
- Agree ID-token/App Check monitoring, origin/rate-limit handling, schema negotiation and old-client failure UX; remove sensitive fields from legacy general profile paths before restricted collection.
- Agree consented listing/package/start events, flow IDs and server conversion correlation; no PII/full URLs/form-field tracking. Analytics tracking remains after go-live.

### Lawyer/privacy adviser
- **Blocker:** approve collection purpose/timing, mandatory versus optional fields, notice/consent and minors/guardian process, controller/processor roles and vendor disclosure basis.
- Approve retention schedules by accepted-unpaid/active/financial/export categories, review/hold/deletion rules, fingerprints and handling of access/correction requests. No duration is currently confirmed.
- Review IC-derived DOB/age/sex marker and citizenship/MyKad assumptions; distinguish high-risk restricted identity from statutory sensitive-data categories; are images ever necessary?
- Confirm Singapore/cross-border processors, contractual safeguards, DPO/registration and breach-response obligations, download controls and employee access auditing.

### Harresh
- **Blocker:** approve the narrowed 4 December pilot and explicitly defer production analytics, full calendar/Instructor Today, algorithmic suggestions, automatic overdue timers and vendor API until after go-live.
- Confirm engineering/QA ownership and capacity, Metro/vendor answer deadline (proposed 23 Nov), data migration operator and support owner. If gates fail, choose a narrower non-sensitive review pilot or delay.
- Approve provisional export artifact lifetime and rate-limit budgets after tests; identify who approves restricted exports and high-risk overrides.
- Retain separate approval for every staging/production action and the same-day temporary operator-key creation/revocation rule. Do not share any keys in the design handoff.

---
Confirmed by the owner's 8 November planner corrections:
- Numbered stories are now [docs/product/stories.md](../product/stories.md). 5.8 exports are week 3, 3.9 booking email, 3.5 walk-ins excluded.
- Staging is driveje-school-portal; both apps run on localhost until go-live week. Every staging rules/index deployment requires a fresh yes.
- Future portal hosting is Vercel at portal.driveje.com, configured only in go-live week.
- Pilot fee is zero; learners pay Metro's price plus 8% SST. Future 10% markup requires a versioned policy after pilot.
- IC/passport entry and viewing are limited to authorized Metro school admins. Default exports exclude them; explicit inclusion is audited. No photos.
- App Check monitors only. Outbox/email testing uses emulators and a fake sender before go-live.
- The owner uses a same-day temporary production operator key outside the repo and revokes it in console after use.

Still needed:
1. Owner and Gerald: confirm website Vercel production branch and SHA before any go-live step. Provisional website-demo-launch ede7f1f remains TO CONFIRM; geraldo shares the same code.
2. Metro (Q3): stage amounts/triggers, partial/excess payment handling and approved receipt procedure. Tasks say Needs Metro's answer.
3. Metro (Q4): per-class/campus PIC or office fallback, staff and vehicle roster, KPP01 capacity, lesson duration, availability, holiday hours and relevant test-day details. Tasks say Needs Metro's answer.
4. Metro (Q6): manual expiry/void policy and responsible office person. No automatic 24h/24h/48h timer is included. Tasks say Needs Metro's answer.
5. Owner: approve go-live provider/billing spend and identify DNS administrator and support owner.
6. Legal adviser: lawful basis, notice, consent/guardian needs, retention by data category, erasure/legal holds, finance obligations and cross-border processor terms. Retention durations remain undecided.
7. Scope dependency to confirm during implementation: 4.3 needs current LDL and remaining-hours evidence although full 5.1/5.3 workflows are deferred. Provide only the minimal office verification needed, with Metro's approved policy. Full identity-capture story 3.4 is outside the pilot list; the admin-only boundary applies to any identity data present or explicitly captured, and does not authorize a learner self-service identity screen.
Story 4.1's "exactly one request per payment" requires the idempotency tests to distinguish a repeated receipt from a genuinely new assignment/stage. Preserve one active assignment and never silently auto-accept a learner. Confirm whether later stage payments need a fresh instructor decision before broadening the initial-assignment workflow.

