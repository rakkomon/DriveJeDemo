# DriveJe School Portal: user stories and acceptance criteria

Use these IDs as the test list for the presentation build (coding prompt v2). "Next week" = must be in the presentation build.

## School admin

| ID | As a school admin, I want to… | So that… | Done when | Next week |
| --- | --- | --- | --- | --- |
| A01 | Accept DriveJe's invite and sign in | I can run my school's portal | Invite link + email link or Google sign-in lands me on Overview for my school | Yes |
| A02 | Invite instructors by email and set their licence classes | Each instructor has their own login | Invited instructor signs in and sees only the instructor workspace | Yes |
| A03 | Deactivate an instructor | Former staff lose access | They're signed out everywhere; their learners appear in a "needs reassigning" list | Yes |
| A04 | Add, edit and retire vehicles | Lessons are booked on real cars and bikes | A retired vehicle can't be booked; past lessons keep it | Yes |
| A05 | Set school hours and open KPP01 classes with a seat limit | Learners book into real classes | Class shows seats left; can't exceed 50 | Yes |
| A06 | See booking requests and accept, decline or offer another class | Learners get a fast, clear answer | Accept makes Payment 1 due; decline needs a reason | Yes |
| A07 | Add a walk-in or phone learner | All my learners are in one place | Learner created with class, licence and main instructor | Yes |
| A08 | Assign or change a learner's main instructor | Work is shared fairly | Old instructor loses the learner; new one sees them | Yes |
| A09 | Record a payment received (amount, method, reference) | The next stage unlocks | Lessons in that stage become bookable; entry is in the audit log | Yes |
| A10 | Record milestones: mySIKAP ref, KPP01 attendance (whole class at once), theory result, LDL dates, JPJ test date and result, P licence | Everyone sees where each learner is | Each one checks the JPJ rules (e.g. test date at least one calendar month after LDL issue, before LDL expiry) | Yes |
| A11 | See every lesson on a calendar and book or move lessons for any instructor | I can cover sickness and gaps | Clashes on instructor, vehicle or learner are refused with a reason | Yes |
| A12 | See learners who need action: payment due, LDL expiring, ready for JPJ test, lessons to confirm | Nothing slips | Overview lists them with a link to act | Yes |
| A13 | Correct a lesson log, with a reason | Mistakes can be fixed without losing history | Old and new values both kept in the audit log | Later |
| A14 | Export learners, lessons and payments to Excel (CSV) | I can keep my own records | File opens in Excel; formula characters are escaped | Yes |
| A15 | Edit our school profile shown to learners on DriveJe | Learners see accurate details | Changes appear on the learner site | Later |
| A16 | Set our packages: licence class, total price, and the amount and trigger of each payment stage | Learners are charged our real prices | Stages add up to the total; a learner keeps the version they enrolled on | Yes |

## Instructor

| ID | As an instructor, I want to… | So that… | Done when | Next week |
| --- | --- | --- | --- | --- |
| I01 | Accept my invite and sign in on my phone | I don't share a login | Sign-in stays active on my phone | Yes |
| I02 | See today's lessons: learner, time, vehicle, place | I know my day at a glance | Today shows my lessons only, in order | Yes |
| I03 | See my learners and their progress against the JPJ minimum | I know what each one still needs | Progress shows confirmed minutes vs target per module | Yes |
| I04 | Schedule a lesson for my learner | I don't need to call the office | Refused, with the reason, if unpaid, LDL invalid, clash, outside school hours or over the hours left | Yes |
| I05 | Block time when I'm unavailable | I'm not booked when I'm away | Blocked time can't be booked | Yes |
| I06 | Check a learner in by QR, or manually with a reason | Attendance is recorded | Only opens 30 minutes before the lesson; manual check-in records why | Yes (QR shown, manual check-in) |
| I07 | Log actual minutes, skills covered, a rating and a note | The learner's hours are recorded honestly | Minutes can't exceed the booking; counts once confirmed | Yes |
| I08 | Mark a no-show or cancel with a reason | Missed lessons don't count | No minutes added | Yes |
| I09 | Mark a learner ready for the JPJ test | The office knows to book it | Only after QTI pass and minimum hours | Yes |
| I10 | Keep teaching notes on a learner | The next lesson picks up where we left off | Notes visible to me and the admin | Yes |
| I11 | See why I can't teach a learner, without seeing payment amounts | I can tell them what to sort out | Shows "payment outstanding" or "LDL expired", never amounts | Yes |

## Learner touchpoints (DriveJe learner app, next phase, not this build)

| ID | As a learner, I want to… | Done when |
| --- | --- | --- |
| L01 | Request a seat in a school's KPP01 class | Request appears in that school's Booking requests |
| L02 | See my booked lessons | My Schedule shows the same lessons as the portal |
| L03 | Check in by scanning the instructor's QR | Lesson shows checked in on both sides |
| L04 | Confirm or report a problem with a logged lesson | Confirmed minutes count; a reported lesson goes to the admin |
| L05 | See which payment is due and pay it | The admin no longer records it by hand |

Until L04 exists, lesson logs are confirmed by the admin ("confirmed with learner in person") or automatically after the confirmation window.
