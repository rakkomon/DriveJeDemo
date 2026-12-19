# ADR-010 — Reviewed file export behind a versioned adapter
Status: proposed, 11 November 2026. No MyDiims API or import format has been confirmed.

Decision: office review → edit → approve immutable batch → generate → authorized download → manual vendor import → row-level acknowledgment. Adapter encapsulates schema/column mapping, serialization and outcome reconciliation. CSV/Excel-compatible file first; API transport later only with vendor agreement.

Do not call a generic CSV a working MyDiims import. Required template, accepted delimiter/encoding/date/ID formats, external key/update semantics and a sample round-trip are release gates. If unavailable, offer only a clearly labelled operational report or defer integration with the owner's agreement.

Data: exportBatches pin school, adapter/schema versions, record revisions, exact fields, approver and content hashes. Export receipts track per-row vendor acknowledgments; generated/downloaded is not imported. Changed-since-export compares canonical exported-field hash to last acknowledged revision. Re-export only changed rows when upsert is supported; otherwise manual reconciliation, never blind duplicate inserts.

Privacy: default report redacts restricted fields. Registration import includes only approved required sensitive columns with separate authorization, purpose and fresh auth. Audit preview/reveal/generation/download, no raw identity in logs. Private expiring artifacts; no public links, email attachments or images. Revision or membership changes invalidate approval/download. Typed strings/leading zero and CSV formula handling must match the vendor parser.

Rejected: direct cross-database writes; browser-generated full-data exports; permanently public files; marking downloaded as exported; guessed API endpoint; automatic retry after an uncertain vendor write.

Acceptance: golden approved template; injection/Unicode/newlines/leading zeros; mixed-school denial; edit-during-generation; partial failure/retry; changed-only export; revoked approver/downloader; artifact expiry; vendor acknowledgment tests.

Unchanged: server commands, idempotency, append-only financial events. This does not deploy an export service. See [revision 2](../revision-2.md#3-automations-and-management-system-export).


Owner amendment, 12 November 2026: Implement a reviewed Excel workbook with configurable versioned mapping now. Vendor template is a later mapping, not a coding or generic-export gate. Generated/downloaded remains distinct from vendor import acknowledgment.
