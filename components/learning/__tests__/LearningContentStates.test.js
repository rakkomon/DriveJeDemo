import { render, screen } from "@testing-library/react";
import { LearningLanguageProvider } from "@/lib/learning/LearningLanguageContext";
import ColourRecognitionIntro from "../ColourRecognitionIntro";
import MockTestIntro from "../MockTestIntro";
import RoadSignPractice from "../RoadSignPractice";
import TheoryOverview from "../TheoryOverview";
import VideoLibrary from "../VideoLibrary";
import TheoryModuleNotFound from "@/app/learning/theory/[moduleId]/not-found";
import TheoryModuleRoute from "@/app/learning/theory/[moduleId]/page";

beforeEach(() => window.localStorage.clear());

test("Bab 2 route offers bilingual notes and keeps next chapter available", async () => {
  const page = await TheoryModuleRoute({ params: Promise.resolve({ moduleId: "KPP-G-02" }) });
  renderLearning(page);
  expect(screen.queryByText("Understanding the Candidate Code of Ethics")).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Start chapter practice" })).not.toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Chapter notes" })).toBeVisible();
  expect(screen.queryByRole("button", { name: /Mula latihan/ })).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: /Section C/ })).toHaveAttribute("href", "/learning/practice/c");
  expect(screen.getByRole("link", { name: "Next chapter" })).toHaveAttribute("href", "/learning/theory/KPP-G-03");
});

function renderLearning(component) {
  return render(
    <LearningLanguageProvider initialLanguage="en">{component}</LearningLanguageProvider>
  );
}

test("theory renders six English-only module titles without fabricated lessons", () => {
  renderLearning(<TheoryOverview />);
  expect(screen.getAllByRole("link", { name: /Read chapter/ })).toHaveLength(6);
  expect(screen.getByText("Driver Ethics and Code of Conduct")).toBeInTheDocument();
  expect(screen.queryByText("Kod Etika dan Tatakelakuan Pemandu")).not.toBeInTheDocument();
  expect(screen.queryByText(/Sample question/i)).not.toBeInTheDocument();
  expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
});

test("road-sign practice offers the preview session", () => {
  renderLearning(<RoadSignPractice requestedMode="identify" />);
  expect(screen.getByRole("button", { name: "Start 10 questions →" })).toBeVisible();
});

test("colour blindness route content retains its non-medical disclaimer", () => {
  renderLearning(<ColourRecognitionIntro />);
  expect(screen.getByRole("heading", { level: 1, name: "Colour Blindness Test" })).toBeInTheDocument();
  expect(screen.getByText(/This activity is not a medical assessment/)).toBeInTheDocument();
});

test("videos shows an intentional empty state when no approved records exist", () => {
  renderLearning(<VideoLibrary />);
  expect(screen.getByText("Educational videos are being reviewed before publication.")).toBeInTheDocument();
});

test("mock test is a non-functional, session-only placeholder", () => {
  renderLearning(<MockTestIntro />);
  expect(screen.getByText("The KPP Mock Test is coming soon.")).toBeInTheDocument();
  expect(screen.getByText(/current session and will not be saved/)).toBeInTheDocument();
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

test("an unsupported theory module ID has a localized recovery state", () => {
  renderLearning(<TheoryModuleNotFound />);
  expect(screen.getByText("Theory chapter not found")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Back to Theory" })).toHaveAttribute(
    "href",
    "/learning/theory"
  );
});

