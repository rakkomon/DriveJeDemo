# DriveJe Demo

Local prototype foundation for a Malaysian driving-academy monthly-slot booking platform.

This repository currently contains Stages 1–4C: project foundation, the six-table database schema, rolling synthetic seed data, public academy APIs, live student pages, transactional booking creation, My Bookings, seeded academy sessions, and the scoped desktop academy dashboard. Deployment belongs to a later optional stage.

## Requirements

- Node.js 24
- pnpm 12
- PostgreSQL 16 running locally

All runtime software is self-hosted. The browser uses system fonts, inline SVG icons, and local SVG hero placeholders. No external CDN, font, image, analytics, or SaaS service is used.

## Setup

Install dependencies:

```bash
pnpm install
```

The project allows native install scripts only for `argon2` and `esbuild` through `pnpm-workspace.yaml`.

Create a disposable local PostgreSQL role and database using your local PostgreSQL administrator connection. Replace the placeholder password before running this SQL:

```sql
CREATE ROLE driveje LOGIN PASSWORD 'REPLACE_WITH_DISPOSABLE_LOCAL_PASSWORD';
CREATE DATABASE driveje OWNER driveje;
```

Create the local configuration:

```bash
cp .env.example .env
```

Edit `.env` and replace the `DATABASE_URL` placeholders with the local role, disposable password, and database name. `.env` is excluded from Git. It must contain only disposable local development values.

Run the migration and seed:

```bash
pnpm db:migrate
pnpm db:seed
```

`db:seed` is a demo reset: it truncates all six application tables and recreates synthetic data. The six rolling months are calculated at seed runtime in `Asia/Kuala_Lumpur`: the current KL month plus the following five months.

## Run

Development server with reload:

```bash
pnpm dev
```

Production-style local build and start:

```bash
pnpm build
pnpm start
```

Default address: `http://127.0.0.1:3000`.

Available Stage 3 URLs:

- `GET /api/health`
- `GET /api/academies`
- `GET /api/academies/:id`
- `GET /api/academies/:id/availability`
- `POST /api/bookings`
- `GET /api/bookings/:id`
- `POST /api/bookings/lookup`
- `POST /api/academy/login` and `POST /api/academy/logout`
- `GET /api/academy/me`, `/overview`, `/bookings`, and `/slots`
- `PATCH /api/academy/bookings/:id`
- `PUT /api/academy/slots/:month`
- `/index.html` and `/`
- `/academy.html` and `/academy/:id`
- `/booking.html` and `/booking/:id`
- `/bookings.html` and `/bookings`
- `/academy-admin.html` and `/academy-admin`
- `/css/tokens.css`, `/css/shared.css`, `/css/student.css`, and `/css/academy-admin.css`
- `/js/icons.js`, `/js/format.js`, `/js/api.js`, `/js/list.js`, `/js/academy.js`, `/js/booking-form.js`, `/js/booking.js`, `/js/bookings.js`, and `/js/academy-admin.js`
- `/assets/heroes/academy-1.svg` through `academy-8.svg`

The list supports licence filters, rating/newest sorting, live name/city search, exact city filtering, result counts, skeletons, empty states, and errors. The detail page renders the academy hero, public display statistics, static instructors, About text, six month pills, and the booking form. Unknown academy and booking IDs render in-page 404 states.

Booking creation is rate-limited and validated with Zod. A transaction locks the academy/month row with `SELECT ... FOR UPDATE`, counts `pending` and `confirmed` bookings, and inserts a `pending` booking only when capacity remains. Full, zero-capacity, unallocated, out-of-window, and licence-incompatible requests are rejected by the server. Confirmation and lookup responses omit student name, phone, and email. Lookup accepts exactly one normalized Malaysian mobile number or lowercase email in a POST body, never in the URL. Both mutation endpoints use local `@fastify/rate-limit`; no payment is collected.

## Public academy APIs

`GET /api/academies` accepts optional `q`, `city`, `license_type`, `sort`, `limit`, and `offset` query parameters. Search is case-insensitive on academy name and city. `license_type` is `PDL`, `CDL`, or `Moto`; `sort` is `rating` or `newest`; `limit` defaults to 20 with a maximum of 50; `offset` defaults to 0. Unknown parameters and invalid values return `400 VALIDATION_ERROR`.

Example:

```bash
curl 'http://127.0.0.1:3000/api/academies?q=memandu&city=PJ&license_type=PDL&sort=rating&limit=10&offset=0'
curl 'http://127.0.0.1:3000/api/academies/1'
curl 'http://127.0.0.1:3000/api/academies/1/availability'
```

The list response has `{ data, total, limit, offset }`. Detail returns one public academy with static instructors. Availability returns a direct array for the current KL month plus five following months. Reserved seats count only `pending` and `confirmed` bookings. Unallocated months report zero capacity and remaining seats with status `unallocated`; allocated months are `full` when reserved seats meet or exceed capacity.

Every HTML file contains `noindex,nofollow`. Fastify adds `X-Robots-Tag: noindex, nofollow` to every response.

## Tests and checks

```bash
pnpm test
pnpm build
```

Vitest covers rolling months, one-seat concurrent booking, active versus released seat accounting, exact lookup and PII-safe logs, cross-academy isolation, capacity updates, status transitions, missing/invalid/expired sessions, login token replacement and logout, CSRF rejection, and login/lookup rate limits. Integration tests start and remove isolated temporary PostgreSQL 16 instances inside the workspace; they do not use the development database.

## Database tables

Exactly six application tables exist:

- `academies`
- `instructors`
- `monthly_slots`
- `bookings`
- `academy_users`
- `sessions`

Drizzle also maintains its own migration metadata outside the application tables.

`monthly_slots` uses a composite primary key on `(academy_id, month)`. Database months are first-day `DATE` values; application months use `YYYY-MM`.

`price_min_sen` and `price_max_sen` are non-negative integers. The maximum must be greater than or equal to the minimum.

Reserved seats are bookings whose status is `pending` or `confirmed`. `rejected` and `cancelled` bookings release seats. Later booking stages must enforce capacity with a transaction and `SELECT ... FOR UPDATE`.

## Seeded demo credentials

One admin is seeded per academy. All use the disposable demo password below:

```text
DriveJeDemo!2026
```

| Academy number | Login email |
|---|---|
| 1 | `admin1@driveje.test` |
| 2 | `admin2@driveje.test` |
| 3 | `admin3@driveje.test` |
| 4 | `admin4@driveje.test` |
| 5 | `admin5@driveje.test` |
| 6 | `admin6@driveje.test` |
| 7 | `admin7@driveje.test` |
| 8 | `admin8@driveje.test` |

Passwords are hashed with Argon2id, a fresh random salt per admin, 19,456 KiB memory cost, two iterations, and parallelism one. Plaintext passwords are never stored in PostgreSQL. Login uses a generic error for unknown email and wrong password and is limited to five attempts per minute.

Academy sessions use a cryptographically random 32-byte token in an `httpOnly`, `SameSite=Strict` cookie. HTTPS deployments also set `Secure`. Only the token’s SHA-256 hash, admin user ID, creation time, and expiry are stored. Each protected request joins the session to its admin and academy, enforcing academy scoping on the server. Login replaces the old session token; logout deletes it. Every state-changing academy route requires a same-origin Origin or Referer header, and state-changing GET routes are prohibited.

The dashboard includes own-academy metrics, filtered/paginated bookings, a full detail drawer, valid status transitions, and rolling capacity editing. Pending and confirmed bookings reserve seats; rejected and cancelled bookings release them. Capacity cannot be reduced below reserved seats. Login, booking creation, and student lookup use local `@fastify/rate-limit`.

## PROTOTYPE — synthetic data

This application is a demonstration prototype. All academies, instructors, contact details, bookings, monthly capacities, admin credentials, and displayed statistics are synthetic. Do not enter real personal information.

The following academy values are static, display-only demonstration data: minimum and maximum package prices, average ratings, rating counts, pass rates, years operating, students trained, days to first lesson, badge tags, and verification states.

All instructor profiles, ratings, experience values, initials, and languages are static and synthetic. Instructors cannot be selected or booked.

Monthly capacities and bookings are functional within the prototype, but their contents remain synthetic. A booking reserves a demonstration monthly slot only. No payment is requested or collected.

Seeded academy credentials are disposable demo credentials. Passwords are hashed with Argon2id before being stored. Do not reuse these credentials elsewhere.

The demo does not collect or store MyKad/IC numbers, passport details, photographs, medical reports, permits, receipts, bank details, addresses, dates of birth, or uploaded files.

Rolling availability always covers the current Asia/Kuala_Lumpur month plus the following five months. Reseeding recalculates this window from the date on which the seed is run.

## Data inventory

All values are synthetic. “Personal” describes what the field would represent in a real system; this demo accepts synthetic values only.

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

Pino uses explicit redaction and restricted request serializers. Logs must never contain request bodies, headers, cookies, IP addresses, student names, phones, emails, passwords, or tokens. Only technical request IDs, route templates, HTTP statuses, record IDs, and booking statuses are permitted.

## Future MVP data — not implemented

### Documents vault

A future MVP may require identity documents, driving permits, medical documents, and related private files. Before implementation it needs:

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

These features require separate schema, threat modelling, and approval before development. No document or payment tables, endpoints, uploads, or storage are implemented here.
