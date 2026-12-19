import { render, screen } from "@testing-library/react";
import { usePathname } from "next/navigation";
import { LearningLanguageProvider } from "@/lib/learning/LearningLanguageContext";
import LearningNavigation from "../LearningNavigation";

jest.mock("next/navigation", () => ({ usePathname: jest.fn() }));

beforeEach(() => window.localStorage.clear());

test.each([
  ["/learning", "Overview"],
  ["/learning/theory/KPP-G-01", "KPP notes"],
  ["/learning/practice/a", "Section A"],
  ["/learning/practice/b", "Section B"],
  ["/learning/practice/c", "Section C"],
  ["/learning/colour-recognition", "Colour blindness"],
  ["/learning/road-signs/practice", "Road Signs Practice"],
  ["/learning/videos", "Learning Videos"],
  ["/learning/mock-test", "KPP Mock Test"],
])("keeps all six destinations and marks the current section at %s", (path, label) => {
  usePathname.mockReturnValue(path);
  render(<LearningLanguageProvider initialLanguage="en"><LearningNavigation /></LearningLanguageProvider>);
  expect(screen.getAllByRole("link")).toHaveLength(9);
  expect(screen.getByRole("link", { name: label })).toHaveAttribute("aria-current", "page");
  expect(screen.getAllByRole("link").filter(link => link.hasAttribute("aria-current"))).toHaveLength(1);
});
