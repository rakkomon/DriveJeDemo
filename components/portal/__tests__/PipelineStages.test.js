import { render, screen, waitFor, within, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PipelineWorkspace from "../PipelineWorkspace";
import StageView from "../StageView";
import { staffCopy } from "@/lib/portal/staffCopy";
import { interpolate } from "@/lib/SiteLanguageContext";
const mockApi = jest.fn(); let mockRole = "schoolAdmin", mockLanguage = "en", mockQuery = "";
jest.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(mockQuery) }));
jest.mock("@/lib/portal/StaffContext", () => { const auth = { status: "signedIn", callApi: (...a) => mockApi(...a) }; return {
  useStaff: () => ({ ...auth, member: { schoolId: "alpha", role: mockRole } }),
  useStaffCopy: () => ({ language: mockLanguage, t: (key, vars = {}) => interpolate(staffCopy[mockLanguage][key] || staffCopy[mockLanguage].error, vars) }) }; });
const NOW = "2026-11-28T02:00:00.000Z";
const row = (id, name, stage, extra = {}) => ({ id, name, stage, revision: 3, intakeId: null, hold: false, licenceClass: "DA", registrationVerified: true, firstStagePaid: true, completed: false, hours: { kpp02: 0, kpp03: 0, qti: 0 }, ldl: null, lastTest: null, retake: null, ...extra });
const klass = (id, start, capacity, reservedCount, extra = {}) => ({ id, type: "KPP01", status: "open", start, capacity, reservedCount, revision: 1, ...extra });
let state;
beforeEach(() => {
  mockRole = "schoolAdmin"; mockLanguage = "en"; mockQuery = ""; mockApi.mockReset();
  Object.defineProperty(global.crypto, "randomUUID", { configurable: true, value: () => "test-command-key-0001" });
  state = { now: NOW, bounded: false,
    rows: [row("a", "Aina Rahman", "kpp01_theory", { intakeId: "kpp01-2026-11-28" }), row("b", "Daniel Lim", "kpp01_theory", { intakeId: "kpp01-2026-11-28", licenceClass: "B2" }), row("w", "Mei Tan", "registered"), row("u", "Priya Devi", "registered", { firstStagePaid: false }),
      row("c", "Hakim Zul", "kpp01_computer"), row("l", "Arif Hassan", "ldl", { ldl: { number: "LDL 1", issuedOn: "2026-11-20", expiresOn: "2028-11-20" } }), row("k", "Farah Aziz", "kpp02", { hours: { kpp02: 180, kpp03: 0, qti: 0 } }), row("p", "Ravi Kumar", "pdl", { completed: true }), row("r", "Sara Lee", "retake", { retake: { of: "kpp01_computer", reason: "below_pass_mark", nextAttemptOn: "2026-12-05" } })],
    classes: [klass("kpp01-2026-11-28", "2026-11-28T02:00:00.000Z", 20, 2), klass("kpp01-2026-12-05", "2026-12-05T02:00:00.000Z", 20, 0)] };
  mockApi.mockImplementation(async (path, options) => {
    if (path.startsWith("/api/portal/pipeline?attendance=")) return { seated: ["a", "b"], attendance: { a: "present" } };
    if (path === "/api/portal/pipeline" && options?.method === "GET") return state;
    if (options?.body?.action === "reconcile") return { processed: 0 };
    return { ok: true };
  });
});
const setDate = (el, value) => fireEvent.change(el, { target: { value } });
const posts = () => mockApi.mock.calls.filter(c => c[1]?.body && c[1].body.action !== "reconcile");

test("every stage card on the board opens its stage view, and KPP01 has no page of its own in the sidebar", async () => {
  render(<PipelineWorkspace />);
  const link = await screen.findByRole("link", { name: /KPP01 theory/ });
  expect(link).toHaveAttribute("href", "/portal/pipeline/kpp01_theory");
  const stages = ["registered", "kpp01_theory", "kpp01_computer", "ldl", "kpp02", "kpp03", "qti", "jpj", "pdl", "retake"];
  expect(stages.map(s => screen.getAllByRole("link").some(l => l.getAttribute("href") === `/portal/pipeline/${s}`))).toEqual(stages.map(() => true));
  expect(within(link).getByText("Aina Rahman")).toBeInTheDocument();
  expect(document.body.textContent).not.toMatch(/ \/ [A-Z][a-z]+ (?:pelajar|Berdaftar)/);
});
test("the board still lists learners when placement reconciliation fails", async () => {
  mockApi.mockImplementation(async (path, options) => { if (options?.body?.action === "reconcile") throw new Error("slow"); return state; });
  render(<PipelineWorkspace />); expect(await screen.findByText("Aina Rahman")).toBeInTheDocument(); expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});
test("a failed pipeline load shows an error and a retry, and instructors are refused", async () => {
  mockApi.mockRejectedValue(new Error("offline")); const { unmount } = render(<PipelineWorkspace />);
  expect(await screen.findByRole("alert")).toHaveTextContent("The pipeline could not be loaded"); expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument(); unmount();
  mockRole = "instructor"; mockApi.mockClear(); render(<PipelineWorkspace />); expect(screen.getByRole("alert")).toHaveTextContent("Only a school administrator"); expect(mockApi).not.toHaveBeenCalled();
});
test("KPP01 stage: weekly intakes with seats used and limit, roster and attendance from the server", async () => {
  render(<StageView stage="kpp01_theory" />);
  expect(await screen.findByText("2 / 20 seats", { selector: "strong" })).toBeInTheDocument(); expect(screen.getAllByText("18 seats left").length).toBeGreaterThan(0);
  expect(screen.getByRole("button", { name: "Open new weeks" })).toBeInTheDocument(); expect(screen.getByRole("link", { name: /Pipeline/ })).toHaveAttribute("href", "/portal/pipeline");
  expect(await screen.findByText(/Present 1 · Absent 0 · Not marked 1/)).toBeInTheDocument();
  await userEvent.click(within(screen.getAllByRole("group", { name: "Attendance" })[1]).getByRole("button", { name: "Absent" }));
  await userEvent.click(screen.getByRole("button", { name: "Save attendance" }));
  await waitFor(() => expect(posts().at(-1)[1].body).toEqual({ action: "attendance", classId: "kpp01-2026-11-28", entries: [{ id: "b", status: "absent" }] }));
});
test("KPP01 stage: moving a learner needs a reason and evidence, and is sent with the evidence reference", async () => {
  render(<StageView stage="kpp01_theory" />);
  await userEvent.click((await screen.findAllByRole("button", { name: "Move" }))[0]);
  const dialog = screen.getByRole("dialog", { name: "Assign or move to a week" });
  const confirm = within(dialog).getByRole("button", { name: "Confirm move" }); expect(confirm).toBeDisabled();
  await userEvent.selectOptions(within(dialog).getByLabelText("To week"), "kpp01-2026-12-05");
  expect(within(dialog).getByText("20 seats left")).toBeInTheDocument(); expect(confirm).toBeDisabled();
  await userEvent.selectOptions(within(dialog).getByLabelText("Reason"), "learner_requested");
  await userEvent.type(within(dialog).getByLabelText(/Evidence reference/), "chat-27nov"); expect(confirm).toBeEnabled();
  await userEvent.click(confirm);
  await waitFor(() => expect(posts().at(-1)[1].body).toEqual({ action: "move", id: "a", classId: "kpp01-2026-12-05", reasonCode: "learner_requested", evidenceRef: "chat-27nov" }));
});
test("KPP01 stage: opening new weeks needs a confirmed seat limit and posts to the scoped setup API", async () => {
  render(<StageView stage="kpp01_theory" />);
  await userEvent.click(await screen.findByRole("button", { name: "Open new weeks" })); const dialog = screen.getByRole("dialog");
  const open = within(dialog).getByRole("button", { name: "Open weeks" }); expect(open).toBeDisabled();
  setDate(within(dialog).getByLabelText("First day"), "2026-12-12"); await userEvent.type(within(dialog).getByLabelText(/Seat limit per day/), "20"); expect(within(dialog).getByText(/Your school sets the seat limit during setup/)).toBeInTheDocument();
  await userEvent.click(open);
  await waitFor(() => expect(mockApi).toHaveBeenCalledWith("/api/portal/setup", expect.objectContaining({ body: { kind: "classes", data: { from: "2026-12-12", weeks: 1, capacity: 20 } } })));
});
test("KPP01 stage opened from the inbox preselects the learner to place", async () => {
  mockQuery = "learner=w"; render(<StageView stage="kpp01_theory" />);
  const dialog = await screen.findByRole("dialog", { name: "Assign or move to a week" }); expect(within(dialog).getByLabelText("Learner")).toHaveValue("w");
});
test("computer test stage: result is calculated from the pass mark, never typed", async () => {
  render(<StageView stage="kpp01_computer" />);
  await userEvent.click(await screen.findByRole("button", { name: "Record result" })); const dialog = screen.getByRole("dialog", { name: "Record test result" });
  expect(within(dialog).getByLabelText("Result (calculated)")).toHaveValue("Enter a score");
  await userEvent.type(within(dialog).getByLabelText("Score"), "41"); expect(within(dialog).getByLabelText("Result (calculated)")).toHaveValue("Fail — learner moves to Retake");
  await userEvent.clear(within(dialog).getByLabelText("Score")); await userEvent.type(within(dialog).getByLabelText("Score"), "42"); expect(within(dialog).getByLabelText("Result (calculated)")).toHaveValue("Pass");
  await userEvent.selectOptions(within(dialog).getByLabelText("Test type"), "70"); expect(within(dialog).getByLabelText("Result (calculated)")).toHaveValue("Fail — learner moves to Retake");
  await userEvent.clear(within(dialog).getByLabelText("Score")); await userEvent.type(within(dialog).getByLabelText("Score"), "56");
  setDate(within(dialog).getByLabelText("Test date"), "2026-11-27"); await userEvent.type(within(dialog).getByLabelText(/Evidence reference/), "slip-001");
  await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));
  await waitFor(() => expect(posts().at(-1)[1].body).toEqual({ action: "milestone", id: "c", revision: 3, result: "passed", occurredOn: "2026-11-27", evidenceRef: "slip-001", details: { score: 56, total: 70 } }));
});
test("a failed result records the reason and the next attempt", async () => {
  render(<StageView stage="kpp01_computer" />);
  await userEvent.click(await screen.findByRole("button", { name: "Record result" })); const dialog = screen.getByRole("dialog");
  await userEvent.type(within(dialog).getByLabelText("Score"), "30"); setDate(within(dialog).getByLabelText("Test date"), "2026-11-27"); await userEvent.type(within(dialog).getByLabelText(/Evidence reference/), "slip-002"); setDate(within(dialog).getByLabelText("Next attempt (optional)"), "2026-12-05");
  await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));
  await waitFor(() => expect(posts().at(-1)[1].body.details).toEqual({ score: 30, total: 50, failReason: "below_pass_mark", nextAttemptOn: "2026-12-05" }));
});
test("a refused command shows its reason in the drawer", async () => {
  mockApi.mockImplementation(async (path, options) => { if (options?.body?.action === "milestone") throw new Error("resultMismatch"); if (path.includes("attendance=")) return { seated: [], attendance: {} }; return state; });
  render(<StageView stage="kpp01_computer" />);
  await userEvent.click(await screen.findByRole("button", { name: "Record result" })); const dialog = screen.getByRole("dialog");
  await userEvent.type(within(dialog).getByLabelText("Score"), "45"); setDate(within(dialog).getByLabelText("Test date"), "2026-11-27"); await userEvent.type(within(dialog).getByLabelText(/Evidence reference/), "slip-003");
  await userEvent.click(within(dialog).getByRole("button", { name: "Save" })); expect(await within(dialog).findByText("The result does not match the score and the pass mark.")).toBeInTheDocument();
});
test("LDL stage: expiry is calculated two years on and shown, not typed", async () => {
  render(<StageView stage="ldl" />);
  expect(await screen.findByText("LDL 1")).toBeInTheDocument(); expect(screen.getByText("Valid")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Record LDL" })); const dialog = screen.getByRole("dialog", { name: "Record LDL" });
  expect(within(dialog).getByLabelText("Expiry (calculated)")).toHaveAttribute("readonly");
  await userEvent.type(within(dialog).getByLabelText("LDL number"), "LDL 99"); setDate(within(dialog).getByLabelText("Issue date"), "2026-11-20");
  expect(within(dialog).getByLabelText("Expiry (calculated)").value).toMatch(/2028/);
  await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));
  await waitFor(() => expect(posts().at(-1)[1].body).toEqual({ action: "ldl", id: "l", revision: 3, number: "LDL 99", issuedOn: "2026-11-20" }));
});
test("KPP02 stage: hours logged against the JPJ minimum; passing below it needs an explicit confirmation", async () => {
  render(<StageView stage="kpp02" />);
  expect(await screen.findByText("3h of 5h 30m")).toBeInTheDocument(); expect(screen.getByText("Below the JPJ minimum")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Mark stage passed" })); const dialog = screen.getByRole("dialog");
  setDate(within(dialog).getByLabelText("Date"), "2026-11-27"); await userEvent.type(within(dialog).getByLabelText(/Evidence reference/), "log-9");
  const save = within(dialog).getByRole("button", { name: "Save" }); expect(save).toBeDisabled();
  await userEvent.click(within(dialog).getByLabelText(/I confirm this learner passes below/)); expect(save).toBeEnabled(); await userEvent.click(save);
  await waitFor(() => expect(posts().at(-1)[1].body).toEqual({ action: "milestone", id: "k", revision: 3, result: "passed", occurredOn: "2026-11-27", evidenceRef: "log-9", details: { confirmBelowMinimum: true } }));
});
test("hours are logged in minutes with a date and evidence", async () => {
  render(<StageView stage="kpp02" />);
  await userEvent.click(await screen.findByRole("button", { name: "Log hours" })); const dialog = screen.getByRole("dialog", { name: "Log practical hours" });
  await userEvent.clear(within(dialog).getByLabelText("Minutes (15–480)")); await userEvent.type(within(dialog).getByLabelText("Minutes (15–480)"), "90"); setDate(within(dialog).getByLabelText("Date"), "2026-11-27"); await userEvent.type(within(dialog).getByLabelText(/Evidence reference/), "log-10");
  await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));
  await waitFor(() => expect(posts().at(-1)[1].body).toEqual({ action: "hours", id: "k", revision: 3, minutes: 90, occurredOn: "2026-11-27", evidenceRef: "log-10" }));
});
test("registered, retake and PDL stages show their own content", async () => {
  const { unmount } = render(<StageView stage="registered" />);
  expect(await screen.findByText("Ready for intake", { selector: "span" })).toBeInTheDocument(); expect(screen.getByText("Waiting for first payment")).toBeInTheDocument(); expect(screen.getByRole("link", { name: "Place in a week" })).toHaveAttribute("href", "/portal/pipeline/kpp01_theory?learner=w"); unmount();
  const second = render(<StageView stage="retake" />); expect(await screen.findByText("Below the pass mark")).toBeInTheDocument(); expect(screen.getAllByText("KPP01 computer test").length).toBeGreaterThan(1); second.unmount();
  render(<StageView stage="pdl" />); expect(await screen.findByText("Ravi Kumar")).toBeInTheDocument(); expect(screen.getAllByText("Licensed").length).toBeGreaterThan(0);
});
test("Bahasa Malaysia stage view shows one language only", async () => {
  mockLanguage = "bm"; render(<StageView stage="kpp01_computer" />);
  expect(await screen.findByRole("button", { name: "Rekod keputusan" })).toBeInTheDocument(); expect(screen.getByText("Markah lulus")).toBeInTheDocument(); expect(document.body.textContent).not.toMatch(/Record result|Pass marks|Learners in this stage/);
});
