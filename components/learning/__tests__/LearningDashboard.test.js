import { fireEvent, render, screen } from "@testing-library/react";
import { LearningLanguageProvider } from "@/lib/learning/LearningLanguageContext";
import LearningLanguageToggle from "../LearningLanguageToggle";
import LearningDashboard from "../LearningDashboard";

beforeEach(() => window.localStorage.clear());

function renderDashboard() {
  return render(
    <LearningLanguageProvider initialLanguage="en">
      <LearningLanguageToggle />
      <LearningDashboard />
    </LearningLanguageProvider>
  );
}

test("renders five module cards without progress or saved-state UI", () => {
  renderDashboard();
  expect(screen.getByRole("heading", { level: 1, name: "DriveJe! Learning Hub" })).toBeInTheDocument();
  expect(screen.queryByText("DriveJe! Learning Hub", { selector: "p" })).not.toBeInTheDocument();
  expect(screen.queryByText(/learning progress is not saved/i)).not.toBeInTheDocument();
  expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  expect(screen.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(
    expect.arrayContaining([
      "/learning/theory",
      "/learning/colour-blindness",
      "/learning/road-signs",
      "/learning/videos",
      "/learning/mock-test",
    ])
  );
  expect(window.localStorage.getItem("driveje.learning.progress.v1")).toBeNull();
});

test("shows only the selected language for module names", () => {
  renderDashboard();
  fireEvent.click(screen.getByRole("button", { name: "Toggle language" }));
  expect(screen.getByRole("heading", { level: 1, name: "Pusat Pembelajaran DriveJe!" })).toBeInTheDocument();
  expect(screen.getByText("Ujian Buta Warna")).toBeInTheDocument();
  expect(screen.queryByText("Colour Blindness Test")).not.toBeInTheDocument();
});
