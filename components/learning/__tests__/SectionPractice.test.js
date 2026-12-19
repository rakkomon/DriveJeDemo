import { fireEvent, render, screen, within } from "@testing-library/react";
import { LearningLanguageProvider } from "@/lib/learning/LearningLanguageContext";
import { getSection } from "@/lib/learning/practiceBank";
import SectionPractice from "../SectionPractice";
import LearningLanguageToggle from "../LearningLanguageToggle";
import TheoryModuleRoute from "@/app/learning/theory/[moduleId]/page";

beforeEach(() => window.localStorage.clear());
test.each(["a", "b", "c"])("section %s completes 25 questions, preserves state across language, reviews mistakes and retries", id => {
  const section = getSection(id);
  render(<LearningLanguageProvider initialLanguage="en"><LearningLanguageToggle /><SectionPractice section={section} /></LearningLanguageProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Start practice · 25 questions →" }));
  section.questions.forEach((q, index) => {
    expect(screen.getByRole("heading", { name: q.prompt.en })).toBeVisible();
    const options = within(screen.getByRole("group", { name: "Answer choices" })).getAllByRole("button");
    const answerId = index === 0 ? q.options.find(o => o.id !== q.correctOptionId).id : q.correctOptionId;
    fireEvent.click(options[q.options.findIndex(o => o.id === answerId)]);
    expect(options.every(o => o.disabled)).toBe(true);
    expect(screen.getByRole("status")).toHaveTextContent(q.explanation.en);
    if (index === 0) {
      fireEvent.click(screen.getByRole("button", { name: "Toggle language" }));
      expect(screen.getByRole("heading", { name: q.prompt.bm })).toBeVisible();
      expect(screen.getByRole("status")).toHaveTextContent(q.explanation.bm);
      expect(within(screen.getByRole("group", { name: "Pilihan jawapan" })).getAllByRole("button").find(o => o.getAttribute("aria-pressed") === "true")).toHaveTextContent(answerId.toUpperCase());
      expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "1");
      fireEvent.click(screen.getByRole("button", { name: "Tukar bahasa" }));
    }
    fireEvent.click(screen.getByRole("button", { name: index === 24 ? "See results →" : "Next question →" }));
  });
  expect(screen.getByTestId("attempt-score")).toHaveTextContent(/^24$/);
  expect(screen.getAllByRole("article")).toHaveLength(1);
  expect(screen.getByRole("heading", { name: "Results by topic" })).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
  expect(screen.getByRole("heading", { name: section.questions[0].prompt.en })).toBeVisible();
});

test.each([1, 2, 3, 4, 5, 6])("chapter %s routes to translated expandable notes, not the old quiz", async number => {
  const page = await TheoryModuleRoute({ params: Promise.resolve({ moduleId: `KPP-G-0${number}` }) });
  const { container } = render(<LearningLanguageProvider initialLanguage="en"><LearningLanguageToggle />{page}</LearningLanguageProvider>);
  expect(screen.getByRole("heading", { name: "Chapter notes" })).toBeVisible();
  expect(screen.queryByRole("group", { name: /choices/i })).not.toBeInTheDocument();
  expect(container.querySelectorAll("details").length).toBeGreaterThanOrEqual(6);
  const summary = container.querySelector("summary"); const english = summary.textContent;
  fireEvent.click(screen.getByRole("button", { name: "Toggle language" }));
  expect(screen.getByRole("heading", { name: "Nota bab" })).toBeVisible();
  if (number !== 3) expect(summary.textContent).not.toBe(english);
});
