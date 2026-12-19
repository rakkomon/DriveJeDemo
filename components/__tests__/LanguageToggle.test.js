import { render, screen, fireEvent } from "@testing-library/react";
import { LanguageProvider } from "@/lib/LanguageContext";
import LanguageToggle from "../LanguageToggle";

beforeEach(() => window.localStorage.clear());

function renderToggle(initialLanguage = "en") {
  return render(
    <LanguageProvider initialLanguage={initialLanguage}>
      <LanguageToggle />
    </LanguageProvider>
  );
}

test("shows BM as the target language when starting in English", () => {
  renderToggle("en");
  expect(screen.getByRole("button")).toHaveTextContent("BM");
});

test("switches label after a click, starting from Bahasa Malaysia", () => {
  renderToggle("bm");
  const button = screen.getByRole("button");
  expect(button).toHaveTextContent("EN");

  fireEvent.click(button);
  expect(button).toHaveTextContent("BM");
});
