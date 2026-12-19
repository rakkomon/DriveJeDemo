import { fireEvent, render, screen } from "@testing-library/react";
import { LearningLanguageProvider } from "@/lib/learning/LearningLanguageContext";
import LearningHeader from "../LearningHeader";

jest.mock("next/navigation", () => ({
  usePathname: () => "/learning/theory",
}));

beforeEach(() => window.localStorage.clear());

test("owns stable links back to the student and school areas", () => {
  render(
    <LearningLanguageProvider initialLanguage="en">
      <LearningHeader />
    </LearningLanguageProvider>
  );

  // The logo is the way back to the student area; the rest live behind the menu.
  expect(screen.getByRole("link", { name: "DriveJe!" })).toHaveAttribute("href", "/");

  fireEvent.click(screen.getByRole("button", { name: "Menu" }));

  expect(screen.getByRole("link", { name: "For driving schools" })).toHaveAttribute("href", "/schools");
  expect(screen.getByRole("link", { name: "How It Works" })).toHaveAttribute(
    "href",
    "/how-it-works"
  );
  expect(screen.getByRole("link", { name: "Learning" })).toHaveAttribute(
    "aria-current",
    "page"
  );
});

test("uses one target-language button alongside the menu, and sticks to the top", () => {
  const { container } = render(
    <LearningLanguageProvider initialLanguage="en">
      <LearningHeader />
    </LearningLanguageProvider>
  );

  expect(container.querySelector("header")).toHaveClass("sticky");

  const toggle = screen.getByRole("button", { name: "Toggle language" });
  expect(toggle).toHaveTextContent("BM");
  fireEvent.click(toggle);
  expect(toggle).toHaveTextContent("EN");
  expect(window.localStorage.getItem("driveje.language")).toBe("bm");
});
