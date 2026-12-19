# Metro pilot architecture
Prepared 8 November 2026. Target Friday 4 December 2026 supersedes the older three-week schedule in docs/handoff. This is an implementation plan; no feature or deployment is completed by these documents.
Work in C:/Users/harre/Projects/DriveJe-Portal on portal-pilot at d8aecfa. Website baseline is origin/website-demo-launch at ede7f1f, TO CONFIRM; origin/geraldo is identical. The owner authorized this provisional baseline. See [branch evidence](branch-evidence.md).
One Firebase project per environment serves all apps. Confirmed staging is driveje-school-portal, accessed by website and portal running on localhost. Production remains driveje-9fb19. Metro processes only website learners; walk-ins stay in MyDiims. Metro collects payments and records them in the portal. Online collection and Flutter follow later.
Website and portal call authenticated server commands. Each command commits business changes, audit metadata and outbox events together. The worker sends email from committed outbox records. A future gateway adapter verifies provider events before invoking payment commands; Flutter will use the same API.
Current membership-aware staff commands are reusable. Legacy lesson/enrolment routes use a weaker claims-only helper, website duplicate prevention reads outside a transaction, and lessons lack atomic clash protection. These gaps must be closed before the pilot.
The numbered [stories](../product/stories.md) now define the exact pilot scope. Planning corrections exclude walk-ins and automatic 24h/24h/48h timers, include week-3 Excel exports, and set the pilot fee to zero with 8% SST. Nothing deploys to Vercel before go-live week. Each staging rules/index deployment needs a fresh yes. Outbox/email run against emulators with fake delivery until go-live; App Check is monitor-only. Portal hosting is planned for portal.driveje.com. Before any go-live step, stop and confirm the website production branch with the owner and Gerald. See [local integration proposal](branch-integration.md) and [cost assumptions](costs.md).

Read [booking contract](booking-contract.md), [data model](data-model.md), [rules merge](rules-merge.md), [automations](automations.md), [go-live runbook](go-live-runbook.md), [tasks](pilot-tasks.md) and [questions](open-questions.md). Seven decision records are under decisions/.
The acceptance journey is website request → office inbox → school acceptance → payment recorded → nominated instructor request → instructor acceptance → eligible lesson booking. Reading a notification never accepts a learner. Instructors see neither money nor identity numbers.

```mermaid
flowchart LR
  website["Learner website"] -->|ID token and App Check monitoring| api["Server commands"]
  portal["School portal"] -->|ID token and App Check monitoring| api
  flutter["Flutter later"] -.-> api
  gateway["Payment gateway later"] -.-> verify["Verified provider adapter"]
  verify -.-> api
  api -->|Atomic business state and outbox| db[("Firestore per environment")]
  db --> worker["Outbox worker"]
  worker --> email["Transactional email"]
  worker -->|Delivery receipts and retries| db
  auth["Firebase Auth"] --> website
  auth --> portal
```

