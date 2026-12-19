import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ScheduleWorkspace from "../ScheduleWorkspace";
import { staffCopy } from "@/lib/portal/staffCopy";
import { interpolate } from "@/lib/SiteLanguageContext";
const mockApi = jest.fn(); let mockRole = "schoolAdmin", mockLanguage = "en";
jest.mock("@/lib/portal/StaffContext", () => ({ useStaff: () => ({ status: "signedIn", member: { schoolId: "alpha", schoolName: "Alpha", role: mockRole }, callApi: mockApi }), useStaffCopy: () => ({ language: mockLanguage, t: (key, vars = {}) => interpolate(staffCopy[mockLanguage][key] || staffCopy[mockLanguage].error, vars) }) }));
const day = (date, dayKey, extra = {}) => ({ date, day: dayKey, open: ["08:00", "18:00"], closed: false, holiday: false, waitingFree: 0, ...extra });
const week = (extra = {}) => ({
  weekStart: "2026-11-23", thisWeek: "2026-11-23", prevWeek: "2026-11-16", nextWeek: "2026-11-30", today: "2026-11-26", hoursSet: true, bounded: false,
  grid: { startHour: 8, endHour: 18 },
  days: [day("2026-11-23", "mon"), day("2026-11-24", "tue"), day("2026-11-25", "wed", { open: null, closed: true }), day("2026-11-26", "thu"), day("2026-11-27", "fri"), day("2026-11-28", "sat"), day("2026-11-29", "sun", { open: null, holiday: true })],
  classes: [{ id: "kpp01-2026-11-28", type: "KPP01", name: null, date: "2026-11-28", endDate: "2026-11-28", startTime: "10:00", endTime: "16:00", capacity: 10, reserved: 7, status: "open" }],
  waiting: [],
  ...extra,
});
beforeEach(() => { mockRole = "schoolAdmin"; mockLanguage = "en"; mockApi.mockReset(); mockApi.mockResolvedValue(week()); });

test("week grid shows classes with batch name, time and seats; closed days and holidays are marked", async () => {
  render(<ScheduleWorkspace />);
  const grid = await screen.findByTestId("schedule-grid");
  const block = within(grid).getByRole("button", { name: /KPP01 · 28 Nov/ });
  expect(block).toHaveTextContent("10:00–16:00"); expect(block).toHaveTextContent("7 / 10 seats");
  expect(within(grid).getByText("Closed")).toBeInTheDocument(); expect(within(grid).getByText("Holiday")).toBeInTheDocument();
  expect(grid.querySelector('[data-day="2026-11-25"]').className).toContain("bg-[#e9e7df]");
  expect(within(grid).getByText("08:00")).toBeInTheDocument(); expect(within(grid).getByText("17:00")).toBeInTheDocument();
  expect(screen.getByTestId("schedule-list")).toHaveTextContent("No classes");
  expect(screen.queryByText(/Opening hours not set yet/)).not.toBeInTheDocument();
  expect(mockApi).toHaveBeenCalledWith("/api/portal/schedule", { method: "GET" });
});

test("previous, next and This week load other weeks", async () => {
  render(<ScheduleWorkspace />);
  await screen.findByTestId("schedule-grid");
  expect(screen.getByRole("button", { name: "This week" })).toBeDisabled();
  mockApi.mockResolvedValueOnce(week({ weekStart: "2026-11-30", prevWeek: "2026-11-23", nextWeek: "2026-12-07", classes: [] }));
  await userEvent.click(screen.getByRole("button", { name: "Next week" }));
  expect(mockApi).toHaveBeenLastCalledWith("/api/portal/schedule?week=2026-11-30", { method: "GET" });
  expect(await screen.findByText("No classes this week.")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "This week" }));
  expect(mockApi).toHaveBeenLastCalledWith("/api/portal/schedule?week=2026-11-23", { method: "GET" });
  await userEvent.click(screen.getByRole("button", { name: "Previous week" }));
});

test("without opening hours the notice points to Setup → Hours", async () => {
  mockApi.mockResolvedValue(week({ hoursSet: false }));
  render(<ScheduleWorkspace />);
  expect(await screen.findByText("Opening hours not set yet. Set them in Setup → Hours.")).toBeInTheDocument();
});

test("Bahasa Malaysia shows one language, and an instructor gets no schedule", async () => {
  mockLanguage = "bm"; mockApi.mockResolvedValue(week({ hoursSet: false }));
  const { unmount } = render(<ScheduleWorkspace />);
  expect(await screen.findByText("Waktu operasi belum ditetapkan. Tetapkan di Tetapan → Waktu.")).toBeInTheDocument();
  expect(screen.getAllByText("7 / 10 kerusi").length).toBe(2);
  expect(document.body.textContent).not.toMatch(/seats|Next week|Closed/);
  unmount(); mockRole = "instructor"; mockApi.mockClear(); render(<ScheduleWorkspace />);
  expect(screen.getByRole("alert")).toBeInTheDocument(); expect(mockApi).not.toHaveBeenCalled();
});

const detail = { class: { id: "kpp01-2026-11-28", type: "KPP01", name: null, date: "2026-11-28", endDate: "2026-11-28", startTime: "10:00", endTime: "16:00", capacity: 10, reserved: 2, status: "open", instructor: null, vehicle: null },
  learners: [
    { id: "e1", name: "Aina Fiksyen", licenceClass: "BFULL", stage: "kpp01_theory", hold: false, completed: false, payment: { paidStages: 1, stages: 2, status: "part" } },
    { id: "e2", name: "Tan Rekaan", licenceClass: "DA", stage: "registered", hold: true, completed: false, payment: { paidStages: 0, stages: 3, status: "unpaid" } },
  ], bounded: false };
test("clicking a class opens a panel with its learners, their links and See in Pipeline", async () => {
  mockApi.mockImplementation(url => Promise.resolve(url.includes("?class=") ? detail : week()));
  render(<ScheduleWorkspace />);
  await userEvent.click(within(await screen.findByTestId("schedule-grid")).getByRole("button", { name: /KPP01 · 28 Nov/ }));
  const panel = await screen.findByRole("dialog");
  expect(mockApi).toHaveBeenLastCalledWith("/api/portal/schedule?class=kpp01-2026-11-28", { method: "GET" });
  expect(await within(panel).findByRole("link", { name: "Aina Fiksyen" })).toHaveAttribute("href", "/portal/learners/e1");
  expect(within(panel).getByText("B Full")).toBeInTheDocument();
  expect(within(panel).getByText("1 of 2 stages paid")).toBeInTheDocument();
  expect(within(panel).getByText("Not paid yet")).toBeInTheDocument();
  expect(within(panel).getByText("On hold")).toBeInTheDocument();
  expect(within(panel).getByDisplayValue("2 / 10 seats")).toBeInTheDocument();
  expect(within(panel).queryByText("Instructor")).not.toBeInTheDocument();
  expect(within(panel).getByRole("link", { name: "See in Pipeline" })).toHaveAttribute("href", "/portal/pipeline?batch=kpp01-2026-11-28");
});

test("learners waiting for a class: licence, time waited, availability chips, and free counts per day", async () => {
  const data = week({ waiting: [
    { id: "w1", name: "Hana Fiksyen", licenceClass: "B2", waitingSince: "2026-11-19T02:00:00Z", preferredTimes: ["mon:evening", "sat:morning"] },
    { id: "w2", name: "Ong Rekaan", licenceClass: "BFULL", waitingSince: "2026-11-26T01:00:00Z", preferredTimes: [] },
  ] });
  data.days[5].waitingFree = 1; data.days[0].waitingFree = 1;
  mockApi.mockResolvedValue(data); render(<ScheduleWorkspace />);
  const list = await screen.findByTestId("waiting-list");
  expect(within(list).getByRole("link", { name: "Hana Fiksyen" })).toHaveAttribute("href", "/portal/learners/w1");
  expect(within(list).getByText("Waiting 7 days")).toBeInTheDocument(); expect(within(list).getByText("Waiting since today")).toBeInTheDocument();
  expect(within(list).getByText("Mon · Evening")).toBeInTheDocument(); expect(within(list).getByText("Sat · Morning")).toBeInTheDocument();
  expect(within(list).getByText("No times given")).toBeInTheDocument(); expect(screen.getByTestId("waiting-no-preference")).toHaveTextContent("1 waiting with no preference"); expect(within(list).getByText("B Full")).toBeInTheDocument();
  expect(screen.getAllByTestId("free-2026-11-28")[0]).toHaveTextContent("1 waiting learners free");
  expect(screen.queryAllByTestId("free-2026-11-25")).toHaveLength(0);
});
test("nobody waiting says so", async () => {
  render(<ScheduleWorkspace />); expect(await screen.findByText("No one is waiting for a class.")).toBeInTheDocument();
  expect(screen.queryByTestId("waiting-no-preference")).not.toBeInTheDocument();
});

test("no-preference line in Bahasa Malaysia", async () => {
  mockLanguage = "bm"; mockApi.mockResolvedValue(week({ waiting: [{ id: "w3", name: "Siti Contoh", licenceClass: "DA", waitingSince: "2026-11-20T02:00:00Z", preferredTimes: [] }, { id: "w4", name: "Lee Contoh", licenceClass: "DA", waitingSince: "2026-11-21T02:00:00Z", preferredTimes: [] }] }));
  render(<ScheduleWorkspace />);
  expect(await screen.findByTestId("waiting-no-preference")).toHaveTextContent("2 menunggu tanpa pilihan masa");
});
