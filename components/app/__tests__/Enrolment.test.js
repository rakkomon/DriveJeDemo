import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import EnrolFlow from "../EnrolFlow";
import StageDetails from "../StageDetails";
import { AppLanguageProvider } from "@/lib/app/AppLanguageContext";
import { AuthTestProvider } from "@/lib/app/AuthContext";
import { journeyProgress } from "@/lib/app/enrolment";
import { ReserveError } from "@/lib/app/enrolmentClient";
import { findSchool } from "@/lib/app/schools";

beforeEach(() => window.localStorage.clear());

const TODAY = new Date(2026, 9, 6);
const user = { uid: "u1", email: "aiman@example.com" };
const signedIn = { status: "signedIn", user, profile: { fullName: "Aiman Hakim", prefs: { schedule: ["weekend"] } } };

function renderWith(auth, ui) {
  return render(
    <AppLanguageProvider initialLanguage="en">
      <AuthTestProvider value={auth}>{ui}</AuthTestProvider>
    </AppLanguageProvider>
  );
}

function renderFlow(reserve, auth = signedIn) {
  const school = findSchool("shah-bandar");
  const pkg = school.packages.find((candidate) => candidate.id === "d");
  return renderWith(auth, <EnrolFlow school={school} pkg={pkg} addClass reserve={reserve} today={TODAY} />);
}

test("a guest is asked to sign in first and sent back to this enrolment afterwards", () => {
  window.history.pushState({}, "", "/app/schools/shah-bandar/enrol?package=d");
  renderFlow(jest.fn(), { status: "signedOut", user: null, profile: null });
  expect(screen.getByRole("link", { name: "Sign in to continue" })).toHaveAttribute(
    "href",
    "/app/sign-in?next=%2Fapp%2Fschools%2Fshah-bandar%2Fenrol%3Fpackage%3Dd"
  );
});

test("walks package, details and refund policy, then reserves the full payment with only the learner's choices", async () => {
  const reserve = jest.fn().mockResolvedValue({ id: "e1" });
  renderFlow(reserve);

  expect(screen.getByText("Step 1 of 3")).toBeInTheDocument();
  expect(screen.getByText("Add-a-class price (you already hold a licence)")).toBeInTheDocument();
  expect(screen.getByText("RM1,800")).toBeInTheDocument();
  expect(screen.getByText(/Pay it in full or stage by stage/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));

  // Name and preferred times come from the account and match answers.
  expect(screen.getByLabelText("Full name (as on MyKad)")).toHaveValue("Aiman Hakim");
  expect(screen.getByRole("checkbox", { name: "Weekends" })).toHaveAttribute("aria-checked", "true");

  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  expect(screen.getByText("Enter a valid mobile number.")).toBeInTheDocument();
  expect(screen.getByText("Enter a valid date of birth.")).toBeInTheDocument();

  fireEvent.change(screen.getByLabelText("Mobile number"), { target: { value: "012-345 6789" } });
  fireEvent.change(screen.getByLabelText("Date of birth"), { target: { value: "2010-05-01" } });
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  expect(screen.getByText("You're under the minimum age for this licence.")).toBeInTheDocument();

  fireEvent.change(screen.getByLabelText("Date of birth"), { target: { value: "2008-05-01" } });
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));

  expect(screen.getByText("Step 3 of 3")).toBeInTheDocument();
  expect(screen.getByText("All-in price for this package")).toBeInTheDocument();
  expect(screen.getByText(/accepts or declines your request within 24 hours, counting working days only/)).toBeInTheDocument();
  expect(screen.getByText(/Pay within 24 hours of acceptance/)).toBeInTheDocument();
  expect(screen.getByText("RM1,800")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Reserve my place" }));
  expect(screen.getByText(/confirm you've read the refund policy/)).toBeInTheDocument();
  expect(reserve).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole("checkbox", { name: /I've read the refund policy/ }));
  fireEvent.click(screen.getByRole("button", { name: "Reserve my place" }));

  expect(await screen.findByRole("heading", { name: "Reservation received" })).toBeInTheDocument();
  expect(reserve).toHaveBeenCalledWith(user, {
    schoolId: "shah-bandar",
    packageId: "d",
    addClass: true,
    details: {
      fullName: "Aiman Hakim",
      phone: "012-345 6789",
      dateOfBirth: "2008-05-01",
      preferredTimes: ["weekend"],
      note: "",
      acceptedRefundPolicy: true,
    },
  });
  expect(screen.getByRole("link", { name: "View my enrolment" })).toHaveAttribute("href", "/app/enrolment");
});

test("an existing enrolment is explained with a way to it", async () => {
  const reserve = jest.fn().mockRejectedValue(new ReserveError("alreadyEnrolled"));
  renderWith(
    { ...signedIn, profile: { fullName: "Aiman Hakim", phone: "012-345 6789", dateOfBirth: "2008-05-01", prefs: { schedule: ["weekend"] } } },
    <EnrolFlow school={findSchool("ikmas")} pkg={findSchool("ikmas").packages[0]} reserve={reserve} today={TODAY} />
  );
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  await waitFor(() => expect(screen.getByLabelText("Mobile number")).toHaveValue("012-345 6789"));
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  fireEvent.click(screen.getByRole("checkbox", { name: /I've read the refund policy/ }));
  fireEvent.click(screen.getByRole("button", { name: "Reserve my place" }));

  const alert = await screen.findByRole("alert");
  expect(alert).toHaveTextContent("You already have an open enrolment");
  expect(within(alert).getByRole("link", { name: "My enrolment" })).toHaveAttribute("href", "/app/enrolment");
});

const enrolment = {
  id: "e1",
  schoolName: "Pusat Latihan Memandu Shah Bandar",
  packageName: "Standard",
  licenceClass: "D",
  addClass: true,
  schoolPrice: 165000,
  serviceFee: 15000,
  allInPrice: 180000,
  status: "reserved",
  milestone: "awaitingSchool",
  preferredTimes: ["weekend"],
  payment: { id: "e1", amount: 180000, status: "reserved" },
};

test("my enrolment shows status, the next step, the one full payment and the journey checklist", () => {
  renderWith(signedIn, <StageDetails state={{ status: "found", enrolment }} />);

  expect(screen.getByText("Reserved")).toBeInTheDocument();
  expect(screen.getByText("Waiting for the school to confirm your place")).toBeInTheDocument();
  expect(screen.getAllByText("Reserved, not charged")).toHaveLength(2);
  expect(screen.getAllByText("RM1,800").length).toBeGreaterThan(0);
  expect(screen.getByText("Attend your KPP01 theory course")).toBeInTheDocument();
  expect(screen.getByText("Licence issued")).toBeInTheDocument();
  expect(screen.queryByText(/Stage/)).not.toBeInTheDocument();
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
});

test("journey progress follows confirmed milestones", () => {
  expect(journeyProgress("awaitingSchool")).toBe(0);
  expect(journeyProgress("awaitingKpp02")).toBe(50);
  expect(journeyProgress("licenceIssued")).toBe(100);
});

test("without an enrolment the page points to the schools", () => {
  renderWith(signedIn, <StageDetails state={{ status: "none", enrolment: null }} />);
  expect(screen.getByRole("link", { name: "Find a school" })).toHaveAttribute("href", "/app#schools");
});

test("on localhost a test payment of the full amount makes the learner enrolled", async () => {
  const reserve = jest.fn().mockResolvedValue({ id: "e1" });
  renderWith(
    { ...signedIn, profile: { fullName: "Aiman Hakim", phone: "012-345 6789", dateOfBirth: "2008-05-01", prefs: { schedule: ["weekend"] } } },
    <EnrolFlow school={findSchool("ikmas")} pkg={findSchool("ikmas").packages[0]} reserve={reserve} today={TODAY} testPayments />
  );
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  await waitFor(() => expect(screen.getByLabelText("Mobile number")).toHaveValue("012-345 6789"));
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  expect(screen.getByText("Test payment, localhost only")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("checkbox", { name: /I've read the refund policy/ }));
  fireEvent.click(screen.getByRole("button", { name: /Pay in full \(test\) RM1,700/ }));

  expect(await screen.findByRole("heading", { name: "You're enrolled" })).toBeInTheDocument();
  expect(reserve.mock.calls[0][1]).toMatchObject({ schoolId: "ikmas", testPayment: true });
});
