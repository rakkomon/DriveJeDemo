import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import EnrolFlow from "../EnrolFlow";
import { staffCopy } from "@/lib/portal/staffCopy";

jest.mock("@/lib/app/AuthContext", () => {
  const user = { uid: "learner", getIdToken: async () => "test-token" };
  return { useAuth: () => ({ status: "signedIn", user }) };
});
jest.mock("@/lib/app/AppLanguageContext", () => ({ useAppLanguage: () => ({ t: key => key }) }));
jest.mock("@/lib/portal/StaffContext", () => ({ useStaffCopy: () => ({ t: key => staffCopy.en[key] || key }) }));
jest.mock("@/lib/app/enrolmentClient", () => ({ reserveEnrolment: jest.fn() }));
const pkg = { schemaVersion: 2, id: "da", packageId: "da", packageVersionId: "da-v1", name: "DA", consentVersion: "terms-1", pricingPolicy: "metro-pilot-v1", baseSen: 350000,
  sstBasisPoints: 800, serviceFeeSen: 0,
  stages: [{ id: "one", amountSen: 100000, trigger: "Acceptance" }, { id: "two", amountSen: 278000, trigger: "Lessons" }] };
const previousFetch = global.fetch;
// The availability options come from /api/booking-availability; every other request goes to profileFetch.
let profileFetch, availabilityOptions = [];
beforeEach(() => {
  profileFetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ profile: { complete: true } }) }); availabilityOptions = [];
  global.fetch = jest.fn((url, ...rest) => String(url).startsWith("/api/booking-availability") ? Promise.resolve({ ok: true, json: async () => ({ options: availabilityOptions }) }) : profileFetch(url, ...rest));
});
afterEach(() => { global.fetch = previousFetch; });

test("normal enrolment entry submits v2 with displayed SST and stable retry key", async () => {
  Object.defineProperty(global.crypto, "randomUUID", { configurable: true, value: () => "local-booking-key-0001" });
  const reserve = jest.fn().mockRejectedValueOnce(new Error("network")).mockResolvedValueOnce({ bookingId: "id" });
  render(<EnrolFlow school={{ id: "alpha", name: "Local School" }} pkg={pkg} reserve={reserve} />);
  expect(screen.getByText("RM3,780")).toBeInTheDocument();
  await userEvent.click(await screen.findByRole("checkbox"));
  await userEvent.click(screen.getByRole("button", { name: "Request a place" }));
  expect(await screen.findByRole("alert")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Request a place" }));
  expect(await screen.findByText("Your booking request has been sent.")).toBeInTheDocument();
  expect(reserve.mock.calls[0][1]).toEqual({ schemaVersion: 2, schoolId: "alpha", packageId: "da", packageVersionId: "da-v1", consentVersion: "terms-1",
    idempotencyKey: "local-booking-key-0001" });
  expect(reserve.mock.calls[1][1]).toEqual(reserve.mock.calls[0][1]);
});

test("enrolment waits for a complete profile and shows a rejected field inline", async () => {
  profileFetch
    .mockResolvedValueOnce({ ok: true, json: async () => ({ profile: null, consentVersion: "v1" }) })
    .mockResolvedValueOnce({ ok: false, json: async () => ({ code: "invalidProfile", fields: { phone: "phoneNotMobile" } }) })
    .mockResolvedValueOnce({ ok: true, json: async () => ({ complete: true }) });
  render(<EnrolFlow school={{ id: "alpha", name: "Local School" }} pkg={pkg} />);
  expect(screen.queryByRole("button", { name: "Request a place" })).not.toBeInTheDocument();
  await userEvent.type(await screen.findByLabelText("learner.name"), "Local Learner");
  expect(screen.queryByRole("button", { name: "Request a place" })).not.toBeInTheDocument();
  await userEvent.type(screen.getByLabelText("learner.phone"), "0123456789");
  await userEvent.click(screen.getByRole("checkbox"));
  await userEvent.click(screen.getByRole("button", { name: "learner.save" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("learner.phoneNotMobile");
  expect(screen.getByLabelText("learner.phone")).toHaveAttribute("aria-invalid", "true");
  await userEvent.click(screen.getByRole("button", { name: "learner.save" }));
  expect(await screen.findByRole("button", { name: "Request a place" })).toBeInTheDocument();
});

test("availability is offered only within the school's hours and sent as preferredTimes", async () => {
  const { availabilityOptions: build } = jest.requireActual("@/lib/app/availability");
  availabilityOptions = build({ weekly: { mon: ["09:00", "14:00"], tue: ["09:00", "10:00"], wed: null, thu: null, fri: null, sat: ["08:00", "19:00"], sun: null } });
  Object.defineProperty(global.crypto, "randomUUID", { configurable: true, value: () => "local-booking-key-0002" });
  const reserve = jest.fn().mockResolvedValue({ bookingId: "id" });
  render(<EnrolFlow school={{ id: "alpha", name: "Local School" }} pkg={pkg} reserve={reserve} />);
  const box = await screen.findByTestId("availability");
  expect(global.fetch).toHaveBeenCalledWith("/api/booking-availability?school=alpha", { cache: "no-store" });
  expect(box).not.toHaveTextContent("Tue"); expect(box).toHaveTextContent("09:00–12:00"); expect(box).toHaveTextContent("12:00–14:00"); expect(box).toHaveTextContent("17:00–19:00");
  expect(within(box).getAllByRole("checkbox")).toHaveLength(5); // Mon morning + afternoon; Sat morning, afternoon, evening. Tuesday (one hour) offers nothing.
  await userEvent.click(within(box).getByRole("checkbox", { name: /Evening/ }));
  await userEvent.click(within(box).getAllByRole("checkbox", { name: /Morning/ })[0]);
  await userEvent.click(screen.getByRole("checkbox", { name: /I agree/ }));
  await userEvent.click(screen.getByRole("button", { name: "Request a place" }));
  expect(await screen.findByText("Your booking request has been sent.")).toBeInTheDocument();
  expect(reserve.mock.calls[0][1].preferredTimes).toEqual(["mon:morning", "sat:evening"]);
});
