# Hand-off: `feat/schedule-calendar`, demo-readiness pass (26 Nov 2026)

Branch `feat/schedule-calendar`, pushed after each part. Nothing deployed; emulator (`demo-driveje`) only. No new
dependency, no new Firestore index, no Next upgrade (the build advisory was skipped).

The first round of this branch (the Schedule calendar, class panel, waiting list and availability) is described in this
file's git history at `d44294b`. This pass added four parts:

| Part | Commit | What |
| --- | --- | --- |
| A | `Review registration: staff never see learner copy` | Staff review fixed for every accepted learner; Inbox link for requests not accepted yet |
| B | `metro-demo: dates follow the day it runs; demo opening hours` | Relative scenario dates, this/next weekend seats, fictional hours |
| C | `Automations: class placement, schedule matching and your existing timetable` | Text only, EN and BM |
| D | `Availability: hide windows under 2 hours; Schedule: "N waiting with no preference"` | The two small fixes |

## A. Review registration

**What broke.** On metro-demo, 8 of 30 learners showed the learner message "Registration is not available yet…" to
staff:

- 5 requests not yet accepted: the 4 Metro requests plus the launcher's Amir Hakim.
- 2 declined.
- 1 completed course.

The cause:

- The Learners list (and Pipeline, Export, Schedule) offers Review registration for every learner record. A learner
  record is created when the request is made.
- The server refuses a registration read for `awaitingSchool`, `declined` and `completed` enrolments.
- The staff page showed the learner's message for any failed read.

All 23 accepted learners in work did open: form, schema and request status were fine, and the page was already in staff
mode.

**Fix.**

- **Requests not yet accepted, or declined.** `readRegistration` (staff only) returns `{pending, bookingId}` instead of
  refusing. The page shows "Waiting for acceptance" (or "Request declined") with "Open the request in Inbox".
- **Inbox link.** It opens `/portal/requests?status=requested&request=<bookingId>`. The Inbox reads `?status=` and
  `?request=`, opens that tab and marks the request.
- **Completed learners.** Staff can open a completed learner's registration (read only on the server: Verify is refused,
  and the page says why in staff words).
- **Other failures.** Staff wording (EN/BM). The learner page still shows the learner message.

**Tests.**

- Component tests: pending, declined, completed, failed read (EN and BM), and the Inbox focus.
- `tests/portal/registration-review.integration.test.mjs`: the staff review opens for every accepted metro-demo learner
  (now 30), with schema fields, no learner text, and a working WhatsApp template. Requests not yet accepted return their
  Inbox request. Learners are still refused, and other schools get `notFound`.

## B. metro-demo follows today's date

- **Dates.** Everything is relative to the day it runs (Malaysia time). "This weekend" is Today's weekend: the coming one
  on a weekday, the current one on Saturday or Sunday. Classes run from six weekends back to next weekend (16 classes,
  10 seats each).
- **This weekend's Saturday: 7 of 10.** Six learners paid after last weekend's classes and were auto-placed there. The
  seventh is the learner with a reversed payment, whose seat is held for office review ("On hold" in the panel).
- **Next weekend's Saturday: 4 of 10.** Four new fictional learners paid the full package and asked for that weekend. The
  office moved them with the audited reason `learner_requested`.
- **History.** Three new fictional completed learners keep the full class six weekends ago and its overflow learner.
- **Waiting for a class: 0. Not faked.** The real rule seats every verified, stage-1-paid learner while any class ahead
  has a free seat. With 3 free seats this weekend and 6 next weekend, no one can be waiting. A learner would only wait if
  all classes ahead were full, or none were scheduled. Classes added later do not place them by themselves; the office
  runs placement.
- **Opening hours (fictional).** Mon–Fri 09:00–18:00, Sat–Sun 08:00–17:00, with a holiday policy and 60-minute lessons.
  The "Opening hours not set" notice is gone and the chips use these hours.
- **Learner times.** Every time is inside those hours. Evening slots were removed: they would be one hour, and Part D
  hides those.
- **Checked boundaries.** Saturday 09:00, Saturday 12:00, Sunday 20:00 and Monday 00:30 all give 7/10 and 4/10.

| Today card | Before | Now |
| --- | --- | --- |
| Requests waiting | 5 | 5 |
| Stage payable now | 16, RM16,551.00 | 16, RM16,551.00 |
| Weekend classes | 2 (0 of 20 seats) | 2 (7 of 20 seats) |
| Registrations submitted / unfinished | 2 / 3 | 2 / 3 |
| LDL expiring / ready for next step | 0 / 0 | 0 / 0 |

- **Payments.** "Payable now" equals Today: 16, RM16,551.00 (same rule, `payableStage`).
- **Setup progress.** Was 56% (5 of 9); now 67% (6 of 9), because Hours is complete.
- **Other totals that changed.** Requests are 37 (5 pending, 30 accepted, 2 declined) and collected is RM35,467.20.
  Outstanding is unchanged at RM41,644.80. See `docs/portal/checkpoint-metro-demo.md`.

Tests now use today's date with relative expectations:

- `metro-demo-scenario`
- `schedule`
- `today-whatsapp`
- `enrolment-summary`
- `registration-review`

`scripts/perf-measure.mjs` still uses its fixed clock (it measures speed, not dates).

## C. Automations

"Seat placement" is replaced by three rows (EN/BM):

| Row | Badge |
| --- | --- |
| Class placement | Runs automatically |
| Schedule matching | Runs automatically |
| Your existing timetable | Set up with you |

The text is as given. This is a copy and list change only.

## D. Small fixes

- `availabilityOptions` hides windows shorter than 2 hours after clipping. Exactly 2 hours is offered.
  - The booking form, Inbox chips, Schedule chips and the server check all use it.
  - A shorter window is refused (`availabilityOutsideHours`) on new bookings, and flagged orange on old ones.
- Schedule's waiting list shows "{n} waiting with no preference" (BM: "{n} menunggu tanpa pilihan masa") when anyone is
  waiting.

## Readiness check (this laptop)

| Run | Result |
| --- | --- |
| `npm test` | 100 suites, 616 tests passed (was 609) |
| `npm run test:emulator` | 116 passed, 0 failed (was 114) |
| `npm run portal:build` (emulator target) | passed on the second try (Next's security advisory again; upgrade skipped) |
| `npm run portal:local -- --prod --scenario metro-demo --smoke` | LOCAL CHECK PASSED, LOCAL EMAIL CHECK PASSED |

- **Manrope.** The known Manrope `next/font/google` error did not occur.
- **Smoke summary (26 Nov 2026).** 5 pending, 30 accepted, 2 declined. This weekend's classes are `kpp01-2026-11-28` at
  7/10 and `kpp01-2026-11-29` at 0/10. Next weekend's Saturday (`kpp01-2026-12-05`) is at 4/10.
- **Review registration.** It opens for all 30 accepted learners, checked by the emulator test.

## Left / not verified

- No manual browser walk-through of Review registration, Inbox focus, Schedule or Automations. They are covered by
  component and emulator tests and the smoke run.
- The Inbox `?request=` mark relies on the request being on the first page loaded (25 per tab). A request further down
  opens the right tab but is not marked.
- No HTTP-level test for the changed `GET /api/portal/registration` response (the command is tested).

## For you to decide

1. **Waiting learners in the demo.** Showing 2–3 waiting learners would need every class ahead to be full. That
   contradicts 7/10 and 4/10, so I left Waiting at 0. Alternatively:
   - a fuller next weekend, or
   - showing that adding classes does not place waiting learners until the office runs placement. That is a real gap
     worth fixing rather than demoing.
2. **Completed learners' Verify button.** It is shown (as requested) but refused for a completed course, with a staff
   message. Hide it instead?
3. **Still open from the first round:**
   - the unauthenticated `/api/booking-availability`
   - `feat/schedule-view` versus this branch
   - class names, instructors and vehicles not stored
   - the Next.js security advisory
