# Data model and scheduling
School-owned documents carry schoolId and schemaVersion. Timestamps are UTC; display Asia/Kuala_Lumpur. Auth identities and active-booking guards are intentional global exceptions. Canonical licence classes are D, DA, B2, BFULL; explicitly map Metro B to BFULL.
| Path | Core fields | Writer and visibility |
| --- | --- | --- |
| schools/{id} | public name, listed, public package references | school.publish; safe public directory |
| schools/{id}/settings/private | office contacts, per-class PIC, operations | school.configure; office only |
| schools/{id}/campuses/{id} | hours, closures, timezone, revision | campus command; own staff |
| schools/{id}/packageVersions/{id} | packageId,version,licenceClass,baseSen,sstBasisPoints=800,variants,pricingPolicy,serviceFeeSen=0,stages,published | package.publish; published safe views |
| bookings/{id} | learnerUid,campusId,enrolmentId,packageVersionId,source,status,statusChangedAt,declineReasonCode,responseDueAt? | booking commands; learner and own office |
| learners/{id} | learnerUid,name,phone,schoolId,campusId,licenceClass,hasMyKad,licencesHeld,pickup,language | learner commands; learner and office |
| learners/{id}/restricted/identity | documentType,documentNumber,verifiedAt,collectedAt | Metro schoolAdmin only after payment if capture is approved; restricted audited API |
| enrolments/{id} | bookingId,learnerUid,quote snapshot,status,milestones,assignmentVersion | commands; learner and office |
| paymentLedger/{id} | enrolmentId,stageId,amountSen,currency,kind,method,reference,reversesId,actorUid,recordedAt | append-only payment commands; learner and office |
| enrolments/{id}/stageBalances/{id} | dueSen,receivedSen,eligible,revision | derived by payment transaction |
| assignments/{id} | enrolmentId,instructorUid,version,status,requestedAt,decidedAt,reasonCode | assignment commands; office and nominee |
| instructorLearners/{id} | enrolmentId,instructorUid,name,licenceClass,prerequisites,eligibility | safe command projection; current assigned instructor |
| lessons/{id} | enrolmentId,campusId,instructorUid,vehicleId,type,startsAt,endsAt,status,revision | lesson commands; scoped learner/staff |
| schools/{id}/vehicles/{id} | compatibility,registration,active,revision | vehicle commands; own staff |
| schools/{id}/availability/{id} | instructorUid,intervals,blocks,revision | availability commands; scoped staff |
| schools/{id}/classes/{id} | campusId,start,end,capacity,reservedCount,revision | class commands; safe published view |
| resourceCalendars/{key} | resourceType,resourceId,UTC date,reservations,revision | scheduler only |
| activeBookings/{learnerUid} | enrolmentId,schoolId,status | booking transaction only |
| commandReceipts/{hash} | actorUid,schoolId,command,requestHash,safeResult | command transaction only |
| outbox/{id} | schoolId,type,aggregateId,version,recipientRef,status,attempts,retryAt,leaseUntil | commands and worker |
| notificationInbox/{id} | schoolId,recipientUid,kind,targetId,resolvedAt | commands; scoped recipient |
| notificationReceipts/{id} | recipientUid,notificationId,readAt | read-receipt command; recipient |
Reuse staff, memberships, invites, inviteIndexes, authOperations, auditLog and lessonLogs. Split private office details from publicly readable school documents. No amounts or identity numbers in instructor-readable lessons, projections, logs or notifications. Audit diffs use safe allowlists.
Commands take {db,actor,payload,now}; routes authenticate, validate and map safe errors. Re-read membership and relevant resources in the transaction. Complete reads before writes. External calls never execute inside transaction callbacks.
Scheduling guards use a document per resource per UTC day for instructor, vehicle and learner. A transaction reads all touched calendar days plus eligibility and configuration revisions. Reject overlap where existingStart < proposedEnd AND proposedStart < existingEnd. Verify paid stage, accepted assignment, LDL/milestones, remaining module minutes, vehicle compatibility, campus hours, closures and blocks. The transaction reads and reserves enrolment/module minutes as well as calendar slots, so parallel non-overlapping lessons cannot exceed the hour allowance. Cancel/move updates reserved minutes atomically. Minimal audited office-confirmed LDL and consumed-minute evidence supports 4.3 while full milestone/logbook features remain deferred. Needs Metro's answer for the evidence and hours policy. Write lesson and all reservations atomically. Two contenders touch the same guards; one retries and observes the winner. A query returning no lessons is insufficient concurrency protection.
Reschedule atomically releases old and reserves new intervals using expected lesson revision. Cancel removes only that lesson's reservations. Cross-midnight spans check all dates; pilot caps duration at eight hours. Changes to hours, blocks, vehicle status and instructor status update resource revisions also read by booking transactions. Existing affected lessons require explicit office resolution. Bound calendar document size; reject overlarge operations and later shard by fixed slots if measured load requires. No global reservation document.
KPP01 capacity uses a class transaction and deterministic learner-seat ID. Retries consume no additional seats; the final seat has one winner. Transfer reads both classes and moves capacity atomically. Capacity cannot be reduced below occupancy.
SQL mapping is schools, campuses, package_versions, bookings, learners, learner_identities, enrolments, payment_ledger, assignments, lessons, class_seats, command_receipts and outbox. Use school-scoped foreign keys, unique idempotency constraints and resource/time exclusion constraints. Preserve Firebase UID as external identity. Command, audit and outbox semantics remain stable.


## Pilot identity and exports
Only active authorized Metro school admins can enter/view IC/passport via the restricted API; neither instructors nor learner-facing endpoints receive these fields. Full 3.4 capture UI is deferred by the explicit pilot list. No identity photos. Story 5.8 exports are school-admin-only and omit identity by default. Explicit inclusion is authorized again at generation, records requester/scope/filters/field selection/count in audit before release, and streams a bounded CSV without persisting sensitive export files or values in logs. Identity-bearing exports require Metro school-admin authorization. Formula-leading cells, tabs/newlines, embedded quotes and Unicode names must be safely encoded for Excel. Preserve amounts as integer-source formatted decimals. No export download link may bypass membership checks.

## Analytics later
Pilot writes the facts below through existing command transactions; no dashboard, warehouse or review automation is built.
| Fact/event | Fields analytics will read |
| --- | --- |
| booking.created | eventId,schemaVersion,schoolId,campusId,bookingId,enrolmentId,source='driveje_website',occurredAt,packageVersionId,licenceClass |
| booking.statusChanged | deterministic eventId,bookingId,fromStatus,toStatus,occurredAt,actorRole,reasonCode |
| payment.recorded / reversed | entryId,enrolmentId,schoolId,stageId,occurredAt,amountSen,currency,sourceEntryId |
| assignment.requested / decided | assignmentId,version,enrolmentId,requestedAt,decidedAt,status,reasonCode |
| test.resultRecorded later | enrolmentId,schoolId,licenceClass,testType,attemptId,result,occurredAt |
| review.created | reviewId,schoolId,enrolmentId when available,rating,createdAt |
Booking history lives in append-only bookingEvents/{eventId}, written atomically with current status, with schoolId and monotonically increasing booking revision. Keep requestedAt,acceptedAt,declinedAt and firstPaidAt projections for response time/conversion; event history preserves repeated transitions. Generate event IDs from booking ID/revision so retries add nothing.
Proposed fixed decline codes are capacity_unavailable, class_unavailable, eligibility_not_met, learner_withdrew, duplicate_request and other. Reject unknown codes; optional note is bounded and access-restricted. Metro may refine the versioned vocabulary before use. No personal text enters aggregates.
Count unique bookings/enrolments, not delivery retries, and reverse payment totals from the ledger. Source distribution, request-to-paid cohorts, response intervals and decline breakdowns can be derived later. Pass rates need future result events and review analytics uses school-linked records. Existing reviews already link to school and enrolment; retain their validation. A future standalone review must still have schoolId, with optional enrolmentId validated for ownership. Do not loosen pilot review writes to add that future mode.

