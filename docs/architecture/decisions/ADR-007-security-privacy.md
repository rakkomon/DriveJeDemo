# Least privilege and minimal learner identity

Status: proposed for pilot, 8 November 2026.

Decision: Require verified ID tokens and current membership, monitor App Check at custom APIs without rejecting requests for missing/invalid App Check tokens during the pilot, separate restricted identity from public/instructor documents, and allowlist logs and audit fields.

Alternatives rejected: Role claims alone survive deactivation until refresh. Client-side field hiding cannot protect readable documents. Collecting identity at initial browsing adds unjustified exposure.

Consequences and verification: Pilot privacy schedule requires legal approval. Contact data serves booking/communication; identity only follows first payment for registration; financial receipts support reconciliation. Restrict access by task. Retention duration for each category, deletion/erasure rights, legal holds, finance obligations and cross-border processors remain counsel decisions. Add retentionClass and reviewAt metadata, an access log and audited deletion/anonymization workflow after approval. Never invent a statutory duration. Enrollment deletion cannot blindly erase financial evidence. Use TLS, managed encryption, least-privilege IAM and server-only secrets. Require request size limits, rate limits, origin/CORS policy, safe errors, invite-token hashing/expiry and revocation tests. Log no bearer tokens, IC/passport, private keys or invitation URLs. App Check adds abuse protection and does not replace authorization. Enforcement is outside the pilot and requires a future decision after metrics review. Debug tokens remain local. Reference https://firebase.google.com/docs/app-check/web/recaptcha-enterprise-provider .


Owner revision: only authorized Metro school admins enter/view IC/passport; learner and instructor access are denied. No document photos. Story 5.8 CSV exports default to no identity, with explicit admin inclusion audited before release. Store source and status history for later analytics, but no analytics dashboard now. See ../data-model.md.

