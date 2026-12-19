import { render, screen } from "@testing-library/react";
import { LanguageProvider } from "@/lib/LanguageContext";
import SchoolBenefits from "../SchoolBenefits";

function renderBenefits(initialLanguage = "en") {
  return render(
    <LanguageProvider initialLanguage={initialLanguage}>
      <SchoolBenefits />
    </LanguageProvider>
  );
}

beforeEach(() => window.localStorage.clear());

test("renders all seven benefits for schools", () => {
  renderBenefits();

  expect(screen.getByText("Free to list")).toBeInTheDocument();
  expect(
    screen.getByText("No signup fees, and 0% commission for your first 3 months.")
  ).toBeInTheDocument();

  expect(screen.getByText("JPJ-verified listings")).toBeInTheDocument();
  expect(screen.getByText("PDPA-compliant data")).toBeInTheDocument();
  expect(screen.getByText("Real-time booking & payments")).toBeInTheDocument();
  expect(screen.getByText("Transparent pricing")).toBeInTheDocument();
  expect(screen.getByText("Bilingual platform")).toBeInTheDocument();

  expect(screen.getByText("Synced with your system")).toBeInTheDocument();
  expect(
    screen.getByText(
      "Once you sign up, we integrate with your existing management system to keep your data accurate across both platforms."
    )
  ).toBeInTheDocument();
});

test("renders the benefits in Bahasa Melayu when the surrounding language state is bm", () => {
  renderBenefits("bm");

  expect(screen.getByText("Percuma untuk disenaraikan")).toBeInTheDocument();
  expect(
    screen.getByText("Tiada yuran pendaftaran, dan 0% komisen untuk 3 bulan pertama anda.")
  ).toBeInTheDocument();
  expect(screen.getByText("Penyenaraian disahkan JPJ")).toBeInTheDocument();
  expect(screen.getByText("Diselaraskan dengan sistem anda")).toBeInTheDocument();
});
