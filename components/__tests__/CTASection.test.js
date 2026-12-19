import { render, screen } from "@testing-library/react";
import { LanguageProvider } from "@/lib/LanguageContext";
import CTASection from "../CTASection";

beforeEach(() => window.localStorage.clear());

test("renders the repeated CTA copy and a waitlist form", () => {
  render(
    <LanguageProvider initialLanguage="en">
      <CTASection />
    </LanguageProvider>
  );

  expect(screen.getByText("Be first on the road.")).toBeInTheDocument();
  expect(screen.getByLabelText("Full name")).toBeInTheDocument();
});
