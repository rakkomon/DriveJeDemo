# DriveJe School Portal

The school dashboard for DriveJe's partner driving schools (first school: Metro Driving Academy). Staff sign in with Firebase Auth; every page and action is checked on the server against the staff member's school and role.

**Start here:** [docs/handoff/README.md](docs/handoff/README.md) has tonight's sign-in fix, the infrastructure planning prompt for Claude Code and the build prompt for Codex.

## Run it

```powershell
npm ci
npm run portal:doctor            # checks .env.local without printing secrets
npm run portal:doctor -- --online  # also reads the staging project's Auth settings and schools (read-only)
npm run portal:build
npm run portal:start             # open http://localhost:4181/portal
```

Use `http://localhost:4181`, not `http://127.0.0.1:4181`: only `localhost` is an authorized Firebase domain by default.

The earlier clickable prototype is kept as a behaviour reference only, in `reference/portal-prototype/` (`npm run prototype:serve`, `npm run test:prototype`). It is not part of the product.

# DriveJeWebsite

Start with [Local review for Geraldo](docs/portal/local-review.md): clone this branch, run the emulators and create your own school invitation. No private Firebase credentials are needed for that path. Optional cloud staging settings are documented in `.env.staging.example`.

website creation for DriveJe

## Running the portal

See [the portal runbook](docs/portal/running-the-portal.md) for local Auth/Firestore emulators, invitation bootstrap, the production guard and **Connecting a staging project**. Screens that aren't built yet are hidden from the navigation.

Read the [Step 1 checkpoint](docs/portal/step-1-checkpoint.md) for implemented screens, acceptance results, screenshots and remaining release blockers.

For real staging sign-in and collaborator access, follow [Login and collaborator handover](docs/portal/login-and-handover.md). Runtime sign-in still needs verification; this is not penetration-tested release software.
