import { render, screen } from "@testing-library/react";
import { LanguageProvider } from "@/lib/LanguageContext";
import CredibilitySection from "../CredibilitySection";

beforeEach(() => window.localStorage.clear());

test("renders the BizPod grant credibility badge", () => {
  render(
    <LanguageProvider initialLanguage="en">
      <CredibilitySection />
    </LanguageProvider>
  );

  expect(screen.getByText("Backed by")).toBeInTheDocument();
  expect(screen.getByText("BizPod Grant")).toBeInTheDocument();
  expect(
    screen.getByText("Awarded by BizPod, the startup incubator at Taylor's University.")
  ).toBeInTheDocument();
});
