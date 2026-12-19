import { render, screen } from "@testing-library/react";
import { LearningLanguageProvider } from "@/lib/learning/LearningLanguageContext";
import SourceCitation from "../SourceCitation";

beforeEach(() => window.localStorage.clear());

test("shows a resolved source, precise supplied locator and review date visibly", () => {
  render(<LearningLanguageProvider initialLanguage="en"><SourceCitation sourceId="SRC-KPP-G-2025" sourcePage={101} sourceSection="Bab 2 §2.6" lastVerifiedAt="2026-09-09" /></LearningLanguageProvider>);
  expect(screen.getByRole("complementary", { name: "Source" })).toBeVisible();
  expect(screen.getByText(/Jabatan Pengangkutan Jalan/)).toBeVisible();
  expect(screen.getByText("Page 101")).toBeVisible();
  expect(screen.getByText("Bab 2 §2.6")).toBeVisible();
  expect(screen.getByText(/2026-09-09/)).toBeVisible();
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
});

test("does not invent an exact page for the supplied Bab 2 range", () => {
  render(<LearningLanguageProvider initialLanguage="bm"><SourceCitation sourceId="SRC-KPP-G-2025" /></LearningLanguageProvider>);
  expect(screen.getByText(/100–103/)).toBeVisible();
  expect(screen.getByText("Tarikh semakan tidak tersedia.")).toBeVisible();
});

test("makes a missing reference explicit", () => {
  render(<LearningLanguageProvider initialLanguage="en"><SourceCitation sourceId="missing" /></LearningLanguageProvider>);
  expect(screen.getByText(/Source reference unavailable/)).toBeVisible();
});
