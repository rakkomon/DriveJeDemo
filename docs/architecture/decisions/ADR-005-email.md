# Resend transactional email adapter

Status: proposed for pilot, 8 November 2026.

Decision: Propose Resend behind an injectable delivery adapter, using a verified DriveJe subdomain, provider idempotency and durable receipts. Keep Auth sign-in emails with Firebase.

Alternatives rejected: Firebase Auth is not a general transactional email service. A personal Gmail sender lacks the desired application delivery controls. SES is a viable future alternative but adds setup and operational complexity for this pilot.

Consequences and verification: Owner approves provider, sender domain and processing terms. SPF/DKIM plus monitored DMARC and bounce handling are release checks; deliverability is not guaranteed. See ../automations.md.


Owner revision: do not set up Resend or send real transactional email until go-live week. Use a fake adapter and emulator events before then. See ../costs.md for volume assumptions and budget.

