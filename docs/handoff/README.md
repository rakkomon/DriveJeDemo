# DriveJe school portal: handoff (6 November 2026)

**Target:** Metro's pilot runs live on the production Firebase project `driveje-9fb19` by Friday 27 November 2026. The pilot covers learners who book through the DriveJe website. The separate portal project is staging for everything. The first portal account is the DriveJe team email, contact.driveje@gmail.com.

Work in this order:

1. **Now: get real sign-in working on staging** with the DriveJe email. Follow [01-firebase-signin-fix.md](01-firebase-signin-fix.md). It takes about 30 minutes.
2. **Plan with Claude Code.** Paste [02-claude-code-plan-prompt.md](02-claude-code-plan-prompt.md). It writes the booking contract between the website and the portal, the merged security rules, the go-live runbook, the automations plan and a three-week task list into `docs/architecture/`. It writes no feature code.
3. **Build with Codex.** Once you've accepted the plan, paste [03-codex-build-prompt.md](03-codex-build-prompt.md):
   - Week 1: website bookings reach the portal on staging.
   - Week 2: Metro's setup.
   - Week 3: payments, then go-live, with you confirming each production step.

Metro's real setup, taken from their onboarding form, is in [metro-setup.json](metro-setup.json). The build imports it through the dashboard's setup screens or an operator import script. It is real school data, not sample data. Payment stages are still empty because Metro hasn't sent them yet.

The product spec lives in the DriveJe School Dashboard: Stories and Sprints doc (51 user stories with MoSCoW priorities, sprint dates). Its story IDs (1.1 to 5.10) are used in every prompt here.

## What changed in this commit

- Removed the old demo-school pages (`/portal/schedule`, `/portal/students`). They used a context that no longer exists under the staff sign-in layout, so they crashed if opened.
- Removed the demo banner copy, the legacy `create-school-account.mjs` claim script and `seed-demo-school.mjs`.
- Navigation now shows only screens that are built. Unbuilt screens are hidden, not greyed out as "Not yet available".
- Moved the clickable prototype to `reference/portal-prototype/` as a behaviour reference. It is no longer part of the app or the README's first instructions.
- `portal:dev` no longer forces the emulator. It uses `FIREBASE_TARGET` from `.env.local` (and still refuses production).
- Emulator commands use a synthetic `demo-driveje` project automatically, so a staging `.env.local` no longer breaks them.
- The portal now serves on `http://localhost:4181` by default, which is an authorized Firebase domain. `127.0.0.1` is not.
- Operator scripts (`create-school`, `sync-staff-auth`) now load `.env.local` themselves. Before, they ran with no target or credentials unless you exported every variable by hand.
- `create-school` defaults the invite link to `http://localhost:4181`.
- New `npm run portal:doctor` (and `-- --online`): a read-only check of the env, credentials, sign-in providers, authorized domains, schools, invites and stuck access updates. It never prints secrets.
