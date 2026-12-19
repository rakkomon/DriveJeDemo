import { fireEvent, render, screen, within } from "@testing-library/react";
import Bab1Practice from "../Bab1Practice";
import { LearningLanguageProvider } from "@/lib/learning/LearningLanguageContext";
import content from "@/lib/learning/bab1Practice";

test("Chapter 1 preview completes its broader set, reviews mistakes and resets on retry", async () => {
  window.localStorage.clear();
  const page = <Bab1Practice />;
  render(<LearningLanguageProvider initialLanguage="en">{page}</LearningLanguageProvider>);
  expect(screen.getByText(/Pratonton draf/)).toBeVisible();
  expect(screen.queryByRole("link", { name: "Previous chapter" })).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Next chapter" })).toHaveAttribute("href", "/learning/theory/KPP-G-02");
  fireEvent.click(screen.getByRole("button", { name: `Mula latihan · ${content.questions.length} soalan →` }));
  content.questions.forEach((q, i) => {
    expect(screen.getByRole("heading", { name: q.question })).toBeVisible();
    const choices = within(screen.getByRole("group", { name: "Pilihan jawapan" })).getAllByRole("button");
    expect(choices).toHaveLength(3);
    fireEvent.click(choices[i === 0 ? (q.correct + 1) % q.options.length : q.correct]);
    expect(choices.every(choice => choice.disabled)).toBe(true);
    expect(screen.getByRole("status")).toHaveTextContent(q.explanation);
    expect(screen.getByRole("status")).not.toHaveTextContent("Rujukan:");
    fireEvent.click(screen.getByRole("button", { name: i === content.questions.length - 1 ? "Lihat keputusan →" : "Soalan seterusnya →" }));
  });
  expect(screen.getAllByRole("article")).toHaveLength(1);
  expect(screen.getByText(`daripada ${content.questions.length} soalan`)).toBeVisible();
  expect(screen.getAllByText(String(content.questions.length - 1)).length).toBeGreaterThan(0);
  fireEvent.click(screen.getByRole("button", { name: "Cuba semula" }));
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
  expect(screen.getByRole("heading", { name: content.questions[0].question })).toBeVisible();
});

test("preview questions have unique options and valid source-backed answer records", () => {
  expect(content.questions).toHaveLength(20);
  expect(new Set(content.questions.map(q => q.id)).size).toBe(20);
  for (const q of content.questions) {
    expect(new Set(q.options).size).toBe(3);
    expect(q.options[q.correct]).toBeTruthy();
    expect(q.explanation).toBeTruthy();
    expect(q.context[0]).toBeTruthy();
    expect(q.sourceFile).toMatch(/^bab1-s\d+\.md$/);
    expect(q.sourceSection).toBeTruthy();
  }
});
