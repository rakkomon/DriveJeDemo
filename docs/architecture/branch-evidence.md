# Branch evidence
Origin fetched 8 November 2026. Dates retain the commit timezone and are not deployment dates.
| Branch | HEAD | Commit date |
| --- | --- | --- |
| portal-pilot | d8aecfa | 2026-11-06 16:17:42 +1000 |
| geraldo | ede7f1f | 2026-10-23 15:14:41 +0800 |
| website-demo-launch | ede7f1f | 2026-10-23 15:14:41 +0800 |
| school-portal | 083f6bd | 2026-10-20 02:48:58 +1000 |
| chore/security-updates | f17a51a | 2026-10-14 04:54:10 +1000 |
| app-beta | e722657 | 2026-10-14 00:09:33 +0800 |
| harresh/learning-section | 782d7c1 | 2026-09-25 22:27:28 +1000 |
| main | 543bae7 | 2026-08-03 22:05:30 +0800 |
Most likely website branch is website-demo-launch, TO CONFIRM. Its history includes public launch f8824a2, deferred Admin loading 8b1fb8e, marketing changes a1d6446/d247a14, booking wording f6e54bc and fee cap ede7f1f. Its vercel.json disables app-beta and school-portal automatic deployments. geraldo has the same commit and tree, so repository evidence cannot distinguish these deployment sources. origin/HEAD points to school-portal but does not identify Vercel production configuration.
Code overrides older notes:
- Candidate and app-beta both write top-level payments in lib/app/createEnrolment.js. A payment subcollection is allowed by rules but is not their booking writer.
- Candidate firestore.rules is identical to portal-pilot. Deployed rules are unknown.
- Candidate lib/launchDate.js defaults fictional schools on; real bookings require NEXT_PUBLIC_DEMO_SCHOOLS=false and NEXT_PUBLIC_BOOKING_OPEN=true. Production values were not inspected.
- Candidate pricing charges 10% capped at 15000 sen in addition to school price. Owner correction sets pilot fee to zero and SST to 8%; the combined pilot writer must explicitly use that policy. Stage amounts/triggers still need Metro's answer.
- Legacy portal routes call lib/portal/serverAuth.js, which checks a schoolId claim without active membership reads. New staff routes use lib/server/portalAuth.js.
- docs/portal/user-stories.md uses older A/I IDs. The supplied numbered specification is now copied to docs/product/stories.md and governs the revised task mapping.

Read-only path comparison from common ancestor 083f6bd found no paths changed on both pinned branches. See branch-integration.md for the proposed local pilot branch and semantic integration work. Before any go-live step, the owner must confirm the actual deployment branch with Gerald.

