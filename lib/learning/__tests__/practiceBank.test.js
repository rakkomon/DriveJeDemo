import fs from "fs";
import path from "path";
import { getAllSections, getSection, getQuestion } from "../practiceBank";
import { drawMock, scoreAttempt, breakdown, mockConfig } from "../practiceBank/attempt";
import { topicLabels } from "../practiceBank/catalog";
import { getChapterNotes } from "../chapterNotes";

test("75 unique bilingual questions have valid option IDs, topics and usable images without internal metadata", () => {
  const questions = getAllSections().flatMap(s => s.questions);
  expect(questions).toHaveLength(75);
  expect(new Set(questions.map(q => q.id)).size).toBe(75);
  for (const section of getAllSections()) expect(section.questions).toHaveLength(25);
  for (const q of questions) {
    expect(q.options.map(o => o.id).sort()).toEqual(["a", "b", "c"]);
    expect(q.options.some(o => o.id === q.correctOptionId)).toBe(true);
    for (const language of ["bm", "en"]) {
      for (const text of [q.prompt[language], q.explanation[language], topicLabels[q.topic][language], ...q.options.map(o => o[language])]) expect(text.length).toBeGreaterThan(0);
    }
    for (const image of [q.image, ...q.options.map(o => o.image)].filter(Boolean)) {
      expect(image.src).toBeTruthy();
      expect(fs.existsSync(path.join(process.cwd(), "public", image.src))).toBe(true);
      expect(image.alt.bm).toBeTruthy(); expect(image.alt.en).toBeTruthy();
    }
    if (q.format === "meaning_to_image") expect(q.options.every(o => o.image?.src)).toBe(true);
    if (q.format.startsWith("image_to_")) expect(q.image.src).toBeTruthy();
    expect(JSON.stringify(q)).not.toMatch(/"(?:internal|verify|reviewStatus|source|spec)":/);
  }
  expect(getSection("z")).toBeNull(); expect(getSection(null)).toBeNull();
  expect(getQuestion("A01").id).toBe("A01"); expect(getQuestion("missing")).toBeNull();
});

test("mock draws 70 unique questions in the DriveJe 20/25/25 mix without mutating the bank", () => {
  const sections = getAllSections();
  const before = JSON.stringify(sections);
  const questions = drawMock(sections);
  expect(questions).toHaveLength(70); expect(new Set(questions.map(q => q.id)).size).toBe(70);
  expect(Object.fromEntries(breakdown(questions, {}, "section").map(([key, value]) => [key, value.total]))).toEqual({ A: 20, B: 25, C: 25 });
  expect(JSON.stringify(sections)).toBe(before);
  expect(mockConfig.durationSeconds).toBe(4500); expect(mockConfig.passScore).toBe(56);
});

test("scoring uses option IDs through option reordering, identical text, and unanswered questions", () => {
  const questions = getSection("b").questions.map(q => ({ ...q, options: [...q.options].reverse().map(o => ({ ...o, bm: "same", en: "same" })) }));
  const answers = Object.fromEntries(questions.slice(0, 10).map(q => [q.id, q.correctOptionId]));
  expect(scoreAttempt(questions, answers)).toBe(10);
  expect(breakdown(questions, answers).reduce((n, [, value]) => n + value.correct, 0)).toBe(10);
});

test("all six chapter notes have paired translations and relevant practice links, without quiz/source data", () => {
  let total = 0;
  for (let number = 1; number <= 6; number++) {
    const notes = getChapterNotes(`KPP-G-0${number}`);
    expect(notes.related).toEqual(number === 1 ? ["a", "b", "c"] : number === 2 ? ["c"] : ["b"]);
    for (const lesson of notes.lessons) {
      total++;
      for (const language of ["bm", "en"]) { expect(lesson.title[language]).toBeTruthy(); expect(lesson.body[language]).toBeTruthy(); }
    }
    expect(JSON.stringify(notes)).not.toMatch(/"(?:questions|source|internal)":/);
  }
  expect(total).toBe(44);
});
