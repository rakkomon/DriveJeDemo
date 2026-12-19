import { render, screen, fireEvent } from "@testing-library/react";
import { usePathname } from "next/navigation";
import { LanguageProvider } from "@/lib/LanguageContext";
import AudienceTabs, { AudienceTabsBar } from "../AudienceTabs";

jest.mock("next/navigation", () => ({
  usePathname: jest.fn(),
}));

beforeEach(() => window.localStorage.clear());

function renderTabs(initialLanguage = "en") {
  return render(
    <LanguageProvider initialLanguage={initialLanguage}>
      <AudienceTabs />
    </LanguageProvider>
  );
}

function openMenu() {
  fireEvent.click(screen.getByRole("button", { name: "Menu" }));
}

test("shows only the menu button, the logo, and the language toggle when closed", () => {
  usePathname.mockReturnValue("/");
  renderTabs();

  expect(screen.getByRole("button", { name: "Menu" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "DriveJe!" })).toHaveAttribute("href", "/");
  expect(screen.getByRole("button", { name: "Toggle language" })).toBeInTheDocument();

  // The destinations are genuinely absent rather than hidden, so there is nothing
  // for a keyboard or a screen reader to reach behind the closed menu.
  expect(screen.queryByRole("link", { name: "How It Works" })).not.toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "For driving schools" })).not.toBeInTheDocument();
});

test("opens a dialog with every destination, in order", () => {
  usePathname.mockReturnValue("/");
  renderTabs();
  openMenu();

  expect(screen.getByRole("dialog")).toBeInTheDocument();

  const links = screen
    .getAllByRole("link")
    .filter((link) => link.getAttribute("aria-label") !== "DriveJe!");
  // Students is absent on purpose — the always-visible logo is that destination.
  expect(links.map((link) => link.textContent)).toEqual([
    "How It Works",
    "Learning",
    "For driving schools",
  ]);
  expect(screen.queryByRole("link", { name: "Students" })).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "How It Works" })).toHaveAttribute(
    "href",
    "/how-it-works"
  );
  expect(screen.getByRole("link", { name: "For driving schools" })).toHaveAttribute("href", "/schools");
  expect(screen.getByRole("link", { name: "Learning" })).toHaveAttribute("href", "/learning");
});

test("the menu button reports and flips its own state", () => {
  usePathname.mockReturnValue("/");
  renderTabs();

  const button = screen.getByRole("button", { name: "Menu" });
  expect(button).toHaveAttribute("aria-expanded", "false");

  fireEvent.click(button);

  const close = screen.getByRole("button", { name: "Close" });
  expect(close).toHaveAttribute("aria-expanded", "true");

  fireEvent.click(close);

  expect(screen.getByRole("button", { name: "Menu" })).toBeInTheDocument();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test("Escape closes the menu and puts focus back on the button that opened it", () => {
  usePathname.mockReturnValue("/");
  renderTabs();
  openMenu();

  fireEvent.keyDown(document, { key: "Escape" });

  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Menu" })).toHaveFocus();
});

test("tapping the dimmed page outside the card closes the menu and returns focus to the button", () => {
  usePathname.mockReturnValue("/");
  const { container } = renderTabs();
  openMenu();

  fireEvent.click(container.ownerDocument.querySelector(".menu-scrim"));

  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Menu" })).toHaveFocus();
});

test("clicking a destination closes the menu", () => {
  usePathname.mockReturnValue("/");
  renderTabs();
  openMenu();

  fireEvent.click(screen.getByRole("link", { name: "For driving schools" }));

  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test.each([
  ["/how-it-works", "How It Works"],
  ["/schools", "For driving schools"],
  ["/learning", "Learning"],
  ["/learning/theory", "Learning"],
])("marks the current destination at %s", (pathname, expected) => {
  usePathname.mockReturnValue(pathname);
  renderTabs();
  openMenu();

  expect(screen.getByRole("link", { name: expected })).toHaveAttribute(
    "aria-current",
    "page"
  );
  expect(
    screen.getAllByRole("link").filter((link) => link.hasAttribute("aria-current"))
  ).toHaveLength(1);
});

test("the logo is the students tab, so it is the current thing on the home page", () => {
  usePathname.mockReturnValue("/");
  renderTabs();

  expect(screen.getByRole("link", { name: "DriveJe!" })).toHaveAttribute(
    "aria-current",
    "page"
  );
});

test("the logo is not current away from the home page", () => {
  usePathname.mockReturnValue("/schools");
  renderTabs();

  expect(screen.getByRole("link", { name: "DriveJe!" })).not.toHaveAttribute(
    "aria-current"
  );
});

test("sticks to the top of the viewport while scrolling", () => {
  usePathname.mockReturnValue("/");
  const { container } = renderTabs();

  const header = container.querySelector("header");
  expect(header).toHaveClass("sticky");
  expect(header).toHaveClass("top-0");
});

test("renders the menu in Bahasa Melayu", () => {
  usePathname.mockReturnValue("/");
  renderTabs("bm");

  fireEvent.click(screen.getByRole("button", { name: "Menu" }));

  expect(screen.getByRole("button", { name: "Tutup" })).toBeInTheDocument();
  const links = screen
    .getAllByRole("link")
    .filter((link) => link.getAttribute("aria-label") !== "DriveJe!");
  expect(links.map((link) => link.textContent)).toEqual([
    "Cara Berfungsi",
    "Pembelajaran",
    "Untuk sekolah memandu",
  ]);
});

test("toggling the language updates the toggle's own label", () => {
  usePathname.mockReturnValue("/");
  renderTabs();

  const toggle = screen.getByRole("button", { name: "Toggle language" });
  expect(toggle).toHaveTextContent("BM");

  fireEvent.click(toggle);
  expect(toggle).toHaveTextContent("EN");
});

test("on the home page the logo is the only thing marked current", () => {
  usePathname.mockReturnValue("/");
  renderTabs();
  openMenu();

  const current = screen
    .getAllByRole("link")
    .filter((link) => link.hasAttribute("aria-current"));

  expect(current).toHaveLength(1);
  expect(current[0]).toHaveAttribute("aria-label", "DriveJe!");
});

describe("with booking switched on", () => {
  function renderOpenBar(pathname, subItems) {
    usePathname.mockReturnValue(pathname);
    const t = (key) => ({
      "nav.menu": "Menu", "nav.close": "Close", "brand.name": "DriveJe!", "nav.howItWorks": "How It Works",
      "nav.book": "Book a licence", "nav.learning": "Learning", "nav.schools": "For driving schools",
      "sub.find": "Find a school", "sub.schedule": "My schedule",
    })[key] ?? key;
    render(<AudienceTabsBar t={t} bookingOpen subItems={subItems} languageControl={null} />);
    fireEvent.click(screen.getByRole("button", { name: "Menu" }));
  }

  test("adds Book a licence as the second destination", () => {
    renderOpenBar("/");
    const labels = screen.getAllByRole("link").filter((l) => l.getAttribute("aria-label") !== "DriveJe!").map((l) => l.textContent);
    expect(labels).toEqual(["How It Works", "Book a licence", "Learning", "For driving schools"]);
    expect(screen.getByRole("link", { name: "Book a licence" })).toHaveAttribute("href", "/app");
  });

  test("inside the booking tab the menu nests that tab's own pages under it", () => {
    renderOpenBar("/app/schedule", [
      { href: "/app", labelKey: "sub.find", exact: true },
      { href: "/app/schedule", labelKey: "sub.schedule" },
    ]);
    expect(screen.getByRole("link", { name: "Book a licence" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "My schedule" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Find a school" })).not.toHaveAttribute("aria-current");
  });
});
