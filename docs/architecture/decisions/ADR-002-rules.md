# One ruleset with compatible rollout

Status: proposed for pilot, 8 November 2026.

Decision: Maintain one explicit-path ruleset for both clients. Preserve existing learner profile/progress/quote/review writes and signup behavior during the pilot; move them to server endpoints afterward. Use sanitized documents for instructor access.

Alternatives rejected: Deploying portal-only rules without website regression risks signup and progress loss. Generic school subcollection allowances can expose future private collections.

Consequences and verification: Test old and new client behavior, tenant isolation and direct writes. Capture deployed production rules later before an approved rollout. See ../rules-merge.md.


Owner revision: use additive rules for the pilot. Ask immediately before every staging rules/index deployment to driveje-school-portal. App Check is monitor-only. See ../rules-merge.md.

