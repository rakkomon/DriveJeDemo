import fs from "fs";
import path from "path";
import { fireEvent, render, screen } from "@testing-library/react";
import EnrolFlow from "../EnrolFlow";
import SchoolCard from "../SchoolCard";
import SchoolDetail from "../SchoolDetail";
import BookingHome from "../BookingHome";
import { bookingSubItems } from "../BookingHeader";
import Hero from "../../Hero";
import { AppLanguageProvider } from "@/lib/app/AppLanguageContext";
import { AuthTestProvider } from "@/lib/app/AuthContext";
import { DEMO_SCHOOLS_LIST, findDemoSchool } from "@/lib/app/demoSchools";
import { LanguageProvider } from "@/lib/LanguageContext";

beforeEach(() => window.localStorage.clear());

const TODAY = new Date(2026, 9, 6);
const guest = { status: "signedOut", user: null, profile: null, isFavourite: () => false };

function renderApp(ui) {
  return render(
    <LanguageProvider initialLanguage="en">
      <AppLanguageProvider initialLanguage="en">
        <AuthTestProvider value={guest}>{ui}</AuthTestProvider>
      </AppLanguageProvider>
    </LanguageProvider>
  );
}

describe("demo school data", () => {
  test("six fictional schools, each with Basic and Premium packages in all four licence classes", () => {
    expect(DEMO_SCHOOLS_LIST).toHaveLength(6);
    for (const school of DEMO_SCHOOLS_LIST) {
      expect(school.demo).toBe(true);
      expect(school.name).toMatch(/^Demo /);
      for (const licenceClass of ["D", "DA", "B2", "BFULL"]) {
        expect(school.packages.filter((pkg) => pkg.licenceClass === licenceClass).map((pkg) => pkg.name)).toEqual(["Basic", "Premium"]);
      }
      expect(school.instructors.length).toBeGreaterThan(0);
      expect(school.hours).not.toBeNull();
    }
  });

  test("carries nothing that points at a real place or business", () => {
    for (const school of DEMO_SCHOOLS_LIST) {
      expect(school.phone).toBeNull();
      expect(school.website).toBeNull();
      expect(school.sources).toEqual([]);
    }
  });

  test("every photo is a stock image shipped with the site", () => {
    for (const school of DEMO_SCHOOLS_LIST) {
      expect(school.photos).toHaveLength(3);
      for (const photo of school.photos) {
        expect(photo.src).toMatch(new RegExp(`^/schools/demo/${school.id}/`));
        expect(fs.existsSync(path.join(process.cwd(), "public", photo.src))).toBe(true);
      }
    }
  });
});

test("the school list explains that every school is a demo", () => {
  renderApp(<BookingHome schools={DEMO_SCHOOLS_LIST} />);
  expect(screen.getByText("These are demo schools")).toBeInTheDocument();
  expect(screen.getAllByText("Demo school").length).toBeGreaterThanOrEqual(DEMO_SCHOOLS_LIST.length);
});

test("a demo card is badged, has no save heart and never calls its rating a Google one", () => {
  renderApp(<SchoolCard school={findDemoSchool("demo-klang")} />);
  expect(screen.getByText("Demo school")).toBeInTheDocument();
  expect(screen.getByText("147 sample ratings")).toBeInTheDocument();
  expect(screen.queryByText(/Google/)).not.toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Sign in to save schools" })).not.toBeInTheDocument();
});

test("a demo school page has no map, directions or Google rating", () => {
  const { container } = renderApp(<SchoolDetail school={findDemoSchool("demo-puchong")} />);
  expect(screen.getAllByText("Demo school").length).toBeGreaterThan(0);
  expect(container.querySelector("iframe")).toBeNull();
  expect(screen.queryByRole("link", { name: "Directions" })).not.toBeInTheDocument();
  expect(screen.queryByText(/Google/)).not.toBeInTheDocument();
  expect(screen.getByText(/Stock photos for illustration/)).toBeInTheDocument();
  expect(screen.getByText(/no request is sent and nothing is charged/)).toBeInTheDocument();
});

test("a guest walks the whole demo booking without signing in, and nothing is sent", () => {
  const reserve = jest.fn();
  const school = findDemoSchool("demo-shah-alam");
  renderApp(<EnrolFlow school={school} pkg={school.packages[0]} reserve={reserve} today={TODAY} testPayments />);

  expect(screen.queryByRole("link", { name: "Sign in to continue" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));

  fireEvent.change(screen.getByLabelText("Full name (as on MyKad)"), { target: { value: "Aiman Hakim" } });
  fireEvent.change(screen.getByLabelText("Mobile number"), { target: { value: "012-345 6789" } });
  fireEvent.change(screen.getByLabelText("Date of birth"), { target: { value: "2004-05-01" } });
  fireEvent.click(screen.getByRole("checkbox", { name: "Weekends" }));
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));

  expect(screen.getByText(/won't send a request or charge anything/)).toBeInTheDocument();
  // The localhost test-payment button never appears for a demo school.
  expect(screen.queryByRole("button", { name: /Pay in full \(test\)/ })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("checkbox", { name: /I've read the refund policy/ }));
  fireEvent.click(screen.getByRole("button", { name: "Reserve my place" }));

  expect(screen.getByRole("heading", { name: "That's the end of the demo" })).toBeInTheDocument();
  expect(screen.getByLabelText("Full name")).toBeInTheDocument();
  expect(reserve).not.toHaveBeenCalled();
});

test("the demo's booking menu has no account pages or sign-in", () => {
  expect(bookingSubItems(false, true).map((item) => item.href)).toEqual(["/app", "/app/onboarding"]);
  expect(bookingSubItems(true, true).map((item) => item.href)).toEqual(["/app", "/app/onboarding"]);
});

test("the homepage keeps the countdown and waitlist and links to the demo", () => {
  render(
    <LanguageProvider initialLanguage="en">
      <Hero bookingOpen={false} demo />
    </LanguageProvider>
  );
  expect(screen.getByRole("link", { name: "Try the booking demo" })).toHaveAttribute("href", "/app");
  expect(screen.getByRole("heading", { name: "Join the waitlist" })).toBeInTheDocument();
  expect(screen.getByText("Days")).toBeInTheDocument();
});
