# Staff notifications and beta payment integration

Implementation and next-phase plan, 20 October 2026. Branch: `school-portal`.

## Delivered in this commit

The bell opens **Notifications**, with a role-specific unread badge. **Today** shows up to three current action cards, prioritizing instructor acceptance and assignment issues; the inbox contains the complete list. **Message drafts** remains a separate outbound-copy feature. A notification is not an assignment: reading it never accepts a learner, resolves a payment or books a lesson.

| Trigger/state | Recipient | Destination | Completion |
| --- | --- | --- | --- |
| New unpaid booking | School admin | Specific Booking inbox request | School accepts, declines or request expires |
| School accepted; awaiting payment | School admin, informational | Payments | Payment confirmed or booking expires |
| Confirmed payment, nominated instructor | Nominated instructor | Specific New learners request | Accept, decline, reassignment or loss of eligibility |
| Paid but missing/inactive/unqualified nominee, or declined | School admin | Needs assignment for learner | Suitable reassignment |
| Instructor accepted | Admin update; instructor next-step card | Assignment / learner profile / schedule | Next-step card closes when an upcoming lesson exists |
| Later stage paid | Current instructor, informational | Learner profile | Reversal or reassignment removes outdated action |
| Stage payment reversed | Admin and current instructor | Assignment review / learner profile | Payment repaired; future lesson review remains a separate responsibility |

Only the correct demo recipient can mark its notification read. Mark all read affects only that recipient. Read timestamps survive reload. Resolved notifications retain history but lose their action target. Superseded instructor requests cannot be accepted through an old notification. Declining still needs a reason and preserves enrolment/payment. No automatic acceptance or external email/push delivery was added.

After acceptance, a missing prerequisite opens the learner profile. Once prerequisites are met, **Schedule learner** opens the booking dialog; all existing server-independent demo checks still run on booking. A future lesson suppresses the initial scheduling prompt, not the learner's subsequent progress or ability to schedule additional lessons. This is a deliberate initial follow-up policy, not a complete recurring lesson reminder system.

## Code and persistence

```text
app.js (browser storage / role / routing)
  -> notifications.js (reconcile role-specific inbox + read receipts)
    -> acceptance.js (payment-triggered assignment transitions)
      -> operations.js -> model.js (existing school / teaching rules)

notifications-ui.js -> bell destination, inbox, Today cards
lib/portal/paymentEventContract.cjs -> pure future-integration validator
```

`notifications.js` returns a cloned state and reconciles notifications after domain commands and at migration. Stable semantic IDs use request/event identity + recipient, so retries do not duplicate inbox records. Each record includes school/enrolment/recipient IDs, type, title/body, structured internal target, createdAt, readAt, resolvedAt, status and actionable. State changes resolve obsolete targets; if a condition reopens, its read state resets. Read receipts and action resolution are independent. Acceptance notifications contain eligibility and no amounts/references. There is one fictional admin identity; production needs individual admin recipients and individual receipts.

Notification schema 1 is added to existing version-2 localStorage without deleting data. Current actionable state is backfilled; it does not manufacture historical messages for every old state. Previously accepted opening assignments do not generate acceptance congratulations. Local multi-tab updates are not transactional and can race; browser role checks are demonstration logic, not a production security boundary.

## Verified beta model and integration gap

Read-only inspection of `origin/app-beta` at `e7226578708cf8d6145d70390c84378f22d5684f`:

- `lib/app/enrolment.js`: one payment document per enrolment, using the enrolment ID. Stores `amount`, `schoolAmount`, `serviceFee`, `status`, `method`, `paidAt`.
- The school accepting an enrolment can make it `active` while payment is merely `due`. **Never infer paid from enrolment.status.**
- `lib/app/createEnrolment.js`: the existing server-owned creation path writes enrolment and payment together. A paid test enrolment is a server-enabled localhost test path, not proof of provider settlement.
- Beta pricing is full upfront payment, including service fee; the portal demo has two/three sample instalments. The four demo licence packages are not a synchronized beta catalogue.

Therefore the bridge must use the authenticated backend's verified payment ledger and an explicit saved funding plan. Do not watch a learner's browser callback, localStorage, success page or client-supplied `paid: true`. Do not map a full payment to instalment zero or compare the full all-in amount with a sample stage amount.

## Next-phase architecture and order of implementation

1. Agree the funding model and canonical school/enrolment IDs. Save an immutable package/funding snapshot on enrolment with currency, licence ID, full/staged mode, service-fee allocation, stage IDs and amounts. Reconcile beta `BFULL` vs demo `B Full`. Backfill old records explicitly; do not invent snapshot IDs for historical money.
2. Keep a single authoritative payment ledger. If beta and portal use the same backend/database, invoke a shared payment-domain handler in that backend. A separate public HTTP hop is unnecessary. If they are separate deployments/projects, add the authenticated internal endpoint described below and a durable producer outbox.
3. A provider webhook authenticates the provider, verifies settlement/order ownership and records the payment. Atomically persist a normalized event/outbox row with the ledger transition. Persist a durable producer revision per payment; use server timestamps, not caller-supplied ordering.
4. Consumer validates the envelope against the server-loaded order/snapshot and environment. In a transaction, deduplicate source event AND provider transaction identity, check revision/current state, apply payment entitlement, create a single pending assignment (or admin assignment issue), audit and staff inbox/outbox records. If school acceptance or enrolment data is missing, preserve the paid evidence in an exception/pending queue until reconciled; do not auto-accept the school or discard the payment.
5. Instructor API authenticates Firebase staff membership and school scope, checks nominee/activity/version, and transacts acceptance/decline. A stale request returns a conflict. Separate read-receipt commands never change assignment state.
6. Read projections/listeners feed the portal bell, Today cards and learner view. Outbox workers send optional email/push with retry/delivery keys. A delivery failure must not hide the in-app request or roll back payment. Learner confirmation/status notifications join the same domain events later, with separate learner-safe payloads.
7. Before staging rollout, run emulator integration tests for concurrency, replay, cross-school/role access, duplicate provider transactions with different event IDs, reversed/late/out-of-order events and booking races. Only then connect a named staging project. Preserve the production guard; no connection to `driveje-9fb19` in this demo change.

```text
Beta provider webhook -> verified payment ledger + producer outbox (atomic)
                                 |
                   shared handler OR authenticated internal API
                                 |
     consumer transaction: event receipt + entitlement + assignment
                          + audit + staff inbox + delivery outbox
                                 |
                Instructor bell / Today / New learners
                                 |
                accept / decline -> API transaction
                                 |
              eligibility + atomic slot reservation -> lesson
```

A separate API is proposed at `POST /api/internal/payment-events`, but **is not implemented/exposed by this commit**. Use service identity/OIDC or a verified signed body with key rotation, timestamp and replay window. Choose one transport with the deployment owner. Never ship a shared secret in client JS or accept a user ID token as permission to assert settlement. Validate schema after authentication; cap request size, rate-limit and log only correlation IDs/redacted errors. The existing demo server rejects all `/api/*` requests.

For an internal API: return 200 for already-processed identical events, 202 only after durable receipt/queueing, 401/403 for authentication/authorization failures, 409 for identity/revision conflicts, 422 for unsupported/invalid contracts, and 5xx for transient failures. The producer retries transient failures with backoff and dead-letter monitoring; permanent conflicts require reconciliation. Provider-webhook acknowledgement policy is separate and depends on the selected provider.

## Version 1 payment event contract

`lib/portal/paymentEventContract.cjs` exports `validatePaymentEvent(input, expectedOrder)` and `paymentEventKeys(event)`. This commit supplies a tested pure validator, not signature verification, persistence, a provider adapter or a working API. `expectedOrder` MUST come from authenticated server storage; passing the submitted envelope as expectedOrder defeats validation. Call paymentEventKeys only on the validated result.

```json
{
  "schemaVersion": 1,
  "source": "driveje-beta",
  "type": "PaymentConfirmed",
  "environment": "staging",
  "eventId": "producer-event-001",
  "provider": "example-provider",
  "transactionId": "provider-transaction-001",
  "paymentId": "enrolment-001",
  "schoolId": "school-001",
  "enrolmentId": "enrolment-001",
  "packageSnapshotId": "snapshot-001",
  "settlement": "full",
  "stageId": null,
  "currency": "MYR",
  "amountSen": 198000,
  "paymentRevision": 1,
  "occurredAt": "2026-10-20T00:00:00.000Z"
}
```

Example money is fictional. Full settlement requires stageId null; instalment requires an explicit stage ID and matching expected amount. School, enrolment, payment, snapshot, environment, provider, settlement, currency and amount must match the trusted order. The producer obtains transaction/event IDs from its verified ledger, never from the learner. All money is integer sen. Only allowlisted fields return from validation; `verified: true` and contact fields have no authority and are discarded.

Three distinct logical dedupe keys are provided: environment/source/provider/event ID, environment/provider/transaction ID, and environment/payment ID/revision. Persist their canonical hash or another safe database key; they are not direct Firestore path strings. Compare the stored semantic payload before treating a reused key as harmless. A different event ID with the same transaction must not create another credit/request. Revision ordering must never regress a refunded/reversed payment to paid; that requires current-state checks in the transaction, not this shape validator.

Version 1 intentionally accepts only PaymentConfirmed. Define and test full/partial refund, chargeback and reversal contracts separately before enabling them; unsupported types fail closed. The existing manual demo void remains local. No silent conversion from full settlement into staged entitlement is implemented; that policy is a required integration decision.

## Verification and handoff

Commands: `npm run test:demo` (43 tests including lifecycle and contract), `npm test -- --runInBand` (356 existing app tests). Browser checks cover admin-before-payment notification, paid instructor notification, read-versus-pending after reload, exact learner deep link, acceptance and remaining prerequisite card. Additional role/reassignment/reversal isolation is covered by automated tests. The instructor inbox was visually checked at 390x844 with matching document/content widths (no horizontal overflow). Screenshots: [Today](screenshots/notifications-today.png) and [mobile inbox](screenshots/notifications-mobile.png).

Colleague launch: stop old server, `git pull origin school-portal`, `npm run portal:demo`, open http://127.0.0.1:4181/portal and refresh. No Firebase credentials needed for this demo.

Walkthrough: Reset demo as admin -> bell -> Adam booking -> Accept -> Payments -> record Adam's first payment. Switch to Rahim: Today and bell show Adam. Mark read and reload: New learners still shows one pending request. Review learner -> Accept: old alert resolves; registration blocker appears. Reassigning creates a new request for the new instructor and closes the old actionable alert. Duplicate payment replay does not create another notification. Message drafts stays separate.

Remaining production work: funding-policy alignment, immutable order snapshots, provider integration, authenticated endpoints, shared persistence and permissions, outbox workers/delivery monitoring, concurrency tests, real staging auth, deployment and security review. There is no live beta-to-portal connection yet and no claim of production-ready automation.
