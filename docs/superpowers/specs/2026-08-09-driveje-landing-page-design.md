# DriveJe! Waitlist Landing Page — Design

## Purpose

DriveJe! is a pre-launch platform (mobile app still being built) that will let Malaysian students discover, compare, and book driving lessons in one place. Before the app ships, we need a public landing page whose real job is **demand validation**: collect waitlist signups so the team can gauge how many people are actually interested, not just present marketing copy.

This is a marketing/waitlist site only. It does not include the product itself (booking, payments, school dashboards, etc.) — that's the separate mobile app.

## Audience

Student-facing only. Driving schools (B2B) and investors are explicitly out of scope for this page; those get separate materials later if needed.

## Content & Structure

Single-page layout, mirroring the narrative arc already validated in the DriveJe! pitch deck (problem → solution → trust → CTA):

1. **Hero** — logo, tagline ("Preparing you for the road."), one-line value prop, waitlist signup form above the fold.
2. **The Problem** — three stats from the pitch deck: 0 discovery platforms, >22% agent markup, ~2-week average booking process.
3. **The Solution** — six pillars from the deck: Discover, Review, Pay, Book, Transparent, Comply. Use app mockup screenshots from the pitch deck where useful.
4. **Why DriveJe** — trust angle: JPJ warnings about fake driving schools/"Kopi-O" licences, and DriveJe's transparent pricing vs. driving agents.
5. **Waitlist CTA** — repeated call to action: "Be first to know when we launch."
6. **Footer** — logo, contact info, socials (if any), BM/English toggle.

Sections may be adjusted during implementation; this outline is a starting point, not a locked spec.

## Waitlist Mechanics

- Form fields: **name + email + city/area**. City/area is collected specifically to validate the KL + Selangor launch focus (largest market share per the pitch deck).
- Backend: **Formspree**. No custom database or API route — Formspree handles storage and notification.
- No public "X people joined" counter for v1. Formspree's own dashboard submission count is sufficient for the team to track interest internally.
- Notification email: placeholder for now (a team member's personal email), to be swapped for the company email once that's set up. This is a config value, not a code change.

## Internationalization

- BM (Bahasa Malaysia) / English toggle on the page.
- BM copy will be AI-drafted for v1 and should be reviewed/corrected by a native speaker before the page is considered final. This is a known gap, not a blocker for launch.

## Branding

Sourced from `DRIVEJE! BRAND GUIDELINE V1.pdf` (extracted to `brand-assets/` in this repo):

- **Colors**: `#FFDD00` (primary yellow), `#FFDE59` / `#FFED78` (yellow tints), `#000000` (black), `#3B82F6` (blue accent)
- **Type**: Inter (primary/body), Plus Jakarta Sans (display/headline) — both available via Google Fonts / `next/font/google`
- **Logo**: steering-wheel-as-smiling-face icon + "DriveJe!" wordmark. Variants available: icon-only, horizontal, black & white. Source PNGs in `brand-assets/`.
- Tone: bold, warm, approachable — not corporate/intimidating. Reflects the brand's own stated intent to make a first-time driving license journey feel less overwhelming.

## Tech Stack

- **Framework**: Next.js, App Router
- **Language**: JavaScript (not TypeScript)
- **Styling**: Tailwind CSS
- **Forms**: Formspree (client-side form POST, no custom backend)
- **Deployment**: Vercel, initially on a `*.vercel.app` URL. Custom domain (`driveje.my`, currently unregistered) will be attached once purchased — this is a Vercel dashboard config change, not a code change.

## Repository & Collaboration

- Repo: `geraldorafaeleffendie/DriveJeWebsite` (private), cloned locally to `~/DriveJeWebsite`.
- Working branch: `geraldo`. Work happens here and gets PR'd into `main` when ready.
- Collaborator `hardeezy` has been invited with push access.

## Non-Goals (v1)

- No live signup counter / social proof number.
- No B2B (driving school) or investor-facing content on this page.
- No custom backend/database — Formspree is sufficient for a waitlist.
- No functional app features (booking, payment, school search) — this is a pre-launch marketing/waitlist page only.
- Official BM translation review (AI draft is a placeholder for launch).
