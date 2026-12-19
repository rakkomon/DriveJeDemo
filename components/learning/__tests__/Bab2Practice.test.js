import { fireEvent, render, screen, within } from "@testing-library/react";
import Bab2Practice from "../Bab2Practice";
import { LearningLanguageProvider } from "@/lib/learning/LearningLanguageContext";
import content from "@/lib/learning/bab2Practice.json";

function setup() {
  window.localStorage.clear();
  return render(<LearningLanguageProvider><Bab2Practice /></LearningLanguageProvider>);
}

function answerAll(correct) {
  content.questions.forEach((q, i) => {
    const choices = within(screen.getByRole("group", { name: "Pilihan jawapan" })).getAllByRole("button");
    fireEvent.click(choices[correct ? q.correct : (q.correct + 1) % 4]);
    fireEvent.click(screen.getByRole("button", { name: i === 14 ? "Lihat keputusan →" : "Soalan seterusnya →" }));
  });
}

test("retains six summaries and resumes a locked answer without resetting progress", () => {
  const { container } = setup();
  expect(container.querySelectorAll("details")).toHaveLength(6);
  fireEvent.click(screen.getByRole("button", { name: "Mula latihan · 15 soalan →" }));
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
  fireEvent.click(within(screen.getByRole("group")).getAllByRole("button")[0]);
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "1");
  fireEvent.click(screen.getByRole("button", { name: "Kembali ke ringkasan" }));
  fireEvent.click(screen.getByRole("button", { name: "Sambung latihan →" }));
  expect(within(screen.getByRole("group")).getAllByRole("button")[0]).toBeDisabled();
});

test("reviews all missed answers and clears the attempt on retry", () => {
  setup();
  fireEvent.click(screen.getByRole("button", { name: "Mula latihan · 15 soalan →" }));
  answerAll(false);
  expect(screen.getAllByRole("article")).toHaveLength(15);
  expect(screen.getAllByText("Jawapan anda")).toHaveLength(15);
  expect(screen.getAllByText("Mengapa jawapan itu betul")).toHaveLength(15);
  fireEvent.click(screen.getByRole("button", { name: "Cuba semula" }));
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
});

test("perfect results show no erroneous review and preserve topic totals", () => {
  setup();
  fireEvent.click(screen.getByRole("button", { name: "Mula latihan · 15 soalan →" }));
  answerAll(true);
  expect(screen.getByText("Tiada kesilapan")).toBeVisible();
  expect(screen.queryAllByRole("article")).toHaveLength(0);
  expect(screen.getByText("3/3")).toBeVisible();
});
