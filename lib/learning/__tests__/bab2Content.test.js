import { bab2Lessons, bab2Questions } from "../bab2Content";
import { getPublishedQuestions, getSourceById, getTheoryModuleById } from "../learningContentService";

test("has six bilingual drafts and one resolvable syllabus source without contract extensions", () => {
  expect(bab2Lessons).toHaveLength(6);
  for (const lesson of bab2Lessons) {
    expect(lesson.verificationStatus).toBe("source_checked");
    expect(lesson.titleBM && lesson.titleEN && lesson.bodyBM && lesson.bodyEN).toBeTruthy();
    expect(lesson.sourceIds).toEqual(["SRC-KPP-G-2025"]);
    expect(getSourceById(lesson.sourceIds[0])).not.toBeNull();
    expect(lesson.estimatedMinutes).toBeGreaterThan(0);
  }
  expect(getTheoryModuleById("KPP-G-02").lessons).toBe(bab2Lessons);
});

test("covers every fact in lessons 1–5 once, with no bridge questions or invented page locators", () => {
  expect(bab2Questions).toHaveLength(26);
  const expected = bab2Lessons.slice(0, 5).flatMap(lesson => lesson.conceptIds).sort();
  expect(bab2Questions.flatMap(question => question.topicIds).sort()).toEqual(expected);
  for (const question of bab2Questions) {
    expect(question.topicIds).toHaveLength(1);
    expect(question.lessonId).not.toBe("KPP-G-02-L6");
    expect(question.options).toHaveLength(4);
    expect(new Set(question.options.map(option => option.id)).size).toBe(4);
    expect(question.options.some(option => option.id === question.correctAnswerId)).toBe(true);
    expect(question.sourceId).toBeTruthy();
    expect(getSourceById(question.sourceId)).not.toBeNull();
    expect(question.sourcePage).toBeNull();
    expect(question.sourceSection).toMatch(/^Bab 2 §/);
    expect(question.verificationStatus).toBe("source_checked");
    expect(question.licenceClasses).toEqual(["B2", "D", "DA"]);
    expect(question.questionBM && question.questionEN && question.explanationBM && question.explanationEN).toBeTruthy();
  }
  expect(JSON.stringify(bab2Questions)).not.toContain("NEEDS_VERIFICATION");
  expect(getPublishedQuestions()).toEqual([]);
});
