# DriveJe! Learner Web App (Beta) — Design Spec

**Date:** 5 Oct 2026 · **Branch:** `app-beta` · **Status:** agreed in grilling session, not yet built

The learner-facing web app that sits beside the marketing site. The Figma Make prototype
("Driving School Aggregator App", `eUK3AbEyiHrzLleLYVRBAo`) is the reference for **which screens exist and
how the flow goes** — not for code, colours or stack.

Nothing in this spec is deployed until prices, school agreements, refund policy and payment gateway are
checked. Placeholder data is allowed during the build but must be flagged (see §6).

> **Update, 14 Oct 2026: payment is now in full, up front.** Learners pay the whole all-in price once instead of in
> four stages. The four stages remain only as the parts of the licence journey; the school still confirms each
> milestone, but confirming one no longer unlocks a payment. Each enrolment has one payment
> (`payments/{enrolmentId}`), and enrolments no longer store `stageAmounts` or `currentStage`. Until payments go
> live, a reservation records the full amount without charging it; once live, the learner pays in the DriveJe app,
> never at the school. Refund policy (draft): cancel before the first class and everything is refunded except the
> DriveJe fee; after that, the school's price for steps not yet started is refunded; confirmed steps aren't
> refundable. Where the sections below still describe stage payments, this note wins.

---

## 1. Scope

**Real product, learner side first.** Real accounts, real enrolment records, (later) real payments.
The school side is handled by the DriveJe team through `/admin` until school-system integration exists.

### In the beta

| Area | Screens |
|---|---|
| Entry | Sign-in (email magic link + Google), "check your email" screen, 5-question matching onboarding |
| Home | Unenrolled Home (matches, next step), Enrolled Home (current stage card, next lesson) |
| Schools | List with filters/sort, school detail, compare up to 3, instructors |
| Enrolment | Package → stage breakdown → reserve/pay Stage 1 → enrolled confirmation |
| Schedule | Confirmed lessons (entered by admin) + learner's preferred lesson times |
| Profile | Account, language, enrolment card, Stage Details with payment history |
| Support | FAQ + contact |
| Learn | Existing `/learning` hub, restyled to the app's design system, progress saved for signed-in users |
| Admin | `/admin`: enrolments list, confirm milestone, add lesson, edit school/package, placeholder-price report |

### Later
Map view, in-app chat, voucher/claim code, completion screen, videos, live lesson-slot grid,
school portal, payment gateway integration (gateway TBD by team).

### Out
Driving agencies (DriveJe replaces the agent middleman). Superbike class. IC/MyKad collection.

---

## 2. Architecture

- **Same repo, same deploy.** Next.js 16 App Router, React 19, plain JavaScript, Tailwind 4, Jest + Testing Library.
- **Routes:** learner app under `/app/*`; admin under `/admin/*`; Learn stays at `/learning/*` (the app's Learn tab links there).
  `/schools` stays the marketing page for driving schools.
- **Firebase** (project `driveje-9fb19`, owned by `contact.driveje@gmail.com`, Spark/free plan):
  - **Auth:** email link (passwordless) + Google.
  - **Firestore** in `asia-southeast1` (Singapore), protected by security rules.
  - No Cloud Functions (would require Blaze plan).
- **Trusted server code = Next.js route handlers using the Firebase Admin SDK**, only for:
  1. Computing prices / stage amounts from stored package data (never trust client amounts).
  2. Creating reservations / payments and (later) verifying gateway webhooks.
  3. Changing enrolment status and unlocking stages (admin actions go through the server or rules restricted to `admin` custom claim).
- Everything else (browse schools, profile, preferences, Learn progress, reviews) is client ↔ Firestore under rules.
- **Guests** can browse schools, compare, and use Learn. Sign-in required to enrol, reserve/pay, save progress, review.

### Responsive layout
Mobile-first, equally polished on desktop. Mobile: bottom tab bar (Home · Schools · Schedule · Learn · Profile).
Desktop (≥ 1024px): left sidebar nav with the same five destinations, content in a centred max-width column,
list/detail screens use two columns where it helps (schools list + detail, compare table).

### Language
EN / BM throughout. **One** language provider shared by marketing, app and Learn (the existing
`LanguageProvider` and `LearningLanguageProvider` are merged on top of `lib/languagePreference.js`) — a third
provider would reintroduce the bug where navigating reset the visitor's language.

### Visual system
Brand guideline tokens already in `app/globals.css`: brand yellow `#ffdd00` (+ light variants), black, paper
`#faf9f4`; Inter (body), Plus Jakarta Sans (display). The prototype's blue primary is **not** used. Learn is
restyled to the same system so marketing, app and Learn read as one product.

---

## 3. Schools & pricing

- **All 19 researched Selangor/KL schools** (DriveJe Mastersheet → School Comparison) are listed and use the
  **identical** enrolment flow. None are onboarded yet; schools that decline after the pitch are removed.
- **Live-payments switch per school** (`paymentsLive`, default `false`):
  - `false` → final step is **"Reserve — no payment yet. We'll confirm with the school within 48 hours."** The team gets the lead.
  - `true` → real Stage 1 payment (only after the school signs and the gateway is integrated).
- **Licence classes:** D (manual car), DA (auto car), B2, B Full — grouped as Car / Motorcycle.
- **All-in price** shown to learners = school package price × 1.10, with a visible breakdown:
  - Driving school package
  - JPJ & statutory fees (when known to be separate; otherwise prices marked "est.")
  - DriveJe service & secure payment fee (10%)
  No separate learner fee on top. Pricing to be revised after the team's research.
- **Stages** (from the prototype's staged-payment brief):
  1. Registration & Theory — registration, curriculum book, KPP01 (6h), theory/computer test
  2. LDL & Circuit — LDL, KPP02, RPK inspection, RSM routine, circuit practice *(unlocks: theory test passed)*
  3. On-road — KPP03, 10–12h driving, SM4 *(unlocks: KPP02 completed)*
  4. QTI, JPJ test & PDL — QTI, JPJ Part 2 & 3, retest training, PDL *(unlocks: KPP03 completed)*
  Default split **20 / 30 / 30 / 20 %**; per-school override supported. Only the unlocked stage is payable.
  Wording: "staged" / "milestone-based payment", never "instalment".
- **Missing prices:** placeholder prices are allowed during the build, stored with `priceIsPlaceholder: true`
  and listed on the admin placeholder report. Nothing ships while any remain.
- **Ratings:** Google rating shown as attributed context ("4.8 on Google · 8,435 reviews", linked), plus
  DriveJe verified reviews from enrolled learners as the primary trust signal ("New on DriveJe" when none).
- **Instructors:** screen ships; a school without supplied data shows "Instructor profiles coming soon". No invented people.

---

## 4. Key flows

1. **Sign in:** email → "check your email" → link signs in (or Google) → first time: matching onboarding (skippable).
2. **Matching onboarding:** licence (D/DA/B2/B Full/both) · area · priorities (pick up to 2) · when you can take
   lessons · budget → ranked "Matched for you" schools.
3. **Enrol:** school → package/class → stage breakdown + all-in price → your details (name, phone, email, date of birth for
   age check: 16 for B2, 17 for D/DA) + preferred lesson times + refund-policy acknowledgement →
   reserve (switch off) or pay Stage 1 (switch on) → "You're enrolled / Reservation received".
4. **Enrolled state** becomes true only when the server records a confirmed Stage 1 (reservation confirmed by admin, or paid).
5. **Milestones:** school tells DriveJe (WhatsApp/email) → admin presses "Confirm milestone" → next stage unlocks.
6. **Schedule:** admin adds confirmed lessons; learner sees upcoming lessons + their stated preferences.

### Refund policy (draft, shown at checkout and on Stage Details)
Stage 1 fully refundable before KPP01 starts (minus gateway fees); a stage is non-refundable once its milestone
is confirmed; unpaid future stages are never charged. To be checked against the Compliance Tracker before go-live.

---

## 5. Data model (Firestore)

```
schools/{schoolId}
  name, slug, areas[], address, phone, website, googleRating, googleReviewCount, googleUrl,
  paymentsLive: bool, partnerStatus: "pitching" | "agreed" | "declined", photos[], about,
  stageSplit?: [20,30,30,20]
  packages/{packageId}   licenceClass: "D"|"DA"|"B2"|"BFULL", schoolPrice (RM, sen int),
                         jpjFeesIncluded: bool|null, priceIsPlaceholder: bool, inclusions[]
  instructors/{id}       name, languages[], licenceClasses[], photo   (only real, supplied data)

users/{uid}
  fullName, email, phone, dateOfBirth, language, createdAt
  prefs: { licenceClass, areas[], priorities[], schedule[], budgetMax }
  learnProgress/{itemId} type, score, completedAt          (practice, mock attempts, chapters)

enrolments/{enrolmentId}                  (written by server / admin only)
  uid, schoolId, packageId, licenceClass, allInPrice, breakdown{}, stageAmounts[4],
  status: "reserved" | "active" | "completed" | "cancelled",
  currentStage: 1-4, milestone: string, preferredTimes[], createdAt
  payments/{id}   stage, amount, status: "reserved"|"paid"|"refunded", method, at
  lessons/{id}    startsAt, durationMin, type (KPP01/KPP02/KPP03/QTI), location, note

reviews/{id}       schoolId, uid, enrolmentId, rating, text, createdAt   (only learners with an enrolment)
```

Money stored as integer sen. Security rules: users read/write only their own `users/{uid}` tree; read their own
enrolments; never write `enrolments`, `payments`, `status`, `currentStage`; `schools` public read, admin write;
admin = custom claim `admin: true`.

---

## 6. Build order

Each step ends with tests passing and the screens checked in a browser at phone and desktop widths.

1. **Foundation** — merged language provider, brand tokens, `/app` shell (bottom tabs / desktop sidebar).
2. **Schools** — Firestore + seed of 19 schools/packages, list + filters, detail, compare, instructors.
3. **Accounts** — email link + Google sign-in, profile, matching onboarding.
4. **Enrolment** — package → stage breakdown → reserve → enrolled Home / Profile / Stage Details.
5. **Admin** — `/admin`: enrolments, confirm milestone, add lesson, edit school/package, placeholder report.
6. **Learn polish** — restyle `/learning`, save progress for signed-in users.
7. **Gateway** — integrate the team's payment API once details are shared.

## 7. Before any deploy

- [ ] Every placeholder price replaced; JPJ-fee inclusion confirmed per school
- [ ] Only schools with `partnerStatus: "agreed"` listed as bookable; `paymentsLive` only for signed schools
- [ ] Refund policy and privacy policy reviewed
- [ ] Custom email sender for sign-in links configured; Google OAuth consent screen published
- [ ] Gated beta via waitlist invites; marketing CTA switches to "Find a school" afterwards
