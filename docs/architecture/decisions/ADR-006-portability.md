# Stateless commands and explicit ownership

Status: proposed for pilot, 8 November 2026.

Decision: Keep commands as {db,actor,payload,now} functions with injected services. Scope school-owned records and use per-resource scheduling guards, append-only ledger and outbox.

Alternatives rejected: UI-local business state cannot coordinate concurrent staff. A global reservation document becomes a hotspot. Rewriting in SQL now would delay pilot proof.

Consequences and verification: Firestore adapters can later become SQL repositories. Use tenant foreign keys, unique receipts and time-range exclusion constraints while preserving command semantics. See ../data-model.md.

