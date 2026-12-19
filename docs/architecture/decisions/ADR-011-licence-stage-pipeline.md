# ADR-011 — Evidence-driven stages and capacity-safe intakes
Status: proposed, 11 November 2026. Replaces the live v2 class-offer mutation semantics only after migration.

Decision: separate registration, payment, intake assignment and licensing progress. Registered/paid eligible learners requiring theory enter the next published intake; full intake overflows to the next eligible week, or waitlist if none exists. Never invent capacity/dates or allocate twice. Preserve manual office override with reason/evidence, not unrestricted stage dragging.

Terminology: KPP01 theory → computer theory test → LDL → KPP02 circuit → KPP03 road → QTI/pre-test → JPJ practical → PDL; retake attaches to the failed stage. Computer test is not KPP02. Confirm applicable hours, exemptions and evidence with current Metro/JPJ handouts. Existing holders may have verified theory exemptions; no forced duplicate course.

Model: pinned pipeline definition, append-only milestone events, currentStage/stageRevision, school intakes, deterministic learner seat, allocation job/guard. Worker rechecks registration/payment/quote/eligibility and atomically reserves earliest available capacity with concurrency guards. Move releases old/reserves new together; failure retains old seat.

Week-2 reuse: class generation/counters/transfer guards and tests. Retire coupling of offer acceptance to booking acceptance/payment due. Convert held or pre-payment accepted seats to an explicit reconciliation queue; do not silently promote them to paid placement. Old pending offers remain read-only until manually resolved. New “move intake” is a placement action; prior to eligibility it records preference only.

Milestone correction appends a correcting event and blocks affected eligibility pending review; no history deletion or implied test pass. Instructor nominations remain office-confirmed; full scheduler and advanced teaching automation move after the narrowed 4 December launch.

Acceptance: final-seat contention, duplicate worker/payment event, registration loss, no future intake, exemption, inactive school, concurrent moves, evidence correction, reversal and school-boundary tests.

Unchanged: zero fee/8% SST, immutable money facts, role boundaries, manual policy deadlines until confirmed. See [revision 2](../revision-2.md#6-licence-stage-pipeline-and-weekly-intakes).

