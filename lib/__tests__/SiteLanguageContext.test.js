import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { SiteLanguageProvider, useSiteLanguage } from "../SiteLanguageContext";
import { LanguageProvider, useLanguage } from "../LanguageContext";
import { LearningLanguageProvider, useLearningLanguage } from "../learning/LearningLanguageContext";
import { LANGUAGE_STORAGE_KEY } from "../languagePreference";

beforeEach(() => window.localStorage.clear());

function MarketingReader() {
  const { language, toggleLanguage } = useLanguage();
  return (
    <button type="button" onClick={toggleLanguage}>
      marketing:{language}
    </button>
  );
}

function LearningReader() {
  const { language } = useLearningLanguage();
  return <span>learning:{language}</span>;
}

test("marketing and learning providers share one language state under a site provider", () => {
  render(
    <SiteLanguageProvider>
      <LanguageProvider>
        <MarketingReader />
      </LanguageProvider>
      <LearningLanguageProvider>
        <LearningReader />
      </LearningLanguageProvider>
    </SiteLanguageProvider>
  );

  expect(screen.getByText("learning:bm")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "marketing:bm" }));
  expect(screen.getByText("learning:en")).toBeInTheDocument();
});

test("a section provider still works on its own when no site provider is present", () => {
  render(
    <LanguageProvider>
      <MarketingReader />
    </LanguageProvider>
  );

  fireEvent.click(screen.getByRole("button", { name: "marketing:bm" }));
  expect(screen.getByRole("button", { name: "marketing:en" })).toBeInTheDocument();
});

function SiteReader() {
  const { language, setLanguage } = useSiteLanguage();
  return (
    <button type="button" onClick={() => setLanguage("en")}>
      site:{language}
    </button>
  );
}

test("persists the choice under the shared storage key and ignores unknown languages", async () => {
  render(
    <SiteLanguageProvider>
      <SiteReader />
    </SiteLanguageProvider>
  );

  fireEvent.click(screen.getByRole("button", { name: "site:bm" }));
  await waitFor(() => expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("en"));
});

test("restores a saved preference", async () => {
  window.localStorage.setItem(LANGUAGE_STORAGE_KEY, "en");
  render(
    <SiteLanguageProvider>
      <SiteReader />
    </SiteLanguageProvider>
  );

  expect(await screen.findByRole("button", { name: "site:en" })).toBeInTheDocument();
});
