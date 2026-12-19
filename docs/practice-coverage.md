# DriveJe learning restructure — 25 September 2026

## Implemented structure

| Area | Route | Content and behaviour |
| --- | --- | --- |
| Learn | `/learning/theory/KPP-G-01` through `KPP-G-06` | 44 expandable BM/EN topic summaries; no chapter quizzes |
| Practise A | `/learning/practice/a` | 25 questions: signs, signals and markings; 23 image-based |
| Practise B | `/learning/practice/b` | 25 questions: safe driving and road situations; 4 motorcycle-specific (16%) |
| Practise C | `/learning/practice/c` | 25 questions: licensing, KEJARA and driver conduct |
| Mock | `/learning/mock-test` | 70 unique questions: 20 A + 25 B + 25 C; 75 minutes; target 56/70 |

A/B/C are **DriveJe practice groups**, not official JPJ sections. The mock explicitly labels its mix as DriveJe's. The existing marketing pages, road-sign activity, colour check and videos retain their content and functionality. Learning header controls now have 44 px minimum tap height.

Practice reuses the existing yellow/black ChapterPractice styling: overview, single question, immediate verdict and explanation, results by topic, mistake review, retry. Meaning-to-image questions show image choices rather than answer-name captions. All new UI copy uses translation keys or paired BM/EN fields. Question IDs and option IDs are stable; scoring never uses option text or display index. Language changes preserve answers, order, progress and timer.

The mock shuffles once on start/retry and keeps the draw in React state. A wall-clock deadline handles background-tab throttling. Flags and jump navigation do not reveal correctness. Manual submission requires confirmation; expiry submits automatically. Unanswered questions count as incorrect. Results include section/topic breakdowns and a weakest-section link. Reloading or leaving the mounted page ends the attempt; only the pre-existing language preference is stored.

## Code map

- `lib/learning/practiceBank/sectionA.json`, `sectionB.json`, `sectionC.json`: supplied 25-question banks. Wording, IDs and answers retained; A enriched with missing images and bilingual image descriptions.
- `lib/learning/practiceBank/index.js`: server-side public projection. Internal review/source/spec fields are excluded before data reaches client components.
- `lib/learning/practiceBank/catalog.js`, `images.js`, `attempt.js`: translated topics, neutral alt text, configurable mock counts and ID-based scoring.
- `components/learning/SectionPractice.js`, `PracticeQuestion.js`, `PracticeResults.js`, `MockTest.js`: shared presentation and attempt behaviour.
- `lib/learning/chapterNotes.js`, `components/learning/TheoryModulePage.js`: bilingual chapter notes. Existing BM summaries retained; English counterparts added. Only notes and public chapter titles are passed to the client.
- `lib/learning/practiceTranslations.js`: new interface strings.

Chapter 1 links to A/B/C; Chapter 2 to C; Chapters 3–6 to B. The old 99-question chapter banks and components remain recoverable in Git and in the repository, but are no longer the theory route experience. The recovery commit is `8b61956`.

## Coverage of the supplied bank

| Section | Topic counts |
| --- | --- |
| A | Prohibitory 9; speed 2; mandatory 1; priority 2; warning 4; temporary 1; lights 3; markings 2; categories 1 |
| B | Defensive 5; following distance 2; overtaking 2; vulnerable users 3; conditions 6; highways 2; emergencies 3; equipment 2 |
| C | Classes 3; LDL 6; stages 2; licence types 2; eligibility 1; test format 1; KEJARA 4; ethics 6 |

The explicit 25/25/25 implementation request supersedes the document's older 30-question A and 80-question acceptance figures. These are starter sets, not a claim of full syllabus coverage. Chapter 5 maintenance is represented in notes but is thin in the supplied practice bank; growing that coverage is a content task, not a routing change. Do not increase mock draw counts beyond available questions.

## Images and provenance

Reviewed visually on 25 September 2026. Existing assets remain unmodified.

| Assets | Provenance | Rights / review status |
| --- | --- | --- |
| Existing `public/learning/road-signs/*.png` used by A | Previously extracted from the user-supplied ATJ 2A/85 (Pindaan 2019); see `lib/learning/road-signs-review.md` | Existing source watermark retained; public-use permission not established |
| `practice/give-way.png` | ATJ PDF page 111, printed page 107, RP13 | Source supplied by user; no public-use licence established |
| `practice/junction.png` | ATJ PDF page 116, printed page 112, WD3 | Same |
| `practice/right-bend.png`, `slippery.png`, `pedestrian.png`, `warning.png` | ATJ PDF page 117, printed page 113: WD10a, WD13, WD14, WD16 | Same |
| `practice/narrows.png` | ATJ PDF page 118, printed page 114, WD20 | Same |
| `practice/roadworks.svg`, `red-left-arrow.svg`, `double-white.svg`, `yellow-box.svg` | Original DriveJe schematic artwork for this build | No third-party artwork copied; instructional drawings, not certified sign manufacturing artwork |

All ten previously image-incomplete A questions now have visuals, including the two missing A14 options. The four custom SVGs depict the specified scenarios. Neutral bilingual descriptions describe shapes, arrows, numbers and markings; they avoid naming the tested rule. Optional absent B/C illustrations are omitted, not rendered as broken images.

## Content review still required before a public release

The supplied questions remain internally marked `draft`; an implementation/test pass is not an instructor or legal accuracy approval. Internal notes are never shown to learners. No reviewer identity, approval date or usage licence has been invented.

- **C17–C19, KEJARA:** the [JPJ demerit overview](https://www.jpj.gov.my/semakan-demerit-2/) and [2022 JPJ statement](https://www.jpj.gov.my/wp-content/uploads/2022/11/Kenyataan-Media-KEJARA.pdf) describe a first-20-point warning. The [JPJ KEJARA FAQ](https://www.jpj.gov.my/pusat-media-3/soalan-lazim/soalan-lazim-kejara/) instead describes first-20-point suspension. The supplied answer is retained for review; resolve this official-source discrepancy against the current rule and printed textbook before publication. C19 should be narrowed to CDL when editorial changes are approved.
- Recheck legal ages, LDL durations, licence eligibility and test figures against dated primary sources. The build uses the user's specified 70/75/56 configuration; it does not turn A/B/C into official test sections.
- Review the English notes and paired question translations with an instructor, especially specialist ethics terminology and emergency advice.
- Confirm public image permissions or replace the ATJ crops with cleared artwork. The supplied ATJ document itself is marked for JKR internal use.
- Expand underrepresented topics deliberately; keep new IDs unique and add the BM and EN text together.

## Verification

Jest covers all 75 records, required asset existence, paired text/alt fields, internal-data exclusion, option-ID scoring under reordered/identical-text choices, 70-question draw uniqueness, notes routing, complete A/B/C runs, mistake review/retry, language persistence, expiry and the exact 55/56 pass boundary. Legacy marketing and road-sign tests remain in the suite.

Validation: 50 Jest suites / 214 tests passed; production build passed with all three practice routes and all six notes routes generated. Network access was needed for the existing Google Fonts configuration.

Responsive browser checks: A and B complete runs at 320 px; C complete run and retry at 414 px; language changes preserve progress/results. Every answer control checked in those runs was at least 44 px and no horizontal overflow was detected. The mock was started, answered, flagged, jumped to question 70, translated and submitted with 69 unanswered questions; results correctly showed one correct answer and 69 mistakes. Its countdown and question placement were checked at 320, 375 and 414 px. The dashboard was checked at all three widths. Broader real-device testing, including repeating every complete set at every width, remains a follow-up.

| Page / width | Finding | Fix |
| --- | --- | --- |
| Learning header, 320–414 px | Existing menu/language controls were below 44 px high | Learning-only minimum-height styling; marketing unchanged |
| Mock, 375 px | Scrolling to a question hid the countdown | Sticky timer; replaced the mock container's scroll-trapping overflow with clip |
| Mock, 320–414 px | Sticky timer initially overlapped the focused question | More specific 160 px scroll margin; verified question top below timer |
| Practice overview, English | Single-question topics read “1 questions” | Separate translated singular count |

A real-phone and instructor review remains distinct from desktop responsive emulation.
