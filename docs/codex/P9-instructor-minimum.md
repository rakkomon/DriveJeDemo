# P9: Instructor minimum for go-live: assignment, My learners, can't-teach reasons (branch `feat/instructor-min`)

> Paste the Guardrails block from 00-README first. Stories 4.1 and 4.4, plus INS-02. No calendar, no lessons. Everything sits behind `INSTRUCTOR_WORKSPACE=true` (default `false`), so it can ship switched off.

## Data
- `instructorAssignments/{enrolmentId}`: `{schoolId, enrolmentId, learnerUid, instructorUid, status: 'offered'|'accepted'|'declined'|'withdrawn', declineReason, revision, offeredAt, decidedAt}`.
  - One current assignment per enrolment. History goes in `auditLog`.
- Add a `summary.instructorUid` and `summary.assignmentStatus` mirror on the enrolment, if P8's summary map exists. Otherwise skip it.
- Rules: no client access. Add the indexes for `(schoolId, instructorUid, status)`.

## Commands (new file `lib/server/commands/instructors.js`, same pattern as `payments.js`)
- `assignInstructor({db, actor, payload:{id, instructorUid}, idempotencyKey, now})`. Admin only.
  - The instructor must be an active staff member of the same school, with role `instructor`.
  - The enrolment must be operational and in this school.
  - Replacing an existing assignment marks the old one `withdrawn`.
  - Writes an audit entry and an outbox event `instructor.assigned`. Email sending can stay pending.
- `decideAssignment({db, actor, payload:{id, action:'accept'|'decline', reasonCode}})`. Instructor only, and only for their own `offered` assignment.
  - Decline reasons are a fixed list: `fully_booked`, `wrong_licence_class`, `location`, `other`.
  - A decline returns the learner to the admin's unassigned list.
- `myLearners({db, actor})`. Instructor only, read-only transaction. It returns their **accepted** learners with:
  - name, licence class, current stage, KPP01 class date
  - hours done against the JPJ minimum (from the existing hours records)
  - learner phone, for contact
  - `canTeach: {ok, reasons[]}`
- **Never** include amounts, the IC, date of birth, address or ledger data. Add a serializer allow-list test that fails if any other field appears.
- `canTeach` is a pure function in `lib/app/canTeach.js` with reasons:
  - `paymentOutstanding`: the stage needed for the learner's current training step is unpaid. Use the stage triggers from the frozen quote; if unknown, use "stage 1 unpaid".
  - `registrationNotVerified`
  - `ldlMissing`: KPP02 or later with no LDL recorded
  - `ldlExpired`: past `ldlExpiry`
  - `retakePending`

  The messages are EN and BM, and never show amounts.

## Routes and screens
- `POST /api/portal/instructors`: `assign` (admin), `decide` (instructor). `GET /api/portal/instructors?view=mine` gives My learners; `GET ?view=unassigned` (admin) lists accepted and paid learners without an accepted assignment.
- **Admin:**
  - an \"Instructor\" field with a picker of active instructors on the learner record (`components/portal/RegistrationWorkspace.js`, or wherever the learner detail lives)
  - an \"Unassigned\" filter on Learners
- **Instructor:**
  - turn on `myLearners` in `lib/portal/staffNavigation.js` (it currently says `false`)
  - a phone-first list using `ui.js` components: Accept and Decline on offered learners; a reason chip when `canTeach.ok` is false
  - the existing \"Today\" placeholder copy points to My learners
- EN and BM copy in `staffCopy.js`. With the switch off, nothing changes.

## Tests
- **Unit:** every `canTeach` reason and the boundary dates.
- **Emulator:**
  - assign, accept and decline
  - only the assigned instructor can decide
  - an instructor from another school is refused
  - a deactivated instructor loses My learners immediately
  - the allow-list for money and IC fields
  - idempotency
- **Rules:** no client reads of `instructorAssignments`.
- Extend the P7 scenario: assign 5 learners to Hafiz (3 accepted, 1 offered, 1 declined).

## Done when
All suites and `portal:build` pass, and with `INSTRUCTOR_WORKSPACE=true` the demo shows Hafiz's list on a 390px viewport. Report at `docs/portal/checkpoint-instructor-min.md`.
