import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { LearningLanguageProvider } from "@/lib/learning/LearningLanguageContext";
import { getAllSections } from "@/lib/learning/practiceBank";
import { drawMock } from "@/lib/learning/practiceBank/attempt";
import MockTest from "../MockTest";
import LearningLanguageToggle from "../LearningLanguageToggle";

beforeEach(() => { window.localStorage.clear(); jest.useFakeTimers(); jest.spyOn(Math, "random").mockReturnValue(0.25); });
afterEach(() => { jest.useRealTimers(); jest.restoreAllMocks(); });
function start() {
  const sections = getAllSections();
  const questions = drawMock(sections);
  render(<LearningLanguageProvider initialLanguage="en"><LearningLanguageToggle /><MockTest sections={sections} /></LearningLanguageProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Start timed mock" }));
  return questions;
}
function submit() {
  fireEvent.click(screen.getByRole("button", { name: "Submit test" }));
  expect(screen.getByRole("alertdialog")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Submit now" }));
}
test("language, navigation and flag changes retain answers, order and deadline without feedback", () => {
  const questions = start(); const first = questions[0];
  const options = within(screen.getByRole("group", { name: "Answer choices" })).getAllByRole("button");
  fireEvent.click(options[1]);
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
  expect(options.every(o => !o.hasAttribute("data-state"))).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Flag question" }));
  act(() => jest.advanceTimersByTime(65000));
  expect(screen.getByRole("timer")).toHaveTextContent("73:55");
  fireEvent.click(screen.getByRole("button", { name: "Toggle language" }));
  expect(screen.getByRole("timer")).toHaveTextContent("73:55");
  expect(screen.getByRole("heading", { name: first.prompt.bm })).toBeVisible();
  const translated = within(screen.getByRole("group", { name: "Pilihan jawapan" })).getAllByRole("button");
  expect(translated[1]).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("button", { name: "Buang tanda" })).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(screen.getByRole("button", { name: "Tukar bahasa" }));
  fireEvent.click(screen.getByRole("button", { name: "Next", exact: true }));
  expect(screen.getByRole("heading", { name: questions[1].prompt.en })).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Previous", exact: true }));
  expect(within(screen.getByRole("group", { name: "Answer choices" })).getAllByRole("button")[1]).toHaveAttribute("aria-pressed", "true");
  submit();
  const score = first.options[1].id === first.correctOptionId ? 1 : 0;
  expect(screen.getByTestId("attempt-score")).toHaveTextContent(String(score));
  expect(screen.getAllByRole("article")).toHaveLength(70 - score);
  Math.random.mockReturnValue(0.8);
  fireEvent.click(screen.getByRole("button", { name: "New mock attempt" }));
  expect(screen.getByRole("timer")).toHaveTextContent("75:00");
  expect(screen.getByText("0 of 70 answered")).toBeVisible();
  expect(screen.getByRole("button", { name: "Flag question" })).toHaveAttribute("aria-pressed", "false");
  expect(drawMock(getAllSections())[0].id).not.toBe(first.id);
});

test("deadline auto-submits unanswered questions as wrong even after a background clock jump", () => {
  start();
  act(() => { jest.setSystemTime(Date.now() + 4500000); document.dispatchEvent(new Event("visibilitychange")); });
  expect(screen.getByRole("heading", { name: "Mock results" })).toBeVisible();
  expect(screen.getByTestId("attempt-score")).toHaveTextContent(/^0$/);
  expect(screen.getByRole("status")).toHaveTextContent("Time is up");
  expect(screen.getAllByRole("article")).toHaveLength(70);
  expect(screen.queryByRole("timer")).not.toBeInTheDocument();
});

test.each([55, 56])("the practice pass boundary is correct for %s of 70", correctCount => {
  const questions = start();
  for (let index = 0; index < correctCount; index++) {
    const q = questions[index];
    const choices = within(screen.getByRole("group", { name: "Answer choices" })).getAllByRole("button");
    fireEvent.click(choices[q.options.findIndex(o => o.id === q.correctOptionId)]);
    fireEvent.click(screen.getByRole("button", { name: "Next", exact: true }));
  }
  submit();
  expect(screen.getByTestId("attempt-score")).toHaveTextContent(String(correctCount));
  expect(screen.getByText(correctCount === 56 ? "Practice target reached" : "Keep practising")).toBeVisible();
  expect(screen.getAllByRole("article")).toHaveLength(70 - correctCount);
  fireEvent.click(screen.getByRole("button", { name: "Toggle language" }));
  expect(screen.getByTestId("attempt-score")).toHaveTextContent(String(correctCount));
  expect(screen.getAllByRole("article")).toHaveLength(70 - correctCount);
});
