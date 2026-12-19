# One versioned booking contract

Status: proposed for pilot, 8 November 2026.

Decision: Adopt shared v2 server commands and immutable package snapshots with a distinct booking, ledger and assignment lifecycle. Preserve old records as read-only older-format views.

Alternatives rejected: Separate app-specific writers and silent bulk migration create incompatible histories. Polling across app databases is unnecessary with one database per environment.

Consequences and verification: Website release baseline remains TO CONFIRM. Approved commercial terms and staged acceptance tests gate publication. See ../booking-contract.md.


Owner revision: pilot serviceFeeSen is zero and SST is 8%; package stages are two to four and require Metro's answer. Website baseline stays TO CONFIRM. Local pilot branch integration is proposed only. See ../branch-integration.md.

