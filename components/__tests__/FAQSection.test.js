import { render, screen, fireEvent } from "@testing-library/react";
import { LanguageProvider } from "@/lib/LanguageContext";
import FAQSection from "../FAQSection";

function renderFAQ() {
  return render(
    <LanguageProvider initialLanguage="en">
      <FAQSection />
    </LanguageProvider>
  );
}

beforeEach(() => window.localStorage.clear());

test("renders all eight FAQ questions", () => {
  renderFAQ();

  expect(screen.getByText("Is DriveJe! live yet?")).toBeInTheDocument();
  expect(screen.getByText("What does DriveJe! actually do?")).toBeInTheDocument();
  expect(
    screen.getByText("Why is it so hard to find a driving school right now?")
  ).toBeInTheDocument();
  expect(
    screen.getByText('What\'s a "Kopi-O" licence, and why does it matter?')
  ).toBeInTheDocument();
  expect(
    screen.getByText("Is DriveJe! cheaper than going through an agent?")
  ).toBeInTheDocument();
  expect(screen.getByText("Where does DriveJe! launch first?")).toBeInTheDocument();
  expect(
    screen.getByText("I run a driving school — can I list mine on DriveJe!?")
  ).toBeInTheDocument();
  expect(screen.getByText("How do I join the waitlist?")).toBeInTheDocument();
});

test("expands a question to reveal its answer", () => {
  renderFAQ();

  const details = screen.getByText("Is DriveJe! live yet?").closest("details");
  expect(details).not.toHaveAttribute("open");

  fireEvent.click(screen.getByText("Is DriveJe! live yet?"));

  expect(details).toHaveAttribute("open");
  expect(
    screen.getByText("Not yet. We launch in 2027. Join the waitlist and we'll tell you the day we go live.")
  ).toBeInTheDocument();
});

test("links the school-interest answer to the /schools route", () => {
  renderFAQ();

  const link = screen.getByRole("link", { name: "register your school's interest here" });
  expect(link).toHaveAttribute("href", "/schools");
});

test("leads with questions about DriveJe and leaves the general ones until the end", () => {
  renderFAQ();

  const asked = screen
    .getAllByRole("group")
    .map((details) => details.querySelector("summary").textContent);

  expect(asked).toEqual([
    "Is DriveJe! live yet?",
    "What does DriveJe! actually do?",
    "Is DriveJe! cheaper than going through an agent?",
    "Where does DriveJe! launch first?",
    "How do I join the waitlist?",
    "I run a driving school — can I list mine on DriveJe!?",
    // Background on the industry rather than on DriveJe, so these come last.
    "Why is it so hard to find a driving school right now?",
    'What\'s a "Kopi-O" licence, and why does it matter?',
  ]);
});

test("answers the launch question in Bahasa Melayu too", () => {
  render(
    <LanguageProvider initialLanguage="bm">
      <FAQSection />
    </LanguageProvider>
  );

  fireEvent.click(screen.getByText("Adakah DriveJe! sudah boleh digunakan?"));

  expect(
    screen.getByText(
      "Belum lagi. Kami dilancarkan pada 2027. Sertai senarai menunggu dan kami akan maklumkan anda pada hari kami dilancarkan."
    )
  ).toBeInTheDocument();
});
