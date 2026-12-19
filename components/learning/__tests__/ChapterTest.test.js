import { fireEvent, render, screen } from "@testing-library/react";
import { LearningLanguageProvider } from "@/lib/learning/LearningLanguageContext";
import { getPublishedQuestions } from "@/lib/learning/learningContentService";
import ChapterTest from "../ChapterTest";

jest.mock("../../../lib/learning/learningContentService", () => ({
  ...jest.requireActual("../../../lib/learning/learningContentService"),
  getPublishedQuestions: jest.fn(),
}));

const fixture = Array.from({ length: 12 }, (_, index) => ({
  id: `fixture-${index}`, moduleId: "KPP-G-02", verificationStatus: "published",
  questionBM: `Soalan ${index}`, questionEN: `Fixture question ${index}`,
  options: ["a", "b", "c", "d"].map(id => ({ id, labelBM: `Pilihan ${id}`, labelEN: `Option ${id}` })),
  correctAnswerId: "b", explanationBM: "Penjelasan latihan.", explanationEN: "Practice explanation.",
  sourceId: "SRC-KPP-G-2025", sourceSection: "Bab 2 §1", sourcePage: null,
  lastVerifiedAt: "2026-09-09", topicIds: ["BAB2-F-001"],
}));

beforeEach(() => { window.localStorage.clear(); getPublishedQuestions.mockReturnValue(fixture); });
afterEach(() => jest.restoreAllMocks());

function mount(language = "en") {
  render(<LearningLanguageProvider initialLanguage={language}><ChapterTest moduleId="KPP-G-02" /></LearningLanguageProvider>);
}

test("gates fewer than ten published questions without blocking other chapters", () => {
  getPublishedQuestions.mockReturnValue([...fixture.slice(0, 9), { ...fixture[9], moduleId: "KPP-G-03" }]);
  mount();
  expect(screen.queryByRole("button", { name: "Start chapter practice" })).not.toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent(/continue to other chapters/);
});

test("reveals explanation and citation only after one answer and prevents changing it", () => {
  mount();
  fireEvent.click(screen.getByText("Start chapter practice"));
  expect(screen.queryByText("Practice explanation.")).not.toBeInTheDocument();
  expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
  fireEvent.click(screen.getByText("Option a"));
  expect(screen.getByText("Not quite")).toBeVisible();
  expect(screen.getByText("Practice explanation.")).toBeVisible();
  expect(screen.getByRole("complementary", { name: "Source" })).toBeVisible();
  expect(screen.getByText("Option b")).toBeDisabled();
});

test.each([7, 8])("scores ten unique questions correctly at %i/10 and keeps the gate soft", correct => {
  const random = jest.spyOn(Math, "random").mockReturnValue(0.25);
  mount();
  fireEvent.click(screen.getByText("Start chapter practice"));
  expect(random).toHaveBeenCalled();
  const seen = new Set();
  for (let i = 0; i < 10; i++) {
    seen.add(screen.getByText(/Fixture question/).textContent);
    fireEvent.click(screen.getByText(i < correct ? "Option b" : "Option a"));
    fireEvent.click(screen.getByText(i === 9 ? "See result" : "Next question"));
  }
  expect(seen.size).toBe(10);
  expect(screen.getByText(`Your score: ${correct}/10`)).toBeVisible();
  expect(screen.getByRole("status")).toHaveTextContent(correct >= 8 ? /reached the practice target/ : /still continue/);
  fireEvent.click(screen.getByText("Try another set"));
  expect(screen.getByText("Question 1 of 10")).toBeVisible();
  expect(screen.queryByText(/Your score:/)).not.toBeInTheDocument();
  expect(Object.keys(window.localStorage)).toEqual(["driveje.language"]);
  expect(window.sessionStorage.length).toBe(0);
});

test("renders question and feedback in BM", () => {
  mount("bm");
  fireEvent.click(screen.getByText("Mulakan latihan bab"));
  fireEvent.click(screen.getByText("Pilihan b"));
  expect(screen.getByText("Betul")).toBeVisible();
  expect(screen.getByText("Penjelasan latihan.")).toBeVisible();
  expect(screen.getByRole("complementary", { name: "Sumber" })).toBeVisible();
});
