import { render, screen } from "@testing-library/react";
import { LanguageProvider } from "@/lib/LanguageContext";
import { useScrollReveal } from "../../lib/useScrollReveal";
import { useAutoCycle } from "../../lib/useAutoCycle";
import HowItWorksComparison from "../HowItWorksComparison";

jest.mock("../../lib/useScrollReveal", () => ({
  useScrollReveal: jest.fn(),
}));

jest.mock("../../lib/useAutoCycle", () => ({
  useAutoCycle: jest.fn(),
}));

beforeEach(() => {
  window.localStorage.clear();
  useScrollReveal.mockReturnValue({ revealed: 0, setStepRef: () => () => {} });
  useAutoCycle.mockReturnValue({ index: 0 });
});

test("renders all four traditional steps, each with a phone thumbnail, and the result stat", () => {
  render(
    <LanguageProvider initialLanguage="en">
      <HowItWorksComparison />
    </LanguageProvider>
  );

  expect(screen.getByText("Search on Google")).toBeInTheDocument();
  expect(screen.getByText("Message every school")).toBeInTheDocument();
  expect(screen.getByText("Compare by hand")).toBeInTheDocument();
  expect(screen.getByText("Wait to start")).toBeInTheDocument();
  expect(screen.getByText("2 weeks")).toBeInTheDocument();

  for (let i = 0; i < 4; i += 1) {
    expect(screen.getByTestId(`traditional-step-${i}-phone`)).toBeInTheDocument();
  }
});

test("renders the DriveJe side with its synced phone and the result stat", () => {
  render(
    <LanguageProvider initialLanguage="en">
      <HowItWorksComparison />
    </LanguageProvider>
  );

  expect(screen.getByText("Open the DriveJe! app.")).toBeInTheDocument();
  expect(screen.getByTestId("how-it-works-phone")).toBeInTheDocument();
  expect(screen.getByText("Less than a day")).toBeInTheDocument();
});

test("no traditional steps are revealed before anything intersects", () => {
  render(
    <LanguageProvider initialLanguage="en">
      <HowItWorksComparison />
    </LanguageProvider>
  );

  expect(screen.getByTestId("traditional-step-0")).toHaveClass("opacity-40");
});

test("reveals steps as more of them intersect", () => {
  useScrollReveal.mockReturnValue({ revealed: 2, setStepRef: () => () => {} });

  render(
    <LanguageProvider initialLanguage="en">
      <HowItWorksComparison />
    </LanguageProvider>
  );

  expect(screen.getByTestId("traditional-step-0")).toHaveClass("opacity-100");
  expect(screen.getByTestId("traditional-step-1")).toHaveClass("opacity-100");
  expect(screen.getByTestId("traditional-step-2")).toHaveClass("opacity-40");
});

test("the DriveJe phone shows the screen matching useAutoCycle's current index, independent of scroll", () => {
  useScrollReveal.mockReturnValue({ revealed: 0, setStepRef: () => () => {} });
  useAutoCycle.mockReturnValue({ index: 0 });

  render(
    <LanguageProvider initialLanguage="en">
      <HowItWorksComparison />
    </LanguageProvider>
  );

  expect(
    screen.getByText("Browse verified schools near you on an interactive map.")
  ).toBeInTheDocument();
});

test("the DriveJe phone advances with useAutoCycle even when no traditional step is revealed", () => {
  useScrollReveal.mockReturnValue({ revealed: 0, setStepRef: () => () => {} });
  useAutoCycle.mockReturnValue({ index: 1 });

  render(
    <LanguageProvider initialLanguage="en">
      <HowItWorksComparison />
    </LanguageProvider>
  );

  expect(
    screen.getByText("Compare ratings, pass rates, and pricing side by side.")
  ).toBeInTheDocument();
});

test("the DriveJe phone reaches the last screen from useAutoCycle regardless of scroll reveal", () => {
  useScrollReveal.mockReturnValue({ revealed: 4, setStepRef: () => () => {} });
  useAutoCycle.mockReturnValue({ index: 3 });

  render(
    <LanguageProvider initialLanguage="en">
      <HowItWorksComparison />
    </LanguageProvider>
  );

  expect(screen.getByText("Track your JPJ theory readiness as you prepare.")).toBeInTheDocument();
});

test("passes the journey screen count and configured interval to useAutoCycle", () => {
  render(
    <LanguageProvider initialLanguage="en">
      <HowItWorksComparison />
    </LanguageProvider>
  );

  expect(useAutoCycle).toHaveBeenCalledWith({ length: 4, enabled: true, intervalMs: 3000 });
});

test("labels each column so neither side has to be inferred from the heading", () => {
  render(
    <LanguageProvider initialLanguage="en">
      <HowItWorksComparison />
    </LanguageProvider>
  );

  expect(screen.getByText("The old way")).toBeInTheDocument();
  expect(screen.getByText("With DriveJe!")).toBeInTheDocument();
});

test("labels the columns in Bahasa Melayu too", () => {
  render(
    <LanguageProvider initialLanguage="bm">
      <HowItWorksComparison />
    </LanguageProvider>
  );

  expect(screen.getByText("Cara lama")).toBeInTheDocument();
  expect(screen.getByText("Dengan DriveJe!")).toBeInTheDocument();
});
