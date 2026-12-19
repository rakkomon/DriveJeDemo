import { render, screen } from "@testing-library/react";
import SettingsTabs from "../SettingsTabs";
import AutomationsPage from "../AutomationsPage";
import { staffCopy } from "@/lib/portal/staffCopy";
import { SETTINGS_TABS, STAFF_NAVIGATION, navActive } from "@/lib/portal/staffNavigation";
let mockRole = "schoolAdmin", mockPath = "/portal/settings/staff", mockLanguage="en";
jest.mock("next/navigation", () => ({ usePathname: () => mockPath }));
jest.mock("@/lib/portal/StaffContext", () => ({ useStaff: () => ({ member: { role: mockRole } }), useStaffCopy: () => ({ language: mockLanguage, t: key => staffCopy[mockLanguage][key] || key }) }));
test("Staff, Vehicles and Hours are Settings tabs; the open tab is marked current", () => {
  render(<SettingsTabs />);
  for (const name of ["Staff", "Vehicles", "Hours"]) expect(screen.getByRole("link", { name })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Staff" })).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("link", { name: "Vehicles" })).toHaveAttribute("href", "/portal/settings/vehicles");
});
test("instructors see no settings tabs", () => { mockRole = "instructor"; const { container } = render(<SettingsTabs />); expect(container).toBeEmptyDOMElement(); mockRole = "schoolAdmin"; });
test("every navigation and tab key has English and Bahasa Malaysia copy", () => {
  for (const [key] of [...STAFF_NAVIGATION.schoolAdmin, ...STAFF_NAVIGATION.instructor, ...SETTINGS_TABS]) { expect(staffCopy.en[key]).toBeTruthy(); expect(staffCopy.bm[key]).toBeTruthy(); }
});
test("a nested route keeps its parent highlighted, and Overview only matches /portal", () => {
  expect(navActive("/portal/settings/staff", "/portal/settings")).toBe(true);
  expect(navActive("/portal/pipeline/kpp01_theory", "/portal/pipeline")).toBe(true);
  expect(navActive("/portal/settings", "/portal")).toBe(false);
  expect(navActive("/portal", "/portal")).toBe(true);
});
test("automations page states plainly what is not built and has no switches", () => {
  render(<AutomationsPage />);
  expect(screen.getByRole("heading", { name: "Automations" })).toBeInTheDocument();
  expect(screen.getAllByText("Set during setup").length).toBeGreaterThan(0);
  expect(screen.queryByRole("switch")).not.toBeInTheDocument();
});
test("automations are refused to non-admins", () => { mockRole = "instructor"; render(<AutomationsPage />); expect(screen.getByRole("alert")).toHaveTextContent("Only a school administrator"); mockRole = "schoolAdmin"; });

test.each(["en","bm"])("automations describe the built office workflows in %s", language=>{
  mockLanguage=language;render(<AutomationsPage/>);const copy=staffCopy[language];
  expect(screen.getAllByText(copy.autoStatus_active)).toHaveLength(3);
  // Seat placement is described as three rows: class placement, schedule matching, and the timetable set up with the school.
  for (const key of ["autoClassPlacement","autoScheduleMatch","autoTimetable"]) { expect(screen.getByText(copy[key])).toBeInTheDocument(); expect(screen.getByText(copy[key+"Body"])).toBeInTheDocument(); }
  expect(screen.getByText(copy.autoStatus_withYou)).toBeInTheDocument();
  expect(document.body.textContent).not.toMatch(/Seat placement|Penempatan kerusi/);
  expect(screen.getAllByText(copy.autoStatus_manual)).toHaveLength(2);
  expect(screen.getByText(copy.autoStatus_today)).toBeInTheDocument();
  expect(screen.getByText(copy.autoPaymentReminder)).toBeInTheDocument();
  expect(screen.getByText(copy.autoNudgeBody)).toBeInTheDocument();
  expect(screen.getByText(copy.autoHumansBody)).toBeInTheDocument();
  mockLanguage="en";
});
