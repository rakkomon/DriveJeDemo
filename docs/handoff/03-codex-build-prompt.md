# Prompt for Codex: build the three-week pilot

Use this only after `docs/architecture/` exists (written by Claude Code from `02-claude-code-plan-prompt.md`) and you've read and accepted it. Paste everything below the line into Codex in this repository.

---

Build the DriveJe school portal pilot for Metro Driving Academy. Follow `docs/architecture/pilot-tasks.md`, the ADRs, `booking-contract.md`, `rules-merge.md` and `go-live-runbook.md` exactly. Where the plan is silent, keep every write a server command and every document scoped by `schoolId`, and write down what you chose.

**Deadline:** live on the production Firebase project `driveje-9fb19` by **Friday 27 November 2026**. Until the go-live task, work only on the emulators and the staging project.

## Read first

- `AGENTS.md`: this Next.js has breaking changes; read `node_modules/next/dist/docs/` before touching routing or data fetching.
- `docs/architecture/**`, `docs/handoff/metro-setup.json`.
- Existing patterns: `lib/server/transition.js`, `lib/server/portalAuth.js`, `app/api/portal/staff/**`, `firestore.rules`, and their tests.

## Order of work

**Week 1 (9–13 Nov): the booking contract.**
- Implement the shared booking contract and the merged `firestore.rules`.
- Make the website write bookings in the agreed shape.
- Show them in a portal booking inbox: story 3.1 (accept / decline with a reason / offer another class).
- **Done when:** on staging, a booking made on the website appears in the inbox of Metro's portal, and staff of another school can't see it.

**Week 2 (16–20 Nov): Metro's setup screens.**

| Story | What |
| --- | --- |
| 1.3 | Campuses |
| 1.4 | Packages |
| 1.5 | SST pricing: store sen before SST, show with 8% SST, so DA = RM3,780 |
| 1.6 | Price variants: B2 without MyKad; B Full for B2 holders under 10 years |
| 1.7 | Payment stages: 2 to 4, versioned, summing to the price |
| 1.8 | KPP01 classes: Sat and Sun 10:00–16:00 at both campuses, with a seat limit |
| 3.3 | Learner record |
| 3.5 | Walk-in learner added by the office (optional for the pilot) |

- Also write `scripts/import-school-setup.mjs`. It loads `metro-setup.json` through the same server commands the screens use and needs a typed confirmation. Every `TO_CONFIRM` value is stored as missing and shown as "Needs Metro's answer". Never guess one.

**Week 3 (23–27 Nov): payments and go-live.**

| Story | What |
| --- | --- |
| 3.7 | Record a payment and its stage |
| 3.8 | Payments screen |
| 3.9 | Email alert for a new booking |
| 4.1 | Assign the main instructor |
| 2.1, 2.3 | Staff invites and deactivation |
| 5.8 | Excel export |

- Production access works only through the controlled production target from the runbook.
- Then follow `go-live-runbook.md` with me:
  1. Save the current production rules.
  2. Deploy the merged rules and indexes.
  3. Set the Vercel production environment.
  4. Create Metro's school with **contact.driveje@gmail.com** as the first admin.
  5. Import the setup.
  6. Run the smoke test.
  7. Invite Metro staff.
- Stop and ask me before each production step.

## Rules for the product

- **No demo anything.** No demo or sample wording, role switcher, fictional learners or fixed clock. Synthetic data appears only in tests and emulator fixtures.
- **Navigation:** add each screen by flipping its entry in `lib/portal/staffNavigation.js` to `true` in the same change. Unbuilt screens stay hidden.
- **Copy:** every user-facing string lives in `lib/portal/staffCopy.js`, in English and Bahasa Malaysia.
- **Writes:**
  - The browser never writes Firestore directly.
  - Every write is a server command that checks the signed-in user, their active membership, their school and their role, then writes an audit entry.
  - Money is integer sen. Package versions are immutable once an enrolment uses them.
- **Phones:** instructor screens must work at phone width.

## Done means, for every story

- A unit test of the command's rules.
- A Firestore rules test.
- An emulator integration test showing it working for a Metro admin.
- An emulator integration test showing it **refused for staff of another school** and for a signed-out user.
- `npm test`, `npm run test:emulator`, `npm run test:prototype` and `npm run portal:build` all pass.

## Boundaries

- Do not read, print or copy `.env*`, `.secrets/` or credentials.
- Never touch `driveje-9fb19` except in the go-live steps, and only after I confirm each one.
- Work on a feature branch. Push only when I say so.
- Stop and ask if the plan conflicts with the code, or if a story needs a decision only I can make.

## When you finish each week, report

- Changed files.
- Commands run and their real results.
- Stories done, partly done or not started.
- Anything still `TO_CONFIRM`.
