# Chapter showcase coverage — 23 September 2026

> Historical record of the pre-restructure preview. For the current Learn / Practise / Mock routes and counts, see [practice-coverage.md](practice-coverage.md).

The six theory routes now provide 99 original Malay practice questions. These are broad, fixed showcase sets with summaries, immediate explanations, topic results, mistake review and retry. They are separate from the instructor-reviewed publication bank and do not represent full syllabus completion or exam readiness. Scores stay in the mounted page only.

| Chapter | Questions | Coverage |
| --- | ---: | --- |
| 1 | 20 | Licence classes; LDL purpose, validity and supervision; PDL/CDL; foreign licences and OKU; signs, markings and signals; vehicle limits; hazards; KEJARA purpose |
| 2 | 15 | Existing approved showcase retained: ethics; integrity and corruption; laws and safety; restricted substances; attendance and appearance; respectful conduct |
| 3 | 16 | Defensive driving/IPDA; CITO; blind spots; following distance; overtaking and being overtaken; manoeuvres and junctions; collision prevention |
| 4 | 16 | Urban pedestrians; rural hazards and motorcycles; tolls and highways; tunnels; night visibility; rain, flood, fog and crosswinds; breakdowns and punctures |
| 5 | 16 | Fuel and electric energy; motorcycle checks; oils and hydraulic fluids; cooling and washer systems; battery and lights; tyres, wipers and hoses; servicing |
| 6 | 16 | Rider protection; seat belts/head restraints; child restraints/locks; ABS; airbags; scene safety; emergency help and incident information |

## Reference and source decisions

- [KPPTestMy simulation landing page](https://kpptestmy.com/simulation-test/) describes the test but directs users to its app for the actual questions. We did not inspect or reproduce its app question bank. Its linked [Section B](https://kpptestmy.com/section-b/) and [Section C](https://kpptestmy.com/section-c/) informed breadth; the previously inspected Section B set informed concise stems and answer feedback. No timed simulation was added.
- New questions have three choices and original wording. Chapter 2 retains its existing four-choice approved set. Sets combine facts, practical situations and misconceptions; they do not randomly omit a topic.
- Primary authoring material: the user's `C:/Users/harre/Downloads/work` KPP Gabungan Edisi Keempat 2025 extracts. The source text is imperfect, with duplicated text, broken font encodings and section boundaries. The repository stores authored questions and source pointers, not copies of the source documents.
- **Boundary corrections:** most Chapter 5 material is inside `bab4-s6.md`, following the Chapter 4 text. Chapter 6 rider equipment is in `bab6-s8.md` despite that filename/header describing emergency assistance; actual emergency material is near the end of `bab6-s7.md`. Filenames alone must not be used to judge chapter completeness.
- Each new question records the source file, identifiable section, extract page range and check date. Ranges are not asserted as exact printed question pages. Chapter 2 keeps its prior page/section citations.
- Licence-stage cross-checks: [JPJ PDL application](https://www.jpj.gov.my/pusat-media-3/informasi-perkhidmatan-jpj/pemandu/permohonan-lesen-memandu-percubaan-pdl/), [JPJ MyJPJ FAQ](https://myjpj.jpj.gov.my/faq), and [JPJ KEJARA FAQ](https://www.jpj.gov.my/pusat-media-3/soalan-lazim/soalan-lazim-kejara/). Earlier LDL checks remain documented in `lib/learning/bab1-review.md`.
- Avoided conflicting exam pass marks, licence-type counts, detailed foreign-licence conversion requirements, demerit penalties, universal service intervals and first-aid procedures. Broad preview questions do not establish current legal eligibility or teach medical intervention.

## What still separates this from complete chapters

1. Instructor/content-owner review of wording, distractors and source interpretation, especially damaged extract passages.
2. A complete subsection-by-subsection bank, including detailed licence/KEJARA rules, additional manoeuvres, emergency scenarios and model-specific maintenance. The showcase samples these subject areas; it does not cover every fact.
3. Reviewed, permitted diagrams for signs, road markings, junctions and mechanical parts; English question sets if bilingual learning is required.
4. New mobile visual acceptance checks and deployed-site verification. Automated route/interaction tests do not establish visual correctness on a phone.

## Automated checks

`ChapterPreviews.test.js` checks all six catalog counts, unique question IDs/stems, answer validity, source pointers, topic breadth and question coverage for every new chapter summary. It completes Chapters 3–6 and checks adjacent links. Chapter 1 tests cover a mixed-score attempt and retry; existing Chapter 2 tests cover resume, mistakes and perfect results.

Validation on 23 September: all 47 Jest suites / 194 tests passed; `npm run build` successfully generated all six chapter routes. No localhost server was started and no deployment was performed. The earlier `DriveJeWebsite-learning-merged.zip` has not been regenerated and does not include this expansion.
