# ADR-008 — Schools are the operational tenant
Status: proposed for implementation, 11 November 2026. Supersedes the campus model in ADR-001/006 and the original week-2 plan only after reviewed migration.

Decision: Metro Subang and Metro Puchong are independent school tenants. Remove campusId from the v3 contract and new operational entities. Optional organizationId is metadata only; no brand-wide access. Use school-scoped memberships and an explicit school context, verified on every API/transaction/read. One person may have distinct memberships/roles in each school.

Why: the office operates one location as one school; grouping campuses inside a tenant would retain unwanted sibling visibility. Rejected: a cosmetic switcher over the current single-school claim, global organization admin access, or one shared user/password.

Consequences: current portalMemberships/{uid}, claims, invitations, StaffContext, school rules, package/campus guards, class IDs, active guard references, importer, exports and fixtures need coordinated changes. Shared-instructor collision checks cannot be assumed from separate school calendars; keep automatic scheduling out until a private cross-school resource guard is designed.

Migration: freeze affected writes, approved old-school/campus→school mapping, separate memberships and versioned packages, deterministic migration receipts, reconcile learner/seat/quote/outbox counts, cut over website and portal together. Ambiguous ownership is quarantined; immutable history is retained via restricted provenance mapping. Repeat-safe rollback preserves new ledger/events, not destructive whole-database restore.

Acceptance: same UID with different school roles; stale tabs/switch caches; revocation scoped to one membership; last-admin safety; no organization query bypass; school A/B direct/API denial; migration replay and unknown-campus tests.

Unchanged: identity accounts, strict server ownership checks, pricing arithmetic and immutable financial history. Full plan: [revision 2](../revision-2.md#4-remove-campuses-one-operation--one-school).


Owner amendment, 12 November 2026: Older-format production migration is removed: there are no real booked learners. Refactor code/fixtures, exclude flagged test records, reuse explicitly confirmed existing school IDs; archive test data only with owner approval.
