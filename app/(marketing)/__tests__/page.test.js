import { render, screen } from "@testing-library/react";
import { LanguageProvider } from "@/lib/LanguageContext";
import Home from "../page";

beforeEach(() => window.localStorage.clear());

test("renders every major section of the landing page", () => {
  render(
    <LanguageProvider initialLanguage="en">
      <Home />
    </LanguageProvider>
  );

  expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  // The Problem section, Why DriveJe! and the One app solution section are all gone.
  expect(screen.queryByText("One app. Every step of the journey.")).not.toBeInTheDocument();
  expect(
    screen.queryByText("Getting a driving licence in Malaysia is complicated.")
  ).not.toBeInTheDocument();
  expect(screen.queryByText("Why DriveJe!")).not.toBeInTheDocument();
  expect(screen.queryByText("And you're covered")).not.toBeInTheDocument();
  expect(screen.getByText("Questions, answered.")).toBeInTheDocument();
  expect(screen.getByText("BizPod Grant")).toBeInTheDocument();
  expect(screen.getByText("Be first on the road.")).toBeInTheDocument();
});

test("renders in Bahasa Melayu when the surrounding language state is bm", () => {
  render(
    <LanguageProvider initialLanguage="bm">
      <Home />
    </LanguageProvider>
  );

  expect(
    screen.queryByText("Satu aplikasi. Setiap langkah perjalanan anda.")
  ).not.toBeInTheDocument();
  expect(screen.getByText("Soalan anda, dijawab.")).toBeInTheDocument();
});
