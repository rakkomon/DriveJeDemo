import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { LearningLanguageProvider, useLearningLanguage } from "../LearningLanguageContext";
import { LANGUAGE_STORAGE_KEY } from "../../languagePreference";

function Consumer() {
  const { language, setLanguage, t } = useLearningLanguage();
  return (
    <div>
      <span>{language}</span>
      <span>{t("learning.dashboard.title")}</span>
      <button type="button" onClick={() => setLanguage("bm")}>BM</button>
      <button type="button" onClick={() => setLanguage("en")}>EN</button>
    </div>
  );
}

beforeEach(() => window.localStorage.clear());

test("defaults to Bahasa Malaysia, matching the site-wide default", () => {
  render(
    <LearningLanguageProvider>
      <Consumer />
    </LearningLanguageProvider>
  );

  expect(screen.getByText("Pusat Pembelajaran DriveJe!")).toBeInTheDocument();
});

test("persists a language choice under the shared, site-wide storage key", async () => {
  render(
    <LearningLanguageProvider>
      <Consumer />
    </LearningLanguageProvider>
  );

  fireEvent.click(screen.getByRole("button", { name: "EN" }));
  expect(screen.getByText("DriveJe! Learning Hub")).toBeInTheDocument();
  await waitFor(() =>
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("en")
  );
});

test("picks up a language preference saved from the marketing pages", async () => {
  window.localStorage.setItem(LANGUAGE_STORAGE_KEY, "en");

  render(
    <LearningLanguageProvider>
      <Consumer />
    </LearningLanguageProvider>
  );

  expect(await screen.findByText("DriveJe! Learning Hub")).toBeInTheDocument();
});

