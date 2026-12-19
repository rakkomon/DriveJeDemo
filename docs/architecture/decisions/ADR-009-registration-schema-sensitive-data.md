# ADR-009 — Registration on acceptance, restricted data by design
Status: proposed for implementation, 11 November 2026; privacy/schema approval is a production collection gate. Revises ADR-007's after-first-payment/admin-entry-only assumption.

Decision: short booking → school acceptance → learner completes a pinned per-school registration schema → office verifies → learner confirms final price if changed → stage-1 receipt allocation. Learners get a narrow own-record submission/correction capability; full restricted read/reveal remains active schoolAdmin-only through an audited API. Ordinary learner reads are masked/presence-only; this does not remove statutory access/correction rights.

Schema fields use stable IDs, type, conditional requiredness, approved validation rule version, sensitivity and vendor column mapping. No arbitrary admin code/regex execution. Existing submissions keep their schema and consent versions. Derived DOB/age/sex marker must be cross-checked; IC parsing is not identity verification.

Store IC/passport, full DOB/address/licence numbers in a separate restricted subdocument; default-deny direct clients, including admins. Every restricted read/edit/export records purpose, actor, school, fields and revision without raw values in general logs. Audit failure blocks disclosure. No photos/images in pilot; later private storage requires separate necessity/security review. Retention policy flag/review state required; no invented statutory duration.

Why: accepted applicants have a defined registration purpose and the office avoids retyping before payment/export. Earlier collection needlessly captures rejected leads; later collection blocks accurate registration. Accepted-but-unpaid retention is the new risk, requiring counsel-approved notice, minimization and disposal.

Payment nuance: record actually received early cash as unapplied exception, not a false stage-paid mark. Stage allocation waits for verified registration and price. Policy must be signed off by Metro; never conceal cash to satisfy a UI prerequisite.

Migration/tests: legacy records become unverified; inventory/move old sensitive fields away from ordinary reads; preserve old consent and quote history. Test minors/passport/century ambiguity, server validation, schema upgrades, pricing amendments, audit fail-closed, learner/instructor denial and current admin revocation.

Open: MyDiims mandatory fields; legal basis/minors/retention/processor roles; actual IC derivation rules and evidence; export-before-payment policy. See [revision 2](../revision-2.md).

