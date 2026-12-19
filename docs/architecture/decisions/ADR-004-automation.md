# Outbox with v2 worker and scheduled recovery

Status: proposed for pilot, 8 November 2026.

Decision: Commit eligibility and durable outbox events together, process with a Cloud Functions v2 worker in asia-southeast1 and sweep retries with a scheduled function. Keep commands idempotent.

Alternatives rejected: Sending email in a transaction can duplicate side effects. Raw database triggers without an outbox obscure business events. Vercel Hobby frequency is unsuitable; Cloud Tasks adds infrastructure that can wait until volume justifies it.

Consequences and verification: Blaze and provider budget need approval. Booking and instructor-request emails plus failure visibility are pilot requirements; policy timers follow. See ../automations.md.


Owner revision: emulator worker and fake sender only before go-live. Provision Functions/Blaze in go-live week. Business timers 3.2/3.6/4.8 are outside pilot; durable retry recovery still supports required 3.7 receipts and 3.9 booking emails. Cost envelope and assumptions are in ../costs.md.

