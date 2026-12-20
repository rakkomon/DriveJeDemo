<div align="center">

<img src="docs/assets/driveje-banner.svg" alt="DriveJe monthly driving-academy slot booking" width="100%">

<br>

<img src="docs/assets/badges/build.svg" alt="Strict TypeScript build passing">
<img src="docs/assets/badges/tests.svg" alt="21 automated tests passing">
<img src="docs/assets/badges/local.svg" alt="Fully local runtime">

<br><br>

**A complete local prototype for Malaysian driving-academy monthly slot bookings.**

Student booking, academy administration, transactional capacity control, secure seeded sessions, and one shared PostgreSQL database.

</div>

> **PROTOTYPE — synthetic data.** Every academy, instructor, contact detail, booking, capacity, credential, and statistic is fictitious. Do not enter real personal information. No payment is requested or collected.

## Contents

- [What is included](#what-is-included)
- [Architecture](#architecture)
- [Requirements](#requirements)
- [Quick start](#quick-start)
- [Open the application](#open-the-application)
- [Seeded academy credentials](#seeded-academy-credentials)
- [Features](#features)
- [Commands](#commands)
- [Testing](#testing)
- [How overbooking is prevented](#how-overbooking-is-prevented)
- [API summary](#api-summary)
- [Project structure](#project-structure)
- [Database](#database)
- [Privacy and synthetic data](#privacy-and-synthetic-data)
- [Troubleshooting](#troubleshooting)
- [Working as a team](#working-as-a-team)
- [Future MVP data](#future-mvp-data--not-implemented)

## What is included

This repository contains **Stages 1–4C** of the DriveJe prototype:

| Area | Implemented |
|---|---|
| Student discovery | Academy cards, search, city/licence filters, rating/newest sorting, loading and empty states |
| Academy detail | Local hero artwork, display statistics, static instructors, About content, rolling availability |
| Monthly booking | Validated form, transactional slot reservation, duplicate-submit protection, confirmation |
| My Bookings | Exact Malaysian phone or email lookup without contact details in URLs |
| Academy authentication | Argon2id passwords, hashed random sessions, Strict cookies, CSRF checks, rate limiting |
| Academy dashboard | Own-academy metrics, filters, reference search, pagination, booking drawer, status transitions |
| Monthly capacity | Steppers and direct input, allocation creation, reserved-seat protection, student availability updates |
| Data protection | Synthetic data, Pino redaction, academy-scoped queries, no external runtime services |
| Verification | Strict TypeScript build, 21 Vitest tests, isolated PostgreSQL integration databases |

Optional deployment is not included yet.

## Architecture

<img src="docs/assets/architecture.svg" alt="Student and academy browsers connected to Fastify and PostgreSQL" width="100%">

Both student and academy pages use the **same Fastify backend and PostgreSQL database**. Confirming, rejecting, or cancelling a booking changes seat accounting everywhere. Capacity edits appear immediately on the public availability endpoint.

The backend also serves the plain HTML/CSS/JavaScript frontend through `@fastify/static`. No separate frontend server is required.

## Requirements

Install these three prerequisites before cloning or running the project:

| Technology | Version | Purpose | Official installation guide |
|---|---:|---|---|
| <img src="docs/assets/logos/node.svg" width="58" alt="Node.js logo"><br>**Node.js** | **24** | Runs Fastify, TypeScript, seeds, and tests | [nodejs.org](https://nodejs.org/en/download) |
| <img src="docs/assets/logos/pnpm.svg" width="58" alt="pnpm logo"><br>**pnpm** | **12** | Installs and runs project dependencies | [pnpm.io](https://pnpm.io/installation) |
| <img src="docs/assets/logos/postgresql.svg" width="58" alt="PostgreSQL logo"><br>**PostgreSQL** | **16** | Stores academies, slots, bookings, admins, and sessions | [postgresql.org](https://www.postgresql.org/download/) |

The stack also includes:

<table>
<tr>
<td align="center"><img src="docs/assets/logos/fastify.svg" width="48" alt="Fastify"><br>Fastify 5</td>
<td align="center"><img src="docs/assets/logos/typescript.svg" width="48" alt="TypeScript"><br>TypeScript strict</td>
<td align="center"><img src="docs/assets/logos/drizzle.svg" width="48" alt="Drizzle"><br>Drizzle ORM</td>
<td align="center"><img src="docs/assets/logos/vitest.svg" width="48" alt="Vitest"><br>Vitest</td>
</tr>
</table>

Additional application libraries include Zod, Argon2id, Pino, `@fastify/static`, and `@fastify/rate-limit`. They are installed automatically by pnpm.

Check your installed versions:

```bash
node --version
pnpm --version
psql --version
pg_isready
```

## Quick start

<img src="docs/assets/quick-start.svg" alt="Install, configure, seed, and start" width="100%">

### 1. Clone the repository

```bash
git clone https://github.com/rakkomon/DriveJeDemo.git
cd DriveJeDemo
```

The clone includes the backend, frontend, migrations, seed data, tests, and documentation.

### 2. Install dependencies

```bash
pnpm install
```

Native install scripts are restricted to `argon2` and `esbuild` in `pnpm-workspace.yaml`.

### 3. Create a local database

On Ubuntu, open PostgreSQL as its administrator:

```bash
sudo -u postgres psql -d postgres
```

On another system, use your normal PostgreSQL administrator connection. Run:

```sql
CREATE ROLE driveje LOGIN PASSWORD 'driveje-local-demo';
CREATE DATABASE driveje OWNER driveje;
```

Exit PostgreSQL:

```text
\q
```

These are disposable local demo credentials, not production secrets.

### 4. Configure the environment

```bash
cp .env.example .env
```

Edit `.env` with these local values:

```dotenv
DATABASE_URL=postgresql://driveje:driveje-local-demo@127.0.0.1:5432/driveje
HOST=127.0.0.1
PORT=3000
LOG_LEVEL=info
TZ=Asia/Kuala_Lumpur
```

`.env` is excluded by `.gitignore`. Use only disposable local values in it.

### 5. Create and seed the tables

```bash
pnpm db:migrate
pnpm db:seed
```

The seed creates:

- 8 synthetic academies
- 24 static instructors
- 8 Argon2id academy admins
- 40 monthly slot allocations
- 16 synthetic bookings

Availability covers the current **Asia/Kuala_Lumpur** month plus the following five months. Month values are calculated when the seed runs; they are not hardcoded.

> **Demo reset warning:** `pnpm db:seed` truncates and recreates all six application tables. Run it only when you want to reset the synthetic demo.

### 6. Build and start

```bash
pnpm build
pnpm start
```

The terminal should display:

```text
{"level":30,"time":"...","msg":"Server listening"}
```

Leave that terminal open. The server runs until you press **Ctrl+C**.

## Open the application

| Page | URL |
|---|---|
| Student academy list | [http://127.0.0.1:3000/](http://127.0.0.1:3000/) |
| Example academy detail and booking | [http://127.0.0.1:3000/academy/1](http://127.0.0.1:3000/academy/1) |
| Student My Bookings | [http://127.0.0.1:3000/bookings](http://127.0.0.1:3000/bookings) |
| Academy login and dashboard | [http://127.0.0.1:3000/academy-admin](http://127.0.0.1:3000/academy-admin) |
| Health check | [http://127.0.0.1:3000/api/health](http://127.0.0.1:3000/api/health) |

## Seeded academy credentials

Every seeded admin uses this disposable demo password:

```text
DriveJeDemo!2026
```

| Academy | Login email |
|---|---|
| 1 | `admin1@driveje.test` |
| 2 | `admin2@driveje.test` |
| 3 | `admin3@driveje.test` |
| 4 | `admin4@driveje.test` |
| 5 | `admin5@driveje.test` |
| 6 | `admin6@driveje.test` |
| 7 | `admin7@driveje.test` |
| 8 | `admin8@driveje.test` |

To verify the student/academy connection:

1. Create a booking for academy 1 with synthetic contact details.
2. Sign in as `admin1@driveje.test`.
3. Confirm, reject, or cancel that booking.
4. Look up the same contact under My Bookings.
5. Return to the academy detail page to see the updated seat count.

## Features

### Student side

- Fixed category rail for All, PDL, CDL, Moto, Top rated, and New.
- Case-insensitive academy name/city search and exact city filtering.
- Local SVG hero artwork, badges, verification pills, price ranges, and stat strips.
- Academy hero, licence chips, pass rate, instructor profiles, and About content.
- Rolling six-month availability with available, Full, and Not open states.
- Inline form validation for synthetic name, Malaysian mobile, email, licence, and transmission.
- Duplicate-submit protection and live availability refresh after conflicts.
- UUID confirmation pages and exact-match My Bookings lookup.
- Pending, confirmed, rejected, and cancelled status pills.

### Academy dashboard

- Desktop 240px sidebar with top navigation at 768px and below.
- Total, confirmed, pending, and cancelled metric cards.
- Own-academy booking table with month/status filters, reference search, and pagination.
- A 400px detail drawer containing all booking fields.
- Valid transitions only:
  - `pending → confirmed | rejected | cancelled`
  - `confirmed → cancelled`
  - `rejected` and `cancelled` are terminal.
- Confirm keeps the seat reserved; reject and cancel release it.
- Rolling capacity editor with steppers and direct numeric input.
- Zero-capacity months and allocation creation for unallocated months.
- Server-side rejection when capacity falls below reserved seats.

### Security and privacy

- Argon2id password hashes with a fresh random salt per admin.
- Generic errors for unknown email and wrong password.
- Cryptographically random 32-byte session tokens.
- Only SHA-256 session-token hashes are stored in PostgreSQL.
- `httpOnly`, `SameSite=Strict` cookies; `Secure` under HTTPS.
- Server-enforced expiry, token replacement on login, and deletion on logout.
- Origin or Referer validation on every state-changing academy route.
- Rate limits for login, booking creation, and student lookup.
- Zod validation on request bodies, queries, and path parameters.
- Server-derived academy scoping on every protected query.
- Pino redaction and restricted serializers for credentials, contact details, bodies, headers, cookies, and IPs.
- `noindex,nofollow` HTML metadata and `X-Robots-Tag` response headers.
- System fonts and local assets only; no external runtime SaaS or CDN.

## Commands

| Command | Purpose |
|---|---|
| `pnpm install` | Install locked project dependencies |
| `pnpm dev` | Start the development server with reload |
| `pnpm build` | Type-check and compile with strict TypeScript |
| `pnpm start` | Run the compiled application |
| `pnpm db:migrate` | Apply Drizzle migrations |
| `pnpm db:seed` | Reset and recreate all synthetic demo data |
| `pnpm test` | Run all Vitest unit and integration tests |

## Testing

```bash
pnpm test
pnpm build
```

The suite currently contains **21 passing tests**:

| Suite | Coverage |
|---|---|
| Rolling months | KL/UTC boundaries, six-month windows, year rollover, invalid values |
| Booking concurrency | Two simultaneous requests for one seat: exactly one succeeds |
| Seat accounting | Pending/confirmed reserve; rejected/cancelled release |
| Server validation | Full, closed, unallocated, and licence-incompatible requests |
| Lookup privacy | Exact phone/email matching without PII in URLs, responses, or logs |
| Academy isolation | Academy A cannot read or change academy B’s bookings or slots |
| Capacity | Updates, unallocated creation, and below-reserved rejection |
| Session security | Missing, malformed, unknown, expired, replaced, and logged-out sessions |
| CSRF | Cross-origin mutations are rejected |
| Rate limiting | Login and lookup return 429 after their thresholds |

Integration tests create isolated temporary PostgreSQL 16 instances inside the workspace and remove them afterward. They do **not** modify the development database.

## How overbooking is prevented

For a booking, the server starts a transaction and runs the equivalent of:

```sql
SELECT capacity
FROM monthly_slots
WHERE academy_id = $1 AND month = $2
FOR UPDATE;
```

That lock applies to one academy and one month:

1. The first request locks the slot row.
2. Other requests for the same academy/month wait.
3. The first request counts `pending` and `confirmed` bookings.
4. If the count is below capacity, it inserts a `pending` booking and commits.
5. The next request recounts using the committed result.

With one seat remaining, one request succeeds and the other receives `409 MONTH_FULL`. Other academies and months can continue concurrently.

## API summary

<details>
<summary><strong>Public student endpoints</strong></summary>

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Health check |
| `GET` | `/api/academies` | Search, filter, sort, and paginate academies |
| `GET` | `/api/academies/:id` | Academy detail and static instructors |
| `GET` | `/api/academies/:id/availability` | Rolling six-month availability |
| `POST` | `/api/bookings` | Transactionally reserve a monthly slot |
| `GET` | `/api/bookings/:id` | Public confirmation by UUID |
| `POST` | `/api/bookings/lookup` | Exact phone or email lookup in the request body |

Academy-list query parameters:

- `q`: case-insensitive name/city search
- `city`: exact city match
- `license_type`: `PDL`, `CDL`, or `Moto`
- `sort`: `rating` or `newest`
- `limit`: 1–50, default 20
- `offset`: default 0

Example:

```bash
curl 'http://127.0.0.1:3000/api/academies?q=memandu&city=PJ&license_type=PDL&sort=rating&limit=10&offset=0'
curl 'http://127.0.0.1:3000/api/academies/1/availability'
```

</details>

<details>
<summary><strong>Protected academy endpoints</strong></summary>

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/academy/login` | Argon2id login and session creation |
| `POST` | `/api/academy/logout` | Delete the session and clear its cookie |
| `GET` | `/api/academy/me` | Current admin and academy |
| `GET` | `/api/academy/overview` | Own-academy metrics |
| `GET` | `/api/academy/bookings` | Own-academy filtered/paginated bookings |
| `GET` | `/api/academy/bookings/:id` | Own-academy booking detail |
| `PATCH` | `/api/academy/bookings/:id` | Confirm, reject, or cancel |
| `GET` | `/api/academy/slots` | Rolling six-month own-academy slots |
| `PUT` | `/api/academy/slots/:month` | Create or update monthly capacity |

Protected queries derive `academy_id` from the server-side session. The browser cannot select another academy.

</details>

## Project structure

```text
.
├── docs/                       # README artwork and local technology badges
├── drizzle/                    # SQL migration and metadata
├── public/
│   ├── assets/                 # Local favicon and academy hero SVGs
│   ├── css/                    # Shared tokens and student/admin styles
│   ├── js/                     # Shared API/format/icon modules and page modules
│   └── *.html                  # Student and academy page shells
├── src/
│   ├── db/                     # Drizzle schema, connection, and rolling seed
│   ├── lib/                    # Months, validation, passwords, and sessions
│   ├── routes/                 # Public and academy HTTP routes
│   ├── services/               # Booking transaction and academy queries
│   ├── app.ts                  # Fastify configuration and page routes
│   └── server.ts               # Server startup
├── tests/                      # Vitest unit and integration suites
├── .env.example                # Placeholder local configuration
├── .gitignore                  # Excludes .env, dependencies, and build output
├── drizzle.config.ts
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── tsconfig.json
└── vitest.config.ts
```

## Database

Exactly six application tables exist:

| Table | Purpose |
|---|---|
| `academies` | Public academy profile and synthetic display statistics |
| `instructors` | Static display-only instructor profiles |
| `monthly_slots` | Per-academy monthly capacity |
| `bookings` | Student booking and lifecycle status |
| `academy_users` | Seeded admin and Argon2id password hash |
| `sessions` | Hashed session token, admin relationship, and expiry |

Drizzle maintains separate migration metadata.

Important rules:

- API months use `YYYY-MM`; database months are first-day `DATE` values.
- `monthly_slots` has a composite key on `(academy_id, month)`.
- Prices are non-negative integer sen with `price_min_sen <= price_max_sen`.
- Pending and confirmed bookings reserve seats.
- Rejected and cancelled bookings release seats.
- Public confirmation and lookup responses omit student name, phone, and email.

## Privacy and synthetic data

All academies, instructors, contact details, bookings, capacities, credentials, and displayed statistics are synthetic.

Static display-only values include prices, ratings, rating counts, pass rates, years operating, students trained, days to first lesson, badges, verification states, and every instructor field. Instructor profiles cannot be selected or booked.

The demo does not collect or store MyKad/IC numbers, passports, photographs, medical reports, permits, receipts, bank details, addresses, dates of birth, or uploaded files.

<details>
<summary><strong>Complete data inventory</strong></summary>

“Personal” describes what the field would represent in a real system. This demo accepts synthetic values only.

| Field | Purpose | Sensitivity |
|---|---|---|
| `academies.id` | Internal academy identifier | Low technical |
| `academies.name` | Academy display and search | Public synthetic |
| `academies.city` | Location display and city filter | Public synthetic |
| `academies.state` | Location display | Public synthetic |
| `academies.description` | About-tab content | Public synthetic |
| `academies.license_types` | Licence chips and filtering | Public synthetic |
| `academies.hero_image` | Local hero-image path | Public synthetic |
| `academies.badge_tag` | Popular/top-rated/best-price badge | Synthetic display-only |
| `academies.is_verified` | Verified pill | Synthetic display-only |
| `academies.created_at` | New sorting | Synthetic technical |
| `academies.price_min_sen` | Minimum displayed package price | Synthetic display-only |
| `academies.price_max_sen` | Maximum displayed package price | Synthetic display-only |
| `academies.rating_avg` | Rating display and sorting | Synthetic display-only |
| `academies.rating_count` | Displayed rating count | Synthetic display-only |
| `academies.pass_rate_pct` | Pass-rate pill | Synthetic display-only |
| `academies.years_operating` | Card statistic | Synthetic display-only |
| `academies.students_trained` | Card statistic | Synthetic display-only |
| `academies.days_to_first_lesson` | Card statistic | Synthetic display-only |
| `instructors.id` | Internal instructor identifier | Low technical |
| `instructors.academy_id` | Associate instructor with academy | Internal synthetic |
| `instructors.name` | Instructor display | Synthetic display-only |
| `instructors.initials` | Initials avatar | Synthetic display-only |
| `instructors.rating_avg` | Instructor rating | Synthetic display-only |
| `instructors.rating_count` | Instructor rating count | Synthetic display-only |
| `instructors.years` | Experience display | Synthetic display-only |
| `instructors.languages` | Language pills | Synthetic display-only |
| `instructors.sort_order` | Instructor display order | Low technical |
| `monthly_slots.academy_id` | Identify slot owner | Internal authorization boundary |
| `monthly_slots.month` | Identify allocation month | Internal synthetic operational |
| `monthly_slots.capacity` | Maximum reservable seats | Internal synthetic operational |
| `monthly_slots.created_at` | Allocation creation timestamp | Low technical |
| `monthly_slots.updated_at` | Allocation modification timestamp | Low technical |
| `bookings.id` | Confirmation URL and internal reference | Random technical identifier |
| `bookings.academy_id` | Booking ownership and scoping | Internal authorization boundary |
| `bookings.month` | Reserved monthly slot | Low; booking context |
| `bookings.student_name` | Student identification in booking | Personal direct identifier; synthetic |
| `bookings.phone` | Contact and exact lookup | Personal contact identifier; synthetic |
| `bookings.email` | Contact and exact lookup | Personal contact identifier; synthetic |
| `bookings.license_type` | Requested licence category | Low; booking preference |
| `bookings.transmission` | Requested transmission | Low; booking preference |
| `bookings.status` | Booking lifecycle and seat accounting | Internal operational |
| `bookings.created_at` | Sorting and creation history | Low technical |
| `bookings.updated_at` | Latest status-change timestamp | Low technical |
| `academy_users.id` | Internal admin identifier | Low technical |
| `academy_users.academy_id` | Define admin’s permitted academy | Security-sensitive authorization boundary |
| `academy_users.email` | Seeded admin login | Synthetic credential identifier |
| `academy_users.password_hash` | Argon2id password verification | Authentication secret material |
| `academy_users.created_at` | Credential creation timestamp | Low technical |
| `academy_users.updated_at` | Credential modification timestamp | Low technical |
| `sessions.token_hash` | Validate browser session | Authentication secret material |
| `sessions.academy_user_id` | Associate session with admin | Security-sensitive technical |
| `sessions.created_at` | Session creation timestamp | Security metadata |
| `sessions.expires_at` | Enforce session expiry | Security metadata |

The application does not store student IP addresses, device identifiers, identity numbers, documents, addresses, birth dates, payment information, or uploaded files.

</details>

## Troubleshooting

| Problem | What to do |
|---|---|
| `DATABASE_URL is required` | Run `cp .env.example .env`, then edit `.env`. |
| `role "..." does not exist` | Create the local role using the Quick start SQL. |
| `Peer authentication failed` | Use the TCP `DATABASE_URL` with the role and password you created. |
| `database "driveje" does not exist` | Run `CREATE DATABASE driveje OWNER driveje;` as the PostgreSQL administrator. |
| `EADDRINUSE` | Another server is using port 3000. Stop it or run `PORT=3001 pnpm start`. |
| Browser shows no content | Confirm `pnpm start` is still running and open `http://127.0.0.1:3000`. |
| Native packages were blocked | Run `pnpm approve-builds argon2 esbuild --yes`, then `pnpm install`. |
| Need a clean demo | Run `pnpm db:seed`; this resets all synthetic records. |
| Tests cannot find PostgreSQL tools | Ensure PostgreSQL 16 and `pg_config` are installed and available on `PATH`. |

## Working as a team

Each teammate clones the complete backend and frontend, then runs a separate local backend and database.

- Everyone receives the same code, migrations, and synthetic credentials.
- Each local seed creates the same starting demo data.
- Bookings and dashboard changes stay inside that teammate’s database.
- Databases do not synchronize through GitHub.
- `.env` and real local configuration are not committed.

To share one live backend and one shared database, deploy the application to a server in a later stage.

## Future MVP data — not implemented

### Documents vault

A future MVP may require identity documents, permits, medical documents, and related private files. Before implementation it needs:

- Authenticated student and academy access.
- Role-based permissions and server-side academy scoping on every document operation.
- Encryption in transit and at rest, with documented key ownership, storage, rotation, and recovery.
- Private storage with authenticated, short-lived downloads and no public document URLs.
- Random, unguessable object identifiers.
- Strict file-size, extension, MIME-type, and content validation.
- Malware scanning and safe filename handling.
- Audit logs containing actor ID, document ID, action, and timestamp without sensitive contents.
- Retention, deletion, export, backup, and recovery policies.
- Student consent and justification for every required document.
- Malaysian PDPA procedures for access, correction, deletion, and breach handling.
- Documented storage jurisdiction, hosting ownership, and subprocessors.
- Stronger access controls for medical and identity records.

### Receipts

A future payment-enabled MVP may store receipts or payment proofs. Before implementation it needs:

- Authenticated access restricted to the relevant student and academy.
- Server-generated receipt identifiers and immutable receipt history.
- Encryption and private downloads equivalent to the documents vault.
- Amounts stored as integer sen with currency and timestamps.
- Payment reconciliation, duplicate-submission protection, and audit history.
- Validation of any later-permitted payment proofs.
- No storage of full bank-card numbers, banking credentials, or security codes.
- Retention, correction, refund, dispute, and export procedures.
- No payment secrets or receipt contents in application logs.

These features require separate schema, threat modelling, and approval. No document or payment tables, endpoints, uploads, or storage are implemented here.

---

<div align="center">

**DriveJe prototype · Stages 1–4C complete**

Local Fastify backend · Local PostgreSQL database · Synthetic data only · No payments

</div>
