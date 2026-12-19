import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import BookingInbox from "../BookingInbox";
import { staffCopy } from "@/lib/portal/staffCopy";

const mockCall = jest.fn();
let mockRole = "schoolAdmin";
jest.mock("@/lib/portal/StaffContext", () => ({
  useStaff: () => ({ status: "signedIn", member: { schoolId: "alpha", role: mockRole }, callApi: mockCall }),
  useStaffCopy: () => ({ language: "en", t: key => staffCopy.en[key] || key }),
}));
beforeEach(() => {
  mockRole = "schoolAdmin";
  mockCall.mockReset();
  Object.defineProperty(global.crypto, "randomUUID", { configurable: true, value: () => "local-request-key-0001" });
});
test("admin accepts a listed booking through the authenticated command and refreshes", async () => {
  mockCall.mockResolvedValueOnce({ bookings: [{ id: "booking1", contact: { fullName: "Local Learner", phone: "0100000000" },
    snapshot: { name: "DA", licenceClass: "DA", totalSen: 378000 },
    status: "requested", revision: 1, createdAt: "2026-11-10T00:00:00Z" }], nextCursor: null })
    .mockResolvedValueOnce({ status: "accepted" }).mockResolvedValueOnce({ bookings: [], nextCursor: null });
  render(<BookingInbox />);
  expect(await screen.findByText("Local Learner")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Accept booking" }));
  await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Accept booking" }));
  await waitFor(() => expect(mockCall).toHaveBeenCalledWith("/api/portal/bookings", {
    body: { bookingId: "booking1", revision: 1, action: "accept" }, idempotencyKey: "local-request-key-0001",
  }));
  expect(await screen.findByText("No bookings in this list.")).toBeInTheDocument();
});
test("instructor cannot request or render the admin inbox", () => {
  mockRole = "instructor";
  render(<BookingInbox />);
  expect(screen.getByRole("alert")).toHaveTextContent("Only a school administrator");
  expect(mockCall).not.toHaveBeenCalled();
});

test("a link from Review registration opens that tab and marks the request", async () => {
  window.history.pushState({}, "", "/portal/requests?status=declined&request=booking9");
  mockCall.mockResolvedValue({ bookings: [{ id: "booking9", contact: { fullName: "Declined Learner", phone: "0100000009" },
    snapshot: { name: "DA", licenceClass: "DA", totalSen: 378000 }, status: "declined", revision: 2, createdAt: "2026-11-10T00:00:00Z" }], nextCursor: null });
  render(<BookingInbox />);
  expect(await screen.findByText("Declined Learner")).toBeInTheDocument();
  expect(mockCall).toHaveBeenLastCalledWith("/api/portal/bookings?status=declined", { method: "GET" });
  expect(document.getElementById("request-booking9")).toHaveAttribute("aria-current", "true");
  window.history.pushState({}, "", "/");
});
