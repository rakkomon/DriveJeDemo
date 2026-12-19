# Prompt for Claude Code: plan the three-week pilot

Paste everything below the line into Claude Code, opened in this repository (the `school-portal` work, now on branch `portal-pilot`).

---

You are planning the DriveJe school portal pilot with Metro Driving Academy. **The pilot must be live on the production Firebase project by Friday 27 November 2026.** Your job in this session is to produce the plan, the contracts and the task list that Codex will implement. **Write no feature code.** Docs are fine, and so are small throwaway spikes if a decision truly needs one (delete them before you finish).

## The situation

- **What DriveJe is.** A Malaysian driving-school platform. The learner website is live on Firebase project **`driveje-9fb19` (production)**, and real learners are signing up there.
  - The school portal (`/portal`) was built against a **separate staging project**, which from now on is staging for everything.
  - Decision already made: **one Firebase project per environment, shared by every app** (website, learner dashboard, school portal, a Flutter app later). Staging = the portal's current project. Production = `driveje-9fb19`. Do not create more projects.
- **Repository:** `geraldorafaeleffendie/DriveJeWebsite`.
  - The learner side lives on branch `app-beta`, plus whatever branch is deployed to the live website. Find out which one.
  - The portal lives on `school-portal`.
  - The branches store enrolments and payments differently. Known example: the portal uses top-level `payments/{enrolmentId}-stage-N`, while `app-beta` uses a subcollection.
  - Compare the branches yourself; don't trust old notes.
- **Read first.** `AGENTS.md`: this Next.js has breaking changes; its docs are in `node_modules/next/dist/docs/`. Then:
  - `docs/handoff/README.md`, `01-firebase-signin-fix.md`, `metro-setup.json`
  - `lib/server/transition.js`, `portalAuth.js`, `authSync.js`
  - `lib/firebase/target.js`
  - `firestore.rules` on both branches, `firestore.indexes.json`
  - `app/api/portal/**`, `scripts/portal-*.mjs`
  - the learner booking and enrolment code on the live branch
- **What already works:** staff sign-in (Google or email link), invites, school membership checked on the server, deactivation and synced access claims.
  - The first portal admin for Metro is the DriveJe team account, **contact.driveje@gmail.com**. DriveJe invites Metro's staff after checking the setup.
- **Pilot scope.** Metro uses the portal **only for learners who book through the DriveJe website**. Their walk-ins stay in their current system (MyDiims). Metro collects payments itself and the office records them in the portal. Online payments are out of scope.
- **The product spec** is the "DriveJe School Dashboard: Stories and Sprints" doc (story IDs 1.1–5.10, MoSCoW).
  - Pilot scope = **1.1–1.8, 2.1, 2.3, 3.1, 3.3, 3.5, 3.7, 3.8, 3.9, 4.1 (assignment only) and 5.8**.
  - Everything else follows after go-live, in sprint order.
  - `reference/portal-prototype/` holds the business rules as a clickable prototype: spec only. The product contains no "demo" wording, role switcher or sample data.

## Decide and write down, each with reasons and the alternatives you rejected

1. **The booking contract between the website and the portal.** This is the highest risk.
   - Define one shape for: school, package version (with SST, price variants and payment stages), booking request, learner record (IC or passport kept in a restricted sub-document, collected after the first payment), enrolment, payment ledger entry (integer sen, append-only) and instructor assignment.
   - Say which app writes each document. Writes go through server commands only, never directly from a browser.
   - Then list exactly what must change on the website side and on the portal side so that **a booking made on the live website appears in Metro's booking inbox**.
   - Include how bookings already in production are handled. Leave them, migrate them, or show them as "older format": choose one and explain why.
2. **Merged Firestore rules and indexes.** Write one `firestore.rules` that serves the website and the portal together.
   - Deploying the portal's current rules to production would replace the website's rules and break signups. Plan the merge, the rules tests for both apps, and the deployment:
     - staging first
     - save the current production rules
     - deploy
     - smoke test
     - roll back with the saved copy
3. **Production go-live, step by step, for the week of 23 November.**
   - Production access in `lib/firebase/target.js` is deliberately blocked. Allow `FIREBASE_TARGET=production` only for deployed servers and for operator scripts run with a typed confirmation, never by default and never from `portal:dev`.
   - Cover:
     - turning on the Google and Email link sign-in methods on `driveje-9fb19`, which only adds options and leaves the website's methods intact
     - adding the portal's domain to Authorized domains
     - Vercel production environment variables, with the server key only in Vercel
     - creating Metro's school with `--email contact.driveje@gmail.com`
     - importing `metro-setup.json`
     - inviting Metro staff
     - a smoke test
     - the rollback plan
4. **Automations (plan now, build after go-live).**
   - Event-driven ones run inside or right after the command:
     - payment recorded → that stage unlocks + exactly one instructor request + an email
     - new booking → an email to that licence class's person in charge
   - Time-driven ones: the 24-hour booking expiry, the 24-hour unpaid void, 48-hour lesson auto-confirm, reminders and LDL warnings.
   - Compare an outbox written in the same transaction and drained by a worker, Cloud Functions v2 triggers and scheduled functions (Blaze plan, `asia-southeast1`), Vercel Cron (check its current plan limits) and Cloud Tasks.
   - Recommend one. Show that each automation gives the same result if it fires twice, how failures retry and land on a list the DriveJe team can see, and how tests control time.
   - For the pilot itself, say which automations are required by 27 November. New-booking email is; the timers may follow.
5. **Email.** Choose a provider for transactional email; Firebase Auth only sends sign-in emails. Set up the sender domain (SPF/DKIM) so mail doesn't land in spam. WhatsApp comes later.
6. **Scale without rebuilding.**
   - Stateless servers: every request carries its Firebase ID token.
   - Commands are plain functions (`{db, actor, payload, now}`) that can move to Cloud Functions or a separate API (TypeScript/Fastify + PostgreSQL) later.
   - Every document is scoped by `schoolId`, and hot documents are avoided.
   - Map the data model to SQL tables in one short section, so a later move is a port, not a redesign.
7. **Security and PDPA.**
   - Client writes are denied by default.
   - Instructors see no amounts and no IC or passport numbers.
   - App Check on the web apps.
   - Logs never contain tokens, ID numbers or invite links.
   - What learner data we keep, why and for how long. Flag questions for our lawyer; don't decide them.

## Produce

- `docs/architecture/00-overview.md`: one page plus a Mermaid diagram covering the website, portal, server commands, Firestore, automation worker, email, and the later payment gateway and Flutter app.
- `docs/architecture/decisions/ADR-*.md`: one per decision above.
- `docs/architecture/booking-contract.md`, `rules-merge.md`, `go-live-runbook.md`, `automations.md`, `data-model.md`.
- `docs/architecture/pilot-tasks.md`: the Codex task list.
  - Three weeks, by story ID: week 1 (9–13 Nov), week 2 (16–20 Nov), week 3 (23–27 Nov).
  - Each task lists files, the command or screen, its tests (including "staff of another school are refused" and "a website booking reaches the inbox") and its acceptance checks.
  - Week 1 must end with a website booking reaching the portal inbox on staging.
- A short list of questions only I, Gerald or Metro can answer (for example payment stages, contacts and which branch is live).

## Boundaries

- Do not read, print or copy `.env*`, `.secrets/` or any credential; variable names are fine.
- Connect to no cloud project. The emulators are fine.
- Do not commit or push unless I say so.
- If the docs and the code disagree, trust the code and say so.
