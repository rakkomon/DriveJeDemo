import { fireEvent, render, screen, within } from "@testing-library/react";
import TheoryModuleRoute from "@/app/learning/theory/[moduleId]/page";
import { LearningLanguageProvider } from "@/lib/learning/LearningLanguageContext";
import { chapterPreviews } from "@/lib/learning/chapterPreviews";
import { chapterPreviewCatalog } from "@/lib/learning/chapterPreviewCatalog";
import { getTheoryModules } from "@/lib/learning/learningContentService";
import ChapterPractice from "../ChapterPractice";

test("every chapter has broad coverage, valid answers, original IDs and traceable explanations", () => {
  const ids = new Set();
  const stems = new Set();
  expect(Object.keys(chapterPreviews)).toEqual(getTheoryModules().map(module => module.id));
  for (const [id, content] of Object.entries(chapterPreviews)) {
    expect(content.questions).toHaveLength(chapterPreviewCatalog[id].questionCount);
    const topics = new Set(content.questions.map(q => q.topic));
    expect(topics.size).toBeGreaterThanOrEqual(6);
    for (const q of content.questions) {
      expect(ids.has(q.id)).toBe(false);
      expect(stems.has(q.question)).toBe(false);
      ids.add(q.id); stems.add(q.question);
      expect(new Set(q.options).size).toBe(q.options.length);
      expect(q.options.length).toBe(id === "KPP-G-02" ? 4 : 3);
      expect(Number.isInteger(q.correct)).toBe(true);
      expect(q.options[q.correct]).toBeTruthy();
      expect(q.explanation).toBeTruthy();
      expect(q.context.length).toBeGreaterThan(0);
      expect(q.source).toBeTruthy();
      if (id !== "KPP-G-02") {
        expect(q.sourceFile).toMatch(/^bab\d-s\d+\.md$/);
        expect(q.sourceSection).toBeTruthy();
        expect(q.sourcePageRange[1]).toBeGreaterThanOrEqual(q.sourcePageRange[0]);
      }
    }
    // New chapter summaries must all have questions, not just headings.
    if (chapterPreviewCatalog[id].number >= 3) {
      expect([...topics].sort()).toEqual(content.lessons.map(lesson => lesson.title).sort());
    }
  }
  expect(ids.size).toBe(99);
  expect(new Set(chapterPreviews["KPP-G-01"].questions.map(q => q.topic))).toEqual(new Set([
    "Kelayakan & kelas lesen", "Asas LDL", "Tempoh LDL", "PDL & CDL", "Lesen negara lain & OKU",
    "Tanda & tindakan", "Lampu isyarat", "Had kenderaan", "Jenis isyarat", "Mengenal hazard", "Sistem KEJARA",
  ]));
});

test.each(["KPP-G-03", "KPP-G-04", "KPP-G-05", "KPP-G-06"])("%s opens, completes and links to adjacent chapters", async id => {
  window.localStorage.clear();
  const content = chapterPreviews[id];
  const number = chapterPreviewCatalog[id].number;
  const page = <ChapterPractice content={content} chapter={{ number, title: getTheoryModules()[number - 1].officialTitleBM, description: chapterPreviewCatalog[id].bm, preview: true, previous: `/learning/theory/KPP-G-0${number - 1}`, next: number < 6 ? `/learning/theory/KPP-G-0${number + 1}` : null }} />;
  render(<LearningLanguageProvider initialLanguage="en">{page}</LearningLanguageProvider>);
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(getTheoryModules()[number - 1].officialTitleBM);
  expect(within(screen.getByRole("list", { name: "Topik dalam latihan" })).getAllByRole("listitem")).toHaveLength(new Set(content.questions.map(q => q.topic)).size);
  expect(screen.getByRole("link", { name: "Previous chapter" })).toHaveAttribute("href", `/learning/theory/KPP-G-0${number - 1}`);
  if (number < 6) expect(screen.getByRole("link", { name: "Next chapter" })).toHaveAttribute("href", `/learning/theory/KPP-G-0${number + 1}`);
  else expect(screen.queryByRole("link", { name: "Next chapter" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: `Mula latihan · ${content.questions.length} soalan →` }));
  content.questions.forEach((q, i) => {
    expect(screen.getByRole("heading", { name: q.question })).toBeVisible();
    const choices = within(screen.getByRole("group", { name: "Pilihan jawapan" })).getAllByRole("button");
    fireEvent.click(choices[q.correct]);
    expect(screen.getByRole("status")).toHaveTextContent(q.explanation);
    expect(screen.getByRole("status")).not.toHaveTextContent("Rujukan:");
    expect(choices.every(choice => choice.disabled)).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: i === content.questions.length - 1 ? "Lihat keputusan →" : "Soalan seterusnya →" }));
  });
  expect(screen.getByText("Tiada kesilapan")).toBeVisible();
  expect(screen.queryAllByRole("article")).toHaveLength(0);
});
