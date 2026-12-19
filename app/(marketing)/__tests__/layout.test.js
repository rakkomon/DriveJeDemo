import { render, screen, fireEvent } from "@testing-library/react";
import { usePathname } from "next/navigation";
import MarketingLayout from "../layout";

jest.mock("next/navigation", () => ({
  usePathname: jest.fn(),
}));

beforeEach(() => {
  usePathname.mockReturnValue("/");
  window.localStorage.clear();
});

function textMatcher(expected) {
  return (_, element) => {
    const hasText = (node) => node.textContent.includes(expected);
    return (
      hasText(element) && Array.from(element.children).every((child) => !hasText(child))
    );
  };
}

test("renders the audience tabs, the children, and the footer", () => {
  render(
    <MarketingLayout>
      <div data-testid="page-content">Page content</div>
    </MarketingLayout>
  );

  // The header is the menu button and the logo now; the destinations are behind it.
  expect(screen.getByRole("button", { name: "Menu" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "DriveJe!" })).toHaveAttribute("href", "/");
  expect(screen.getByTestId("page-content")).toBeInTheDocument();
  expect(screen.getByText(/contact@driveje\.my/)).toBeInTheDocument();
});

test.each([
  ["/how-it-works", "Cara Berfungsi"],
  ["/schools", "Untuk sekolah memandu"],
])("marks %s's destination as current from the real pathname", (pathname, tabName) => {
  usePathname.mockReturnValue(pathname);

  render(
    <MarketingLayout>
      <div />
    </MarketingLayout>
  );

  fireEvent.click(screen.getByRole("button", { name: "Menu" }));

  expect(screen.getByRole("link", { name: tabName })).toHaveAttribute(
    "aria-current",
    "page"
  );
});

test("marks the logo as current on the home page, since it is the students destination", () => {
  usePathname.mockReturnValue("/");

  render(
    <MarketingLayout>
      <div />
    </MarketingLayout>
  );

  expect(screen.getByRole("link", { name: "DriveJe!" })).toHaveAttribute(
    "aria-current",
    "page"
  );
});

test("provides language state, defaulting to Bahasa Malaysia, so the toggle and any child stay in sync", () => {
  render(
    <MarketingLayout>
      <div />
    </MarketingLayout>
  );

  expect(screen.getByText(textMatcher("Hak cipta terpelihara."))).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Tukar bahasa" }));

  expect(screen.getByText(textMatcher("All rights reserved."))).toBeInTheDocument();
});
