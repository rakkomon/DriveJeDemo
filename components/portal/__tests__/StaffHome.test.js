import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import StaffHome from "../StaffHome";
import { staffCopy } from "@/lib/portal/staffCopy";
import { interpolate } from "@/lib/SiteLanguageContext";
const mockApi = jest.fn(), mockTodayApi = jest.fn(); let mockRole = "schoolAdmin", mockLanguage = "en";
jest.mock("@/lib/portal/StaffContext", () => ({ useStaff: () => ({ status: "signedIn", member: { schoolId: "alpha", schoolName: "Alpha", role: mockRole }, callApi: (url, options) => url === "/api/portal/today" ? mockTodayApi(url, options) : mockApi(url, options) }), useStaffCopy: () => ({ language: mockLanguage, t: (key, vars = {}) => interpolate(staffCopy[mockLanguage][key] || staffCopy[mockLanguage].error, vars) }) }));
const line = (key, count, extra = {}) => ({ key, count, href: "/portal/x-" + key, ...extra });
const allClear = { lines: [line("bookingsWaiting", 0, { oldestHours: null }), line("registrationsSubmitted", 0), line("registrationsUnfinished", 0), line("stagePayable", 0, { totalSen: 0 }), line("ldlExpiring", 0), line("readyForNext", 0), line("weekendClasses", 0, { seatsUsed: 0, capacity: 0, saturday: "2026-11-28", sunday: "2026-11-29" })], allClear: true, bounded: false };
const busy = { ...allClear, allClear: false, lines: [line("bookingsWaiting", 5, { oldestHours: 100 }), line("registrationsSubmitted", 2), line("registrationsUnfinished", 0), line("stagePayable", 3, { totalSen: 290520 }), line("ldlExpiring", 0), line("readyForNext", 1), line("weekendClasses", 2, { seatsUsed: 13, capacity: 20, saturday: "2026-11-28", sunday: "2026-11-29" })] };
const data = {
  bounded: false, learners: 12, months: [{month:"2026-12", slots: 10, taken: 7, booked: 6, remaining: 3}],
  requests: { total: 8, requested: 2, accepted: 5, declined: 1, lastSevenDays: 3, acceptanceRate: 83, recent: [{ id: "b1", name: "Fictional Learner", licenceClass: "DA", status: "requested", totalSen: 378000, createdAt: "2026-11-27T01:00:00Z" }] },
  funnel: [["requested", 8], ["accepted", 5], ["registrationVerified", 4], ["firstStagePaid", 3], ["placed", 2]].map(([key, count]) => ({ key, count })),
  byStage: [{ key: "registered", count: 4 }, { key: "kpp01_theory", count: 8 }], byClass: [{ licenceClass: "DA", count: 12 }],
  money: { collectedSen: 540000, outstandingSen: 189000, learnersWithBalance: 3 }, upcoming: [{ id: "c1", start: "2026-11-28T02:00:00Z", capacity: 20, reserved: 18, status: "open" }],
  notTracked: ["listingViews", "bookingStarted", "lessonsBooked", "revenueTrend"],
};
beforeEach(() => { mockRole = "schoolAdmin"; mockLanguage = "en"; mockApi.mockReset(); mockApi.mockResolvedValue(data); mockTodayApi.mockReset(); mockTodayApi.mockResolvedValue(allClear); });
test("overview shows real figures and says 'Not tracked yet' for what is not recorded", async () => {
  render(<StaffHome />);
  expect(await screen.findByText("RM5,400")).toBeInTheDocument();
  expect(screen.getByText("RM1,890")).toBeInTheDocument(); expect(screen.getByText("7 of 10 taken")).toBeInTheDocument();
  expect(screen.getAllByText("Not tracked yet").length).toBeGreaterThanOrEqual(4);
  expect(screen.getByText("Listing viewed")).toBeInTheDocument();
  expect(screen.getByText("18 / 20 seats")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Manage slots" })).toHaveAttribute("href", "/portal/monthly-slots");
  expect(screen.queryByText("Acceptance rate")).not.toBeInTheDocument();
});
test("an unopened month is labelled explicitly", async () => {
  mockApi.mockResolvedValue({...data,months:[{month:"2026-12",slots:null,taken:0,booked:0}]});
  render(<StaffHome />);
  expect((await screen.findAllByText("Not open yet")).length).toBeGreaterThan(0);
});
test("an instructor sees no figures, no money and makes no overview request", () => {
  mockRole = "instructor"; render(<StaffHome />);
  expect(mockApi).not.toHaveBeenCalled(); expect(document.body.textContent).not.toMatch(/RM\d|Collected|Balance to collect/);
});
test("a failed load shows an error with a retry button and no stale numbers", async () => {
  mockApi.mockRejectedValueOnce(new Error("x")).mockResolvedValueOnce(data);
  render(<StaffHome />); expect(await screen.findByRole("alert")).toHaveTextContent("The overview could not be loaded");
  expect(screen.queryByText("RM5,400")).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Try again" })); expect(await screen.findByText("RM5,400")).toBeInTheDocument();
});
test("Bahasa Malaysia overview shows one language only", async () => {
  mockLanguage = "bm"; render(<StaffHome />);
  expect(await screen.findByText("Slot bulanan")).toBeInTheDocument();
  expect(screen.getAllByText("Belum dijejak").length).toBeGreaterThan(0);
  expect(document.body.textContent).not.toMatch(/Recent requests|Not tracked yet|Collected/);
});


test("zero and small slot counts keep their actual proportions", async () => {
  mockApi.mockResolvedValue({...data, months: [{month:"2026-12",taken:1,slots:999},{month:"2027-01",taken:0,slots:10}]});
  const {container} = render(<StaffHome />);
  await screen.findByText("Monthly slots");
  const widths = [...container.querySelectorAll("[style]")].map(e => e.style.width);
  expect(widths).toContain("0%");
  expect(widths).toContain(1/999*100+"%");
});

test("Today card shows only non-zero lines, each linked to its filtered screen", async () => {
  mockTodayApi.mockResolvedValue(busy); render(<StaffHome />);
  const card = (await screen.findByText("Registrations submitted, not yet verified")).closest("section");
  expect(within(card).getByText("Today at Alpha")).toBeInTheDocument();
  expect(within(card).queryByText(/waiting for a decision/)).not.toBeInTheDocument();
  expect(within(card).getByText("RM2,905.20 to collect")).toBeInTheDocument();
  expect(within(card).getByText(/13 \/ 20 seats used/)).toBeInTheDocument();
  expect(within(card).queryByText("Registrations unfinished after 48 hours")).not.toBeInTheDocument();
  expect(within(card).queryByText("LDLs expiring within 60 days")).not.toBeInTheDocument();
  expect(within(card).getAllByRole("link", { name: "Open" }).map(a => a.getAttribute("href"))).toEqual(["/portal/x-registrationsSubmitted", "/portal/x-stagePayable", "/portal/x-readyForNext", "/portal/x-weekendClasses"]);
  expect(within(card).queryByText("All clear today")).not.toBeInTheDocument();
});
test("Today card says 'All clear today' when every line is zero", async () => {
  render(<StaffHome />); expect(await screen.findByText("All clear today")).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Open" })).not.toBeInTheDocument();
});
test("Today card in Bahasa Malaysia", async () => {
  mockLanguage = "bm"; mockTodayApi.mockResolvedValue(busy); render(<StaffHome />);
  expect(await screen.findByText("Hari ini di Alpha")).toBeInTheDocument();
  expect(await screen.findByText("Pendaftaran dihantar, belum disahkan")).toBeInTheDocument();
  expect(screen.queryByText(/menunggu keputusan/)).not.toBeInTheDocument();
  expect(document.body.textContent).not.toMatch(/Booking requests waiting|All clear today/);
  mockTodayApi.mockResolvedValue(allClear);
});
test("an instructor never asks for Today", () => {
  mockRole = "instructor"; render(<StaffHome />); expect(mockTodayApi).not.toHaveBeenCalled();
});
