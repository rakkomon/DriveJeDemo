import { render, screen } from "@testing-library/react";
import { LanguageProvider } from "@/lib/LanguageContext";
import SchoolsPage from "../page";

beforeEach(() => window.localStorage.clear());

function renderPage(initialLanguage = "en") {
  return render(
    <LanguageProvider initialLanguage={initialLanguage}>
      <SchoolsPage />
    </LanguageProvider>
  );
}

test("renders a heading and the school interest form", () => {
  renderPage();

  expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  expect(screen.getByLabelText("School name")).toBeInTheDocument();
  expect(screen.getByText("Free to list")).toBeInTheDocument();
});

test("renders the whole page in Bahasa Melayu when the surrounding language state is bm", () => {
  renderPage("bm");

  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
    "Senaraikan sekolah anda di DriveJe!"
  );
  expect(screen.getByLabelText("Nama sekolah")).toBeInTheDocument();
  expect(screen.getByText("Percuma untuk disenaraikan")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Daftar minat" })).toBeInTheDocument();
});
