import { render, screen, waitFor } from "@testing-library/react";
import { fireEvent } from "@testing-library/react";
import { LanguageProvider, useLanguage } from "../LanguageContext";
import { LANGUAGE_STORAGE_KEY } from "../languagePreference";

function TestConsumer() {
  const { language, toggleLanguage, t } = useLanguage();
  return (
    <div>
      <span data-testid="language">{language}</span>
      <span data-testid="translated">{t("hero.headline")}</span>
      <button onClick={toggleLanguage}>toggle</button>
    </div>
  );
}

beforeEach(() => window.localStorage.clear());

test("defaults to Bahasa Malaysia", () => {
  render(
    <LanguageProvider>
      <TestConsumer />
    </LanguageProvider>
  );

  expect(screen.getByTestId("language")).toHaveTextContent("bm");
  expect(screen.getByTestId("translated")).toHaveTextContent(
    "Cari sekolah memandu. Bandingkan harga. Tempah kelas."
  );
});

test("toggles to English and back", () => {
  render(
    <LanguageProvider>
      <TestConsumer />
    </LanguageProvider>
  );

  fireEvent.click(screen.getByText("toggle"));
  expect(screen.getByTestId("language")).toHaveTextContent("en");
  expect(screen.getByTestId("translated")).toHaveTextContent(
    "Find a driving school. Compare prices. Book a lesson."
  );

  fireEvent.click(screen.getByText("toggle"));
  expect(screen.getByTestId("language")).toHaveTextContent("bm");
});

test("syncs document.documentElement.lang when the language toggles", () => {
  render(
    <LanguageProvider>
      <TestConsumer />
    </LanguageProvider>
  );

  expect(document.documentElement.lang).toBe("bm");

  fireEvent.click(screen.getByText("toggle"));
  expect(document.documentElement.lang).toBe("en");

  fireEvent.click(screen.getByText("toggle"));
  expect(document.documentElement.lang).toBe("bm");
});

test("respects an initialLanguage override", () => {
  render(
    <LanguageProvider initialLanguage="en">
      <TestConsumer />
    </LanguageProvider>
  );

  expect(screen.getByTestId("language")).toHaveTextContent("en");
});

test("persists a toggled language choice to the shared storage key", async () => {
  render(
    <LanguageProvider>
      <TestConsumer />
    </LanguageProvider>
  );

  fireEvent.click(screen.getByText("toggle"));
  await waitFor(() => expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("en"));
});

test("restores a saved language preference on mount, overriding the default", async () => {
  window.localStorage.setItem(LANGUAGE_STORAGE_KEY, "en");

  render(
    <LanguageProvider>
      <TestConsumer />
    </LanguageProvider>
  );

  expect(await screen.findByTestId("language")).toHaveTextContent("en");
});

test("throws when used outside a LanguageProvider", () => {
  const consoleError = jest.spyOn(console, "error").mockImplementation(() => {});

  function BrokenConsumer() {
    useLanguage();
    return null;
  }

  expect(() => render(<BrokenConsumer />)).toThrow(
    "useLanguage must be used within a LanguageProvider"
  );

  consoleError.mockRestore();
});
