import { render, screen } from "@testing-library/react";
import { LanguageProvider } from "@/lib/LanguageContext";
import Hero from "../Hero";

beforeEach(() => window.localStorage.clear());

test("renders the headline, subheadline, and waitlist form", () => {
  render(
    <LanguageProvider initialLanguage="en">
      <Hero />
    </LanguageProvider>
  );

  expect(
    screen.getByRole("heading", {
      level: 1,
      name: "Find a driving school. Compare prices. Book a lesson.",
    })
  ).toBeInTheDocument();
  expect(
    screen.getByText(/DriveJe! puts every school, price and slot in one app/)
  ).toBeInTheDocument();
  expect(screen.getByLabelText("Full name")).toBeInTheDocument();
});

test("renders a countdown to launch", () => {
  render(
    <LanguageProvider initialLanguage="en">
      <Hero />
    </LanguageProvider>
  );

  expect(screen.getByText("Days")).toBeInTheDocument();
  expect(screen.getByText("Seconds")).toBeInTheDocument();
});

describe("booking switch", () => {
  test("off keeps the countdown and waitlist", () => {
    render(
      <LanguageProvider initialLanguage="en">
        <Hero bookingOpen={false} />
      </LanguageProvider>
    );
    expect(screen.queryByRole("link", { name: "Book your licence" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Join the waitlist" })).toBeInTheDocument();
  });

  test("on swaps the countdown and waitlist for the way into booking", () => {
    render(
      <LanguageProvider initialLanguage="en">
        <Hero bookingOpen />
      </LanguageProvider>
    );
    expect(screen.getAllByRole("link", { name: "Book your licence" })[0]).toHaveAttribute("href", "/app");
    expect(screen.queryByRole("heading", { name: "Join the waitlist" })).not.toBeInTheDocument();
    expect(screen.queryByRole("group", { name: /launches in/i })).not.toBeInTheDocument();
  });
});
