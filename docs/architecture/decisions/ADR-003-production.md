# Explicit production release and operator access

Status: proposed for pilot, 8 November 2026.

Decision: Use the existing production project with environment and deployment-context guards, scoped identities and typed operator confirmation. Keep local dev blocked from production.

Alternatives rejected: An environment flag alone does not authorize production actions. Creating another production project splits learner identity and requires unnecessary synchronization.

Consequences and verification: Current operator scripts deliberately reject production; implement and test the controlled runner before using the future runbook. No deployment is authorized by this document. See ../go-live-runbook.md.


Owner revision: localhost staging uses driveje-school-portal. No Vercel deploy before go-live week, when portal.driveje.com is configured. Stop first for owner/Gerald confirmation of the live website branch. Operator uses an owner-created temporary key outside the repo, interactive typed confirmation, and same-day console revocation even on failure. A managed-identity operator runner is deferred. Vercel runtime credentials are separate. See ../go-live-runbook.md.

