import { render, screen, fireEvent, within } from "@testing-library/react";
import { LanguageProvider } from "@/lib/LanguageContext";
import SolutionSection from "../SolutionSection";

beforeEach(() => window.localStorage.clear());

test("renders the solution title and the four things you do in the app", () => {
  render(
    <LanguageProvider initialLanguage="en">
      <SolutionSection />
    </LanguageProvider>
  );

  expect(
    screen.getByText("One app. Every step of the journey.")
  ).toBeInTheDocument();

  ["Discover", "Review", "Pay", "Book"].forEach((pillar) => {
    expect(screen.getByText(pillar)).toBeInTheDocument();
  });
});

test("drops the Transparent and Comply pillars, which were trust claims rather than actions", () => {
  render(
    <LanguageProvider initialLanguage="en">
      <SolutionSection />
    </LanguageProvider>
  );

  expect(screen.queryByText("Transparent")).not.toBeInTheDocument();
  expect(screen.queryByText("Comply")).not.toBeInTheDocument();
});

test("no longer shows the dark trust band under the four pillars", () => {
  render(
    <LanguageProvider initialLanguage="en">
      <SolutionSection />
    </LanguageProvider>
  );

  expect(screen.queryByText("And you're covered")).not.toBeInTheDocument();
  expect(
    screen.queryByText("dedicated discovery platforms exist today")
  ).not.toBeInTheDocument();
  expect(screen.queryByText("Built for trust")).not.toBeInTheDocument();
  expect(screen.queryByText("Fair pricing")).not.toBeInTheDocument();
});

test("keeps the fee breakdown by moving it onto Pay, after the package picker", () => {
  render(
    <LanguageProvider initialLanguage="en">
      <SolutionSection />
    </LanguageProvider>
  );

  const payButton = screen.getByRole("button", { name: /Pay/ });
  fireEvent.click(payButton);
  const payCard = within(payButton.closest('[data-testid="pillar-card"]'));

  // Pay now carries two screens that auto-cycle — the package picker first, then the
  // fee breakdown that used to justify a "Transparent" pillar of its own. Only the
  // first is rendered at a time, so the second is asserted through Pay's own dots.
  expect(payCard.getByText("Standard")).toBeInTheDocument();
  expect(payCard.getAllByTestId(/^pillar-screen-dot-/)).toHaveLength(2);
});

test("the Discover pillar's phone mock shows real, translated content when opened", () => {
  render(
    <LanguageProvider initialLanguage="bm">
      <SolutionSection />
    </LanguageProvider>
  );

  fireEvent.click(screen.getByRole("button", { name: /Cari/ }));

  expect(screen.getByText("Selamat pagi")).toBeInTheDocument();
  expect(screen.getByText("Cari Sekolah")).toBeInTheDocument();
});
