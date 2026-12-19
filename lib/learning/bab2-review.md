# Bab 2 implementation and review notes

23 September 2026: the same approved 15 questions now use the shared six-chapter preview flow, including a topic coverage list, source citations and expanded immediate explanations. User approval of the mock is distinct from instructor review; the UI labels the set as a draft preview.

## Approved practice integration — 2026-09-10

The user approved the final combined mock and requested repository integration and a push to `harresh/learning-section`. The baseline is now Geraldo's `434e352`, fast-forwarded before integration.

`Bab2Practice.js` serves the six summaries and 15-question Malay practice set at `/learning/theory/KPP-G-02`. It uses the existing font variables, shared navigation and language preference, scoped styles, fixed option C progress, immediate feedback, topic totals, and missed-answer explanations. Practice content is explicitly Malay even when surrounding navigation is English. Results are local to the mounted page; returning to the summary preserves the attempt and retry resets it.

`bab2Practice.json` is the approved mock content, based on direct visual review of KPP pages 100–103 and the user's final HTML. Source mappings remain internal. No visible page citations or car are rendered. This is practice material, not an official question bank or a claim of full exam readiness.

The earlier source-checked drafts and generic ChapterTest below are retained as unpublished work, not promoted into the public content service. The dedicated approved practice is separate. The notes below document that earlier draft stage and do not describe the current Bab 2 page.

Date: 2026-09-09. Baseline: `1aa842d` (Learning Hub UI), built on Geraldo's `b3a58c5`.

## Content provenance

The only syllabus input used for the authored lessons/questions was the 31-fact list in the supplied `codex-prompt-bab2.md`. The `Downloads/work` directory was inventoried, and its manifest inspected; its extracted chapter bodies and images were not imported, read as authoring sources, or staged. The syllabus itself was not independently checked. `source_checked` here records checking against the supplied facts, not independent verification or instructor approval. Publication still requires instructor review.

The source's authority, title, dates and reliability tier are the metadata requested by the supplied prompt. No statutory source was added. Akta Perubatan 1971 is mentioned only as named by the supplied syllabus fact, with that attribution in the lesson and explanation. No `NEEDS_VERIFICATION` strings were added because no additional legal authority was asserted.

## Deliberate resolutions of conflicting requirements

- 26 one-fact questions cover all 26 facts in lessons 1–5. The prompt's 12–15 maximum cannot coexist with full fact coverage and one rule per item. The user was asked about this conflict; 26 was the stated default, preserving a 10-question attempt.
- Each question carries exactly one fact ID. Lesson 6's five bridging facts produce no questions.
- The facts provide only pages 100–103, with no subsection-to-page mapping. `sourcePage` remains `null`; citations explicitly disclose this range and pending exact mapping. No guessed page numbers were stored.
- The six concise lessons contain original explanations and reflection prompts. The displayed data estimates use 150 words/minute, rounded up against the longer language. They are shorter than 4–6 minutes of reading; they were not padded or assigned inflated durations to meet that target. Additional reading material needs further supplied facts or a separate editorial decision. Reflection time is not included in the reading estimate.
- No contract fields were added. Lessons use `sourceIds` (plural), as required by the existing model. Their citation date comes from the module's `lastVerifiedAt`; the chapter is identified in the footer. Questions already have singular `sourceId`, `sourceSection`, `sourcePage` and `lastVerifiedAt` fields.
- Data is authored in `bab2Content.js` and re-exported through the existing `staticLearningContent.js` collections. Chapters 1 and 3–6 retain their original records.

## Runtime behaviour

The chapter route filters lessons to `published` before rendering. The test independently selects that module's published questions and requires a pool of at least 10. Actual Bab 2 lessons/questions remain `source_checked`, so public users see pending content, not an enabled draft test. No review bypass or preview publication flag was introduced.

Once reviewed records are published, the test shuffles without replacement and selects 10 questions. Each answer locks once selected, then reveals correctness, the explanation, correct answer and citation. The result uses an 80% practice target. The next-chapter link remains outside the test and available regardless of score. Retrying creates a fresh in-memory attempt. Neither scores nor answers are stored; the existing language preference is unchanged.

Component tests use explicitly synthetic published fixtures to exercise the full flow without publishing the real drafts.

## Human review needed

1. Verify the supplied fact extraction, source metadata and exact page locations against the book.
2. Review both languages, especially the scope of candidate rules about alcohol and the narrow medical exception; these are not presented as general medical/legal guidance.
3. Review question quality, difficulty and distractors with a qualified instructor.
4. Decide whether to expand lessons with additional permitted material or accept the shorter honest reading estimates.
5. Approve publication separately. Do not change records to `published` merely to make a preview interactive.

## File tree

```text
app/learning/theory/[moduleId]/page.js
  └─ filters published lessons → TheoryModulePage
       ├─ LessonList → LessonViewer → SourceCitation
       └─ ChapterTest → published question pool → feedback → SourceCitation

lib/learning/staticLearningContent.js
  ├─ chapters 1, 3–6 (unchanged)
  └─ bab2Content.js
       ├─ six bilingual lesson drafts
       ├─ 26 bilingual question drafts
       └─ one syllabus source

lib/learning/learningTranslations.js
  └─ citation and practice UI labels (BM + EN)
```
