# DriveJe Standard Learner Record, version 1

Status: implemented in revision 3 (14 Nov 2026). Code: `lib/app/exportStandard.js` (fields), `lib/app/exportProfiles.js` (profiles, transforms, guards), `lib/server/exportFiles.js` (file writers), `lib/server/commands/exports.js` (commands). Machine-readable schema: [`schemas/learner-record-v1.json`](schemas/learner-record-v1.json), kept in step with the code by a test. It is written for Danial's app and future vendor APIs as well as for exports.

## Idea

DriveJe defines one standard record. A school does not make us chase its system's format: it picks an **export profile**, and DriveJe maps the standard record to what that system needs. Exports are **deterministic**: the same data and the same approved profile always give the same file. Nothing in this path uses AI (see "AI-assisted profiles" in the checkpoint for the setup-time helper).

## Rules that apply to every field

- Values are text in the standard. Dates are ISO `YYYY-MM-DD`, phone numbers are E.164, money is integer sen (SST included), IDs are strings.
- A field DriveJe does not record yet is **reserved**: it exists in the standard, is always empty, and is listed on the Export screen as "not collected yet". Nothing is guessed (for example, gender is not derived from an IC number).
- **Sensitive** fields (document number, date of birth, address) are never in a file unless the approver asks for them. Asking needs the administrator role, a sign-in within the last 15 minutes, a stated reason (`vendor_import`, `jpj_submission`, `other`), and writes an audit entry that records the field names and the reason but never the values. Downloads are short-lived (15-minute approval), and DriveJe never emails files.
- `learnerRef` is the stable DriveJe ID (the enrolment ID). It is in the first column of every built-in profile so a vendor can spot duplicates, and "changed since export" is tracked against it.

## Fields

### Identity

| Key | Label | Type | Max length | Flags | Notes |
| --- | --- | --- | --- | --- | --- |
| `learnerRef` | Learner reference | string | 128 | — | Stable DriveJe ID. Never reused. Sent in every row so a vendor can spot duplicates. |
| `fullName` | Full name (as on the document) | string | 100 | — |  |
| `documentType` | Document type | enum (ic, passport) | 8 | — |  |
| `documentNumber` | Document number (IC or passport) | string | 20 | **sensitive** | Restricted. Off by default; needs an administrator, a recent sign-in, a stated reason and is audited. |
| `dateOfBirth` | Date of birth | date | 10 | **sensitive** | ISO 8601 date in the standard. Profiles choose a display format. |
| `gender` | Gender | enum (M, F) | 1 | reserved (not collected yet) | Reserved. Not collected yet. |
| `nationality` | Nationality | string | 60 | reserved (not collected yet) | Reserved. Not collected yet. |

### Contact

| Key | Label | Type | Max length | Flags | Notes |
| --- | --- | --- | --- | --- | --- |
| `phone` | Phone | phone | 20 | — | E.164, e.g. +60123456789. |
| `email` | Email | string | 254 | reserved (not collected yet) | Reserved. Not collected yet. |
| `address1` | Address line 1 | string | 500 | **sensitive** | The residential address as entered (one line). |
| `address2` | Address line 2 | string | 200 | **sensitive**; reserved (not collected yet) | Reserved. Not collected yet. |
| `postcode` | Postcode | string | 5 | — | Five digits. Always text, never a number: leading zeros matter. |
| `city` | City | string | 100 | reserved (not collected yet) | Reserved. Not collected yet. |
| `state` | State | string | 60 | — |  |

### Course

| Key | Label | Type | Max length | Flags | Notes |
| --- | --- | --- | --- | --- | --- |
| `school` | School | string | 100 | — |  |
| `licenceClass` | Licence class | enum (D, DA, B2, BFULL) | 8 | — |  |
| `packageCode` | Package code | string | 128 | — |  |
| `packageVersion` | Package version | string | 128 | — |  |
| `enrolmentDate` | Enrolment date | date | 10 | — |  |
| `currentStage` | Current stage | enum (registered, kpp01_theory, kpp01_computer, ldl, kpp02, kpp03, qti, jpj, pdl, retake) | 20 | — |  |

### Milestones

| Key | Label | Type | Max length | Flags | Notes |
| --- | --- | --- | --- | --- | --- |
| `kpp01ClassDate` | KPP01 class date | date | 10 | — |  |
| `computerTestDate` | Computer test date | date | 10 | — |  |
| `computerTestResult` | Computer test result | enum (passed, failed) | 8 | — |  |
| `ldlNumber` | LDL number | string | 30 | — |  |
| `ldlIssuedOn` | LDL issue date | date | 10 | — |  |
| `ldlExpiresOn` | LDL expiry date | date | 10 | — |  |
| `kpp02Hours` | KPP02 hours logged | decimal | 8 | — |  |
| `kpp03Hours` | KPP03 hours logged | decimal | 8 | — |  |
| `qtiDate` | Pre-test / QTI date | date | 10 | reserved (not collected yet) | Reserved. Not recorded separately yet. |
| `jpjTestDate` | JPJ test date | date | 10 | — |  |
| `jpjTestResult` | JPJ test result | enum (passed, failed) | 8 | — |  |
| `pdlDate` | PDL date | date | 10 | reserved (not collected yet) | Reserved. Completion is recorded, the licence date is not yet. |

### Money (summary only)

| Key | Label | Type | Max length | Flags | Notes |
| --- | --- | --- | --- | --- | --- |
| `amountDueSen` | Total due (sen) | integer | 12 | — | Summary only, integer sen, SST included. |
| `amountPaidSen` | Total paid (sen) | integer | 12 | — | Summary only, integer sen, net of reversals. |

### Other

| Key | Label | Type | Max length | Flags | Notes |
| --- | --- | --- | --- | --- | --- |
| `assignedInstructor` | Assigned instructor | string | 100 | reserved (not collected yet) | Reserved. Not recorded yet. |
| `officeNotes` | Office notes | string | 500 | reserved (not collected yet) | Reserved. Free text is deliberately not exported. |

`addressJoined` is not a standard field: it is a profile column that joins `address1` and `address2` into one cell. Legacy column names `enrolmentId`, `address` and `stage` still work and mean `learnerRef`, `address1` and `currentStage`.

## Export profiles

A profile is a published, immutable, versioned mapping for one school: which fields, the column header, the order, and a **transform** per column. Publishing a change creates a new version; approved batches pin the version they used.

| Transform | Options | Example |
| --- | --- | --- |
| `none` | | as is |
| `text` | | the cell is text (all cells are text in XLSX anyway) |
| `upper`, `title` | | `AINA BINTI RAHMAN`, `Aina Binti Rahman` |
| `date` | `YYYY-MM-DD`, `DD/MM/YYYY`, `MM/DD/YYYY`, `DD-MM-YYYY` | `2001-03-14` becomes `14/03/2001` |
| `ic` | `dashes: true or false` | `010314101234` or `010314-10-1234` |
| `phone` | `e164`, `e164spaced`, `local` | `+60123456789`, `+60 12-345 6789`, `0123456789` |
| `map` | `{ "value": "output" }` | `DA` becomes `D (Auto)`, `Selangor` becomes `SEL` |

Built-in profiles: **DriveJe Standard (XLSX)**, **DriveJe Standard (CSV, UTF-8)**, **Registration sheet (PDF, one per learner)**, and **MyDiims (draft)**. MyDiims has no columns and cannot be used until Metro supplies a sample file (TO_CONFIRM).

## Guards (section 4.2 of the handoff, as built)

| Risk | Guard in code |
| --- | --- |
| Excel drops leading zeros or turns IC into 9.01E+11 | Every XLSX cell, header included, is written as text with number format `@`. CSV fields are all quoted; the screen says to import as text. |
| Day and month swapped | Each date column has an explicit format; the preview shows sample rows in that format. A date that is not ISO in the data blocks the row. |
| Malay names garbled | CSV is UTF-8 with a byte-order mark. XLSX is the recommended format. |
| Commas or new lines in addresses | Every CSV field is quoted, quotes are doubled, line ends are CRLF. Tested with such addresses. |
| Formula injection | A value that starts with `=`, `+`, `-` or `@` (or a tab or CR) is written with a leading `'`. A genuine phone number such as `+60 12-345 6789` is left alone. |
| Code lists do not match | A `map` transform with no entry for a value **blocks the row and the batch** (`unmappedValue`), with the column named. Nothing is passed through unmapped. |
| Field length limits | Each column has a maximum length. A longer value is never cut: it blocks (`valueTooLong`). |
| Duplicate imports | `learnerRef` in every row, batch history, "exported" means acknowledged by the office, and only rows that changed since their last acknowledged export are shown as "changed since export". |
| Vendor changes the template silently | A profile made from a sample keeps `approvedHeaders`. The office pastes the first row of the vendor's current template; any missing, extra or reordered header blocks exports until the check passes again (24 hours). |
| IC files leaking | Sensitive fields off by default; see the rules above. |
| Data wrong at JPJ | Only verified registrations with the first stage paid can be exported; validation already checks IC format, date of birth against IC, and minimum age per class. |

Not done in revision 3: optional password protection (the XLSX library offers only sheet protection, not file encryption), automatic import into MyDiims (deliberately never: no bots or scraping), and the AI-assisted profile from a sample file (see the checkpoint).
