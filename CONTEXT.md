# CONTEXT

Domain vocabulary for this codebase, built up as concepts get named during architecture work. Not a full
inventory of every module — just the terms worth a future reader having a name for.

## useAutoCycle

`lib/useAutoCycle.js` — a hook that advances a numeric `index` on a fixed interval while `enabled`, wrapping at
`length`, and resetting to `0` whenever `enabled` goes false. Respects `prefers-reduced-motion` (skips the
interval entirely). Deliberately agnostic to what's being cycled — it only knows an index and a count, not
screens, mocks, or phones, so it's reusable for any auto-advancing index.

Used by `PillarCard` (cycling multiple illustrated app screens inside a hover/click/focus-opened popup, with
`enabled` tied to the popup's open state). `HeroPhone` used it too until the self-walkthrough replaced it.

## CycleDots

`components/CycleDots.js` — the small dot-indicator row rendered under an auto-cycling carousel, one dot per
screen with the active one highlighted. Takes `activeClassName`/`inactiveClassName` so callers can theme it
(yellow dots on `PillarCard`'s dark popups) and a `testIdPrefix` so each caller's dots stay independently
queryable in tests (`pillar-screen-dot-*`).

Always paired with `useAutoCycle`. Both were extracted together because `PillarCard` and `HeroPhone` used to
each hand-roll their own copy of this exact mechanism — interval effect, reduced-motion guard, and dot
markup — with cycle durations that had already drifted apart unnoticed (`CYCLE_MS = 4000` vs
`INTERVAL_MS = 3500`) before the duplication was caught.

## useScrollReveal

`lib/useScrollReveal.js` — a hook backing `HowItWorksComparison`'s scroll-synced comparison. Takes a `count` of
steps, hands back a `revealed` count and a `setStepRef(index)` ref-callback factory. Watches each step via
`IntersectionObserver` and bumps `revealed` to `index + 1` whenever a step intersects — monotonic (`Math.max`),
so scrolling back up never un-reveals something already seen. Falls back to fully revealed immediately when
`IntersectionObserver` doesn't exist (old browsers, non-DOM test environments), rather than leaving the page
stuck half-hidden.

Deliberately agnostic to what's being revealed — like `useAutoCycle`, it only knows an index and a count, not
steps or screens. `HowItWorksComparison` derives which of the 4 DriveJe phone screens to show from `revealed`
(`min(screenCount - 1, max(0, revealed - 1))`), rather than the hook knowing about phones at all.

Also attaches a plain `scroll` listener as a safety net alongside the `IntersectionObserver`: an instant/jump
scroll (End key, clicking the scrollbar track, or any other non-smooth scroll) can move a step's trigger band
entirely between two rendered frames, so `IntersectionObserver` never reports it as having intersected and it
would otherwise stay unrevealed forever. The scroll listener checks each step's current
`getBoundingClientRect()` directly instead of relying on a threshold having been crossed, catching exactly this
case.

## The DriveJe journey (`buildJourneyScreens`, `buildMockCopy`)

`components/screenMocks.js` — the canonical 4-screen "journey" (Home → SchoolsList → Schedule → Learn, each
paired with a `solution.*Caption` key) that represents "using the DriveJe app end to end." `HeroPhone` and
`HowItWorksComparison` used to each hand-roll an identical copy of this exact array — a real, verified,
byte-for-byte duplicate with no test keeping them in sync. `buildJourneyScreens(t)` is now the one place that
owns the journey's screens, order, and captions; `HowItWorksComparison` calls it.

## SelfWalkthrough

`components/SelfWalkthrough.js` — the homepage section directly under the hero. It replaced `HeroPhone` and tells
the same "one app, every step" story, played like native.cards' self-walkthrough: chapter tabs (Find a school,
Book, Pay, Lessons, Theory test) on the left, a stage on the right where each beat pairs one caption with one
phone screen, a per-beat progress bar, a callout card per chapter, and speed / pause / next controls. It only
plays while on screen, and starts paused under reduced motion. `buildChapters(t)` owns the chapters and
their screens; captions live under `walkthrough.<chapter>.<beat>.*` in `lib/content.js`. Screens that only the
walkthrough plays live in `components/walkthroughMocks.js` and animate themselves with the `wt-*` classes in
`app/globals.css` (stagger set by `--d`, scaled by the stage's `--wt-speed`, frozen by `data-wt-paused`).
The Book and Pay chapters show the booking rules agreed on 21 Oct 2026: details asked only once the student decides to book, a weekly
availability grid, one pending request at a time, and paying in full or per stage with the 10% fee on top.

`buildMockCopy(t)` is the sibling function backing it: every mock component in `screenMocks.js` (`HomeMock`,
`SchoolsListMock`, `ScheduleMock`, `PayMock`, `SchoolReviewMock`, `FeeBreakdownMock`, `LearnMock`, `WaitingMock`)
takes its text as a `copy` prop instead of hardcoding English — they were previously the one part of the
bilingual site that never called `t()` at all, so toggling to Bahasa Melayu translated every heading around the
phone but never what the phone itself showed. `buildMockCopy` resolves every mock's copy bundle from a single
`t()`, once, so `SolutionSection` (which groups the same mocks into different pillar combinations) and the
journey builder share one source instead of each re-deriving `t(key)` calls independently. Data values inside
the mocks (school names, prices, ratings) stay hardcoded — they're illustrative placeholder data, not
language-bearing UI copy.

## Marketing route shell (`app/(marketing)/layout.js`)

`/`, `/how-it-works`, and `/schools` used to each independently wrap themselves in `<LanguageProvider>` and
import `<AudienceTabs>` + `<Footer>`. `/schools` silently ended up with neither — a live, shipped gap, not a
hypothetical: the language toggle and footer existed on two of three marketing pages and simply didn't exist on
the third, because nothing forced a page to opt in. `app/(marketing)/layout.js` now owns all three once, mirroring
`app/learning/layout.js`'s existing pattern — a route group so a future marketing page can't forget to wrap
itself, the same way a page under `app/learning/` can't forget the Learning Hub's chrome.

`AudienceTabs` no longer takes an `active` prop — it derives the current tab from `usePathname()` (`next/navigation`),
so the shared layout doesn't need per-route wiring to tell it which tab is current.

## Shared language preference (`lib/languagePreference.js`)

`LanguageContext` (marketing pages) and `LearningLanguageContext` (the Learning Hub) are two separate contexts —
they hold different translation dictionaries (`content.js` vs `learningTranslations.js`) for different content
domains, so they aren't merged. But the *preference itself* — which of `"en"`/`"bm"` a visitor picked, and the
site-wide default of `"bm"` — is one fact, not two. Before this module existed, `LearningLanguageContext` alone
persisted to `localStorage` under `driveje.learning.language`; `LanguageContext` had no persistence at all and
defaulted to `"en"`. A visitor could toggle to Malay on the homepage, click into `/learning`, and land back in
English — the two toggles didn't know about each other.

`lib/languagePreference.js` owns the one shared `localStorage` key (`driveje.language`), the one shared default
(`"bm"`), and the read/write helpers that swallow storage errors (private browsing, disabled storage). Both
`LanguageProvider` and `LearningLanguageProvider` import it, so switching language in either place is picked up by
the other on next visit — one preference, two dictionaries.

## Enrolment lifecycle (`lib/app/enrolment.js`)

Every rule about an enrolment and its payment lives in this one module: the statuses (`reserved` → `active` →
`completed`, or `declined`), the milestones a school confirms (KPP01 → theory test → KPP02 → KPP03 → JPJ test →
licence issued), and the payment. `startEnrolment` decides a new enrolment and its payment together;
`transition(enrolment, payment, action, now)` decides what a school action (`accept`, `decline`, `advance`) changes,
as patches, or throws `EnrolmentStateError` when the current state doesn't allow it. `journey` and `journeyProgress`
give both apps the same checklist and percentage, and `isBooked` / `BOOKED_STATUSES` is the one "holds a place"
rule (firestore.rules repeats it for reviews; a test keeps them in step).

The server code that writes to Firestore (`createEnrolment`, the portal's `applySchoolAction`) only loads documents
and applies what this module returns. Before this, the transition rules lived in the portal actions, the initial
payment status in `createEnrolment`, and both the learner screen and the school's student page re-derived what the
server would do next.

**Payment is one amount, in full, up front** (changed 14 Oct 2026 from four stage payments). An enrolment has exactly
one payment, `payments/{enrolmentId}` (`paymentId`), for the all-in price: `reserved` until the school accepts, then
`due` (paid in the DriveJe app once payments go live), `paid`, or `cancelled` if declined unpaid. Milestones track
progress only; they never unlock a payment. "Stage 1–4" survives only as the four parts of the licence journey shown
on the booking home.

## Quote (`quote` in `lib/app/pricing.js`)

`quote(pkg, { addClass })` is the one price calculation: the school's price (its add-a-class price when the learner
already holds a licence and the school publishes one), DriveJe's 10% fee, and the all-in total, plus whether the
add-a-class price actually applied. The school page, compare, matching, school cards and the server's
`startEnrolment` all call it, so the price a learner is shown is the price they're charged. Callers previously
composed three smaller helpers themselves, in different orders.
