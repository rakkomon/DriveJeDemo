# DriveJe School Dashboard: stories (1.1 to 5.10)

Copied from the "DriveJe School Dashboard: Stories and Sprints" doc on 8 November 2026. This is the numbered spec the prompts refer to.

**The old sprint dates in the doc (pilot on 1 February 2027) are replaced by the four-week pilot going live on 4 December 2026.** The "Sprint" column below is the story's original grouping only. What's in the 4 December pilot:

| Pilot week | Stories |
| --- | --- |
| 9–13 Nov | Booking contract, merged rules, 1.1, 1.2, 3.1 (website booking reaches the inbox) |
| 16–20 Nov | 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 3.3; start 2.5, 2.6, 2.9 |
| 23–27 Nov | 3.7, 3.8, 3.9, 4.1 (assignment only), 2.1, 2.3, 5.8 |
| 30 Nov–4 Dec | 2.5, 2.6, 2.9 finished, 4.2, 4.3, 4.4, 4.5, then go-live |

Not in the pilot: 3.5 (walk-ins stay in MyDiims), the timed rules 3.2, 3.6 and 4.8 (handled by hand until Metro approves the deadlines), and every other story not listed above. They follow after go-live in story order.

## Summary

We build the school dashboard first, on the stack we already have: Next.js, Firebase Auth and Firestore. It goes live with Metro's real campuses, classes, packages and prices. 

The rules for this build:

- **No demo in the product.** No demo labels, no role switcher, no sample learners. Metro's data is entered through the dashboard's own setup screens. Made-up test data lives only in the test environment.
- **Firebase Auth from day one.** Every screen and action checks who is signed in, which school they belong to and their role. Another school's staff are always blocked.
- **Prices, payments and statuses change only on the server.** That keeps the later move to a separate backend cheap, without designing for scale now.

Each story has a MoSCoW priority:

- **Must:** the pilot can't run without it.
- **Should:** it is important, but the office can work around it by hand for a while.
- **Could:** nice to have if there is time.
- **Won't:** not in this pilot.

## Metro's setup the dashboard must carry

The dashboard's setup screens must be able to hold everything Metro gave us in the onboarding form. These are the first real records it will store.

**Campuses, hours and test days**

| Item | Subang Campus | Puchong Campus |
| --- | --- | --- |
| Address | Lot 3509, Seksyen U6, Kampung Melayu Subang, 40150 Shah Alam | Lot 3579, Jalan Akademi, Pulau Meranti, 47120 Puchong |
| Own circuit | Yes | Yes |
| Opening hours | 8:00 am to 4:00 pm, every day | 8:00 am to 4:00 pm, every day |
| KPP01 theory class | Saturday and Sunday, 10:00 am to 4:00 pm (6 hours) | Saturday and Sunday, 10:00 am to 4:00 pm (6 hours) |
| JPJ practical test | Every Thursday, 8:30 am to 2:00 pm | Friday, every two weeks |
| Computer test | Mon to Wed 9:00 am to 4:00 pm with transport; Sat and Sun 9:00 am to 4:00 pm without | Same |

Student pickup is offered. Instructors teach in Bahasa Malaysia and English. Practical lesson times follow instructor availability, not fixed slots.

**Packages (all "until pass")**

| Package | Class | Price before 8% SST | Price variants | Hours | Time to complete | Vehicle |
| --- | --- | --- | --- | --- | --- | --- |
| Automatic Car Licence | DA | RM3,500 | — | 20 practical (16 + 4 free) | 7 to 10 weeks; peak up to 3 to 5 months | Proton Iriz |
| Motorcycle Licence | B2 | RM800 | RM900 without MyKad | 22 to 26 | 7 to 10 weeks; peak up to 10 to 12 weeks | Honda EX5 |
| Superbike Licence | B Full | RM1,300 | RM900 for B2 holders of under 10 years | 22 to 26 | 7 to 10 weeks; peak up to 10 to 12 weeks | Kawasaki Z650 |

**Charges outside the packages (Metro still to confirm)**

| Item | Price |
| --- | --- |
| Extra lesson | RM300 per 2 hours |
| Refresher course | RM300 + 8% SST |
| QTI test trial | RM100 |
| Door-step pickup | Price not given |
| Test retake | Free for Metro students |
| Late cancellation or rescheduling | Case by case |

**For the school profile:** facilities (own circuit, air-conditioned classroom, simulator, waiting area, surau, parking, canteen with free food and drinks throughout the course), awards (JPJ Best Driving Academy Award, JPJ 5-Star Rated Driving Academy, MIROS accredited training centre and safety recognitions), and the first-day checklist (2 photocopies of NRIC, ID or passport; 2 photocopies of any existing licence; registration payment; 2 licence-size photos on white; campus dress code).

**Still blank on the form, and needed before the setup week:** payment stages for each package, contact people per campus and per licence class, alert preference (email, WhatsApp or dashboard), instructor and vehicle counts, lesson length, public holiday hours, door-step pickup price, and any lorry (Class E) or other vocational packages.

## User stories by sprint

There are 51 stories: 36 Must, 13 Should and 2 Could. Musts outside the pilot list above follow after go-live. A story counts as done only when it works for a signed-in Metro user and is refused for a user from another school.

| ID | Story | Done when | Priority | Sprint |
| --- | --- | --- | --- | --- |
| 1.1 | School admin signs in from the DriveJe invite (email link or Google) | Lands on their own school; a wrong or used invite is refused | Must | 1 |
| 1.2 | Every page and action checks who is signed in, their school and role | Another school's staff are refused on every page, record and direct database read | Must | 1 |
| 1.3 | Admin sets up campuses | Subang and Puchong saved with address, own circuit and test centre | Must | 1 |
| 1.4 | Admin creates packages: class, auto or manual, hours, until pass, time to complete | DA, B2 and B Full saved exactly as on the onboarding form | Must | 1 |
| 1.5 | Prices stored before SST and shown with 8% SST | DA shows RM3,780 to learners; reports show both amounts | Must | 1 |
| 1.6 | Price variants with a condition | B2 is RM900 without MyKad; B Full is RM900 for B2 holders of under 10 years; the condition is checked on the learner record | Must | 1 |
| 1.7 | Payment stages per package (2 to 4, each with an amount and a trigger) | Stages add up to the price; a learner keeps the version they enrolled on | Must | 1 |
| 1.8 | Admin opens KPP01 classes per campus with a seat limit | Saturday and Sunday 10 am to 4 pm classes repeat weekly; seats left shown | Must | 1 |
| 2.1 | Admin invites staff by email with role, campus and licence classes | Only the invited email can accept; an instructor sees only their own workspace | Must | 2 |
| 2.2 | Instructor signs in on their phone and stays signed in | Instructor workspace works on a phone screen | Must | 2 |
| 2.3 | Admin deactivates a staff member | They lose access everywhere; their learners are listed for reassignment | Must | 2 |
| 2.4 | A person in charge is set per licence class and campus | New bookings for that class go to that person | Should | 2 |
| 2.5 | Opening hours per campus, plus public holiday closures | No lesson can be booked outside them | Must | 2 |
| 2.6 | Vehicles by campus and class, with retire | A retired vehicle can't be booked; past lessons keep it | Must | 2 |
| 2.7 | JPJ practical test days per campus, with capacity | Subang every Thursday, Puchong every second Friday | Must | 2 |
| 2.8 | Computer test days, with or without transport | Mon to Wed with transport, Sat and Sun without | Should | 2 |
| 2.9 | Instructor availability and blocked time | Blocked time can't be booked | Must | 2 |
| 2.10 | Extra charges with prices: extra lesson, refresher, QTI trial, pickup | Added to a learner's bill as a separate item | Should | 2 |
| 2.11 | School profile: facilities, awards, languages, first-day checklist, pickup | Shown on Metro's listing exactly as entered | Should | 2 |
| 2.12 | Partners and badges, such as Ducati and Vespa | Shown only once Metro confirms logo permission | Could | 2 |
| 3.1 | Booking requests: accept, decline with a reason, or offer another class | Accepting makes the first stage due | Must | 3 |
| 3.2 | Unanswered requests expire after 24 hours | Request closes and the learner is told | Must | 3 |
| 3.3 | Learner record: name, contact, campus, class, MyKad or not, licences held, pickup, language | The right price variant follows from it | Must | 3 |
| 3.4 | IC or passport number entered after the first payment | Instructors never see it | Must | 3 |
| 3.5 | Admin adds a walk-in or phone learner | Same record and rules as an online booking | Must | 3 |
| 3.6 | Payment due emailed on acceptance; unpaid after 24 hours, the booking is void | KPP01 seat released and the learner told | Must | 3 |
| 3.7 | Admin records a payment: amount, method, reference, stage | Stage unlocks, audit entry written, receipt emailed | Must | 3 |
| 3.8 | Payments screen: due, paid and overdue per learner, by campus | Totals match the recorded payments | Must | 3 |
| 3.9 | New-booking alert by email to the class's person in charge or the office | Sent once per booking | Must | 3 |
| 3.10 | The same alert by WhatsApp | Needs a WhatsApp Business account first | Should | 3 |
| 3.11 | Parent or guardian contact on the learner record | The office can reach them from the record | Should | 3 |
| 4.1 | Admin assigns the main instructor; the instructor accepts or declines with a reason | Exactly one request per payment; a decline goes back to the admin | Must | 4 |
| 4.2 | Calendar: admin books or moves lessons for any instructor | Clashes on instructor, vehicle, learner or hours are refused with the reason | Must | 4 |
| 4.3 | Instructor schedules a lesson for their learner | Refused if the stage is unpaid, the LDL is invalid, there is a clash or no hours left | Must | 4 |
| 4.4 | Instructor sees why they can't teach a learner, never amounts | Shows "payment outstanding" or "LDL expired" | Must | 4 |
| 4.5 | Today view on the phone: learner, time, vehicle, campus, pickup | Shows only that instructor's lessons, in order | Must | 4 |
| 4.6 | Check-in by QR, or manually with a reason | Opens 30 minutes before the lesson | Must | 4 |
| 4.7 | Log minutes, skills and a note; mark a no-show or cancel with a reason | Minutes can't exceed the booking; no-shows add no minutes | Must | 4 |
| 4.8 | Lesson confirmed automatically after 48 hours if no problem is reported | Hours count from then | Should | 4 |
| 4.9 | Learner reminder before each lesson | Email first; WhatsApp once 3.10 is live | Should | 4 |
| 4.10 | Teaching notes on a learner | Visible to the instructor and admin | Should | 4 |
| 5.1 | Milestones: mySIKAP ref, KPP01 attendance (whole class), computer test, LDL dates, QTI, JPJ test, licence | Each one is checked against the JPJ rules | Must | 5 |
| 5.2 | JPJ test booked only on that campus's test days, after the final stage is paid | Any other date or an unpaid learner is refused | Must | 5 |
| 5.3 | Progress against package hours and the JPJ minimum | Confirmed minutes vs target per module | Must | 5 |
| 5.4 | Overview list: payment due, LDL expiring, ready for test, logs to confirm | Each item links to the screen to act on it | Must | 5 |
| 5.5 | Failed test: the retake is booked free under "until pass" | Extra lessons are charged as extras | Should | 5 |
| 5.6 | Refund request, approved by an admin with a reason | Recorded as a new entry; history kept | Should | 5 |
| 5.7 | Correct a lesson log with a reason | Old and new values both kept | Should | 5 |
| 5.8 | Export learners, lessons and payments to Excel | File opens cleanly in Excel | Must | 5 |
| 5.9 | mySIKAP details pack | Fields in JPJ's order | Should | 5 |
| 5.10 | Pass rate per class and period on the overview | Matches recorded results | Could | 5 |

## Won't have in this pilot

These are the next phase, in roughly this order, once the dashboard is running with Metro:

| Item | Why not now | What it waits on |
| --- | --- | --- |
| Learners booking and paying in the learner app | The office runs bookings and payments through the dashboard first | Dashboard pilot running |
| Online payments through the DriveJe gateway, with payouts to Metro every Tuesday and Friday | DriveJe would hold learners' money | Hussain's Bank Negara answers and the gateway's API docs |
| Syncing with MyDiims | No API or file format confirmed | An introduction to the MyDiims developer and their agreement |
| Lorry (Class E) and other vocational packages | Not listed on the form | Metro sending the details |
| Marketplace listing and marketing for other schools | One school first | Pilot results |
| JPJ accreditation badge | DriveJe isn't accredited yet | JPJ accreditation |
| Separate backend for scale (Fastify and PostgreSQL) | Not needed for one school | More schools signing up; the server-only rule above keeps this move cheap |
