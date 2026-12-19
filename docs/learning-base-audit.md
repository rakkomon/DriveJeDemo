# Learning base audit — 18 September 2026

**23 September update:** all six chapters now have broad practice previews (99 questions total). See [current chapter coverage](chapter-preview-coverage.md). The audit below records the earlier integration state; the pending chapters now have showcase content, with full bank and instructor review still outstanding.

Integration branch: `codex/learning-merged-base`.
Combines Harresh's `695432e` with Geraldo's `8d8efe2` via a clean merge. This is a local integration, not confirmation of a production deployment.

## Checklist

| Request | Result in merged code |
| --- | --- |
| Make countdown clearly about the app | Done: launch label plus App Store / Google Play destinations. |
| Show solution heading on phone | Done; visually checked at 375px. |
| Remove repetitive Why DriveJe section | Done: separate Why and Problem sections removed; trust points live in Solution. |
| FAQ says launching in 2027, join waitlist now | Done in English and Malay. |
| DriveJe questions first | Done: product questions precede industry background. |
| Old way versus DriveJe differences at top | Done: comparison summaries above the two journeys in HowItWorksComparison. |
| Click DriveJe logo to return home; remove Students nav | Done: shared header uses home logo and menu navigation. |
| Student and school hook experiments | Still an experiment, not a validated conversion improvement. |

## Learning base delivered

- Chapter 2: six summaries, 15 Malay questions, answer locking, immediate explanations, topic results, mistake review and retry.
- Road signs: local preview of 15 signs, study mode, two quiz modes, random ten-question sets, bilingual choices and mistake review.
- Dashboard now distinguishes available Chapter 2 practice from road-sign preview and unfinished sections. Direct entry buttons appear before the cards.
- Theory-card badges wrap on narrow screens.
- Chapter 2 start/next/result focus now scrolls below the sticky header, fixing a reproduced mobile display bug.
- Shared navigation preserves Geraldo's menu and home logo.

## Still missing

- Reviewed lesson/question content for chapters 1 and 3–6.
- English Chapter 2 practice content; the interface identifies the existing set as Malay.
- Colour activity assets/content, video resources and a full mock-test question bank/session.
- Road-sign publication permissions: see `lib/learning/road-signs-review.md`. This is explicitly a local preview dataset; do not equate the working UI with public-release approval.
- Saved progress is deliberately outside this base. Existing repository guidance requires a separate account/data design before adding persistence.

## Three-hour finish plan

1. **0–45 min: acceptance pass.** Use the merged branch. Complete Chapter 2 once with mistakes, review results, retry; check both road-sign modes. Test 320px, 375px, 768px and desktop, EN/BM, menu open/close, logo home and back navigation. Fix only reproducible blockers.
2. **45–105 min: content pass.** Check the existing 15 Chapter 2 questions against supplied sources with the content owner. Confirm explanations, correct answers and Malay wording. Resolve road-sign permissions or exclude those assets from a public release. Keep unfinished modules explicitly pending.
3. **105–150 min: first-screen experiment.** Show each audience page for three seconds to someone unfamiliar with DriveJe, hide it, ask what it does, who it is for and what they would click. Suggested student copy: “Find your driving school. Start your licence journey.” CTA: “Join the 2027 waitlist.” School copy: “Help learners find your driving school.” CTA: “Register your school's interest.” Learning now says what practice exists and gives a direct start action. Validate both languages and actual phone screens.
4. **150–180 min: release check.** Run `npm test -- --runInBand` and `npm run build`, review the diff with Aldo, then deploy through the team's normal workflow once content is cleared. Verify the deployed URL separately.

Finish criterion: a learner can find a working practice set, answer, understand a mistake, finish and retry on their phone. Completing the entire KPP curriculum is later scope.

## Question-flow reference and three-second heuristic

[KPPTestMy](https://kpptestmy.com/) separates topics and question sets and reports answers immediately. Use that interaction pattern with DriveJe's reviewed questions: choose topic/set → one question → choose answer → correct answer and short explanation → Next → score and mistake review. No automatic three-second advance; readers control the pace. Do not copy its question bank or illustrations.

Three seconds is a useful clarity test, not a universal research cutoff. [Nielsen Norman Group](https://www.nngroup.com/articles/how-long-do-users-stay-on-web-pages/) describes frequent abandonment in 10–20 seconds and the importance of communicating value early. Test comprehension separately from loading speed. A hero should make audience, benefit and next action clear without relying on scrolling or an animation.

## Verification

The merged branch plus dashboard changes passed 45 Jest suites / 187 tests and the production build. Browser checks at 375px confirmed the dashboard entry, Chapter 2 answer feedback and solution heading. After the focus fix, a fresh mobile view confirmed the whole question appears below the sticky header. Other viewport sizes and the deployed site have not been visually verified in this audit.
