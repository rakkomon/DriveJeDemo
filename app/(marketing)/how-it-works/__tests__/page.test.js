import { render, screen } from "@testing-library/react";
import { LanguageProvider } from "@/lib/LanguageContext";
import HowItWorksPage from "../page";

beforeEach(() => window.localStorage.clear());

test("renders the comparison and ends with the waitlist CTA", () => {
  render(
    <LanguageProvider initialLanguage="en">
      <HowItWorksPage />
    </LanguageProvider>
  );

  expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  expect(screen.getByText("Search on Google")).toBeInTheDocument();
  expect(screen.getByText("Open the DriveJe! app.")).toBeInTheDocument();
  expect(screen.getByText("2 weeks")).toBeInTheDocument();
  expect(screen.getByText("Less than a day")).toBeInTheDocument();
  expect(screen.getByText("Be first on the road.")).toBeInTheDocument();
});

test("renders in Bahasa Melayu when the surrounding language state is bm", () => {
  render(
    <LanguageProvider initialLanguage="bm">
      <HowItWorksPage />
    </LanguageProvider>
  );

  expect(screen.getByText("Cari di Google")).toBeInTheDocument();
  expect(screen.getByText("Buka aplikasi DriveJe!.")).toBeInTheDocument();
});
