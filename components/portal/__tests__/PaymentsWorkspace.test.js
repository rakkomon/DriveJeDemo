import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PaymentsWorkspace, { rowSummary, stageStates } from "../PaymentsWorkspace";
import { staffCopy } from "@/lib/portal/staffCopy";
import { interpolate } from "@/lib/SiteLanguageContext";
const mockApi = jest.fn(); let mockRole = "schoolAdmin", mockLanguage = "en";
jest.mock("@/lib/portal/StaffContext", () => ({ useStaff: () => ({ status: "signedIn", member: { schoolId: "alpha", role: mockRole }, callApi: (...a) => mockApi(...a) }), useStaffCopy: () => ({ language: mockLanguage, t: (key, vars = {}) => interpolate(staffCopy[mockLanguage][key] || staffCopy[mockLanguage].error, vars) }) }));
const stages = (received = [0, 0, 0], trigger = ["On acceptance", "Before lessons", null]) => [126000, 126000, 126000].map((amountSen, i) => ({ id: `s${i + 1}`, amountSen, trigger: trigger[i], receivedSen: received[i] }));
const learner = (id, name, extra = {}) => ({ id, name, licenceClass: "DA", registrationVerified: true, stages: stages(), entries: [], ...extra });
const entry = (id, kind, stageId, extra = {}) => ({ id, kind, stageId, amountSen: 126000, recordedAt: "2026-11-27T02:00:00.000Z", method: kind === "recorded" ? "cash" : null, reference: kind === "recorded" ? "R-1" : null, sourceEntryId: null, reasonCode: null, ...extra });
const summary={collected:630000,thisMonth:126000,outstanding:1260000,withBalance:4,payable:378000,payableN:3,policy:378000,policyN:3,counts:{all:5,payable:3,policy:3,registration:1,settled:1}};
beforeEach(() => {
  mockRole = "schoolAdmin"; mockLanguage = "en"; mockApi.mockReset(); Object.defineProperty(global.crypto, "randomUUID", { configurable: true, value: () => "test-payment-key-0001" });
  mockApi.mockImplementation(async (path, options) => options?.method === "GET" ? { summary, nextCursor: null, rows: [
    learner("a", "Aina Rahman", { stages: stages([126000, 0, 0]), entries: [entry("e1", "recorded", "s1")] }),
    learner("b", "Daniel Lim", { stages: stages([126000, 0, 0]) }),
    learner("c", "Mei Tan", { registrationVerified: false }),
    learner("d", "Hakim Zul", { stages: stages([0, 0, 0]), entries: [entry("e2", "recorded", "s1"), entry("e3", "reversed", "s1", { sourceEntryId: "e2", reasonCode: "incorrect_amount", recordedAt: "2026-11-28T02:00:00.000Z" })] }),
    learner("e", "Farah Aziz", { stages: stages([126000, 126000, 126000]) })] } : { entryId: "x" });
});
test("stage states come only from recorded facts: paid, payable, awaiting policy, awaiting registration, reversed", () => {
  const s = stageStates(learner("a", "A", { stages: stages([126000, 0, 0]) })); expect(s.map(x => x.state)).toEqual(["paid", "payable", "policy"]);
  expect(stageStates(learner("c", "C", { registrationVerified: false })).map(x => x.state)).toEqual(["registration", "registration", "registration"]);
  expect(stageStates(learner("d", "D", { entries: [entry("e3", "reversed", "s1")] }))[0]).toMatchObject({ state: "payable", wasReversed: true });
  expect(rowSummary(learner("a", "A", { stages: stages([126000, 0, 0]) }))).toMatchObject({ total: 378000, received: 126000, balance: 252000 });
});
test("KPI cards, learner table with stage chips and a note that due dates are not tracked", async () => {
  render(<PaymentsWorkspace />);
  expect(await screen.findByText("Aina Rahman")).toBeInTheDocument();
  const card = label => screen.getByText(label, { selector: "p" }).closest("article");
  expect(within(card("Collected")).getByText("RM6,300")).toBeInTheDocument();       // 126000×(1+1+0+0+3) sen = RM6,300
  expect(within(card("Payable now")).getByText("RM3,780")).toBeInTheDocument();     // Aina s2, Daniel s2, Hakim s1 = 3 × RM1,260
  expect(within(card("Rule to set")).getByText("RM3,780")).toBeInTheDocument(); // s3 for Aina, Daniel, Hakim
  expect(screen.getAllByText("Paid").length).toBeGreaterThan(0); expect(screen.getAllByText("Awaiting registration").length).toBeGreaterThan(0); expect(screen.getByText("Reversed", { selector: "span" })).toBeInTheDocument();
  expect(screen.getByText(/Due dates follow your school's payment rules/)).toBeInTheDocument();
  expect(screen.queryByText("Due this week")).not.toBeInTheDocument(); // no invented due-date figure
});
test("filter tabs and search narrow the table", async () => {
  render(<PaymentsWorkspace />); await screen.findByText("Aina Rahman");
  await userEvent.click(screen.getByRole("tab", { name: /Settled/ })); expect(screen.getByText("Farah Aziz")).toBeInTheDocument(); expect(screen.queryByText("Aina Rahman")).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("tab", { name: /^All/ })); await userEvent.type(screen.getByRole("searchbox"), "mei"); expect(screen.getByText("Mei Tan")).toBeInTheDocument(); expect(screen.queryByText("Daniel Lim")).not.toBeInTheDocument();
});
test("record payment: the exact amount is read-only and is what is sent, with method and reference", async () => {
  render(<PaymentsWorkspace />); await screen.findByText("Aina Rahman");
  await userEvent.click(screen.getAllByRole("button", { name: "Record payment" })[1]);
  const dialog = screen.getByRole("dialog", { name: "Record payment" });
  const amount = within(dialog).getByLabelText("Exact amount"); expect(amount).toHaveAttribute("readonly"); expect(amount).toHaveValue("RM1,260.00");
  const save = within(dialog).getByRole("button", { name: "Record payment" }); expect(save).toBeDisabled();
  await userEvent.selectOptions(within(dialog).getByLabelText("Method"), "bank_transfer"); await userEvent.type(within(dialog).getByLabelText(/Reference/), "TRX-77"); await userEvent.click(save);
  await waitFor(() => expect(mockApi).toHaveBeenCalledWith("/api/portal/payments", { body: { id: "a", stageId: "s2", action: "record", amountSen: 126000, method: "bank_transfer", reference: "TRX-77" }, idempotencyKey: "test-payment-key-0001" }));
});
test("a learner without verified registration cannot be paid and shows no Record payment button", async () => {
  render(<PaymentsWorkspace />); await screen.findByText("Mei Tan");
  const row = screen.getByText("Mei Tan").closest("tr"); expect(within(row).queryByRole("button", { name: "Record payment" })).not.toBeInTheDocument();
});
test("ledger shows payments and reversals clearly, and a reversal needs a reason", async () => {
  render(<PaymentsWorkspace />); await screen.findByText("Hakim Zul");
  await userEvent.click(within(screen.getByText("Hakim Zul").closest("tr")).getByRole("button", { name: "Ledger" }));
  const dialog = screen.getByRole("dialog", { name: "Ledger · Hakim Zul" });
  expect(within(dialog).getByText("Reversal · stage 1")).toBeInTheDocument(); expect(within(dialog).getByText("−RM1,260")).toBeInTheDocument(); expect(within(dialog).getByText("Reversed", { selector: "span" })).toBeInTheDocument();
  expect(within(dialog).queryByRole("button", { name: "Reverse" })).not.toBeInTheDocument();      // the reversed payment cannot be reversed twice
  await userEvent.click(within(screen.getByText("Aina Rahman").closest("tr")).getByRole("button", { name: "Ledger" }));
  await userEvent.click(within(screen.getByRole("dialog", { name: "Ledger · Aina Rahman" })).getByRole("button", { name: "Reverse" }));
  await userEvent.selectOptions(screen.getByLabelText("Reason for reversal"), "incorrect_amount"); await userEvent.click(screen.getByRole("button", { name: "Reverse payment" }));
  await waitFor(() => expect(mockApi).toHaveBeenCalledWith("/api/portal/payments", { body: { id: "a", stageId: "s1", action: "reverse", sourceEntryId: "e1", reasonCode: "incorrect_amount" }, idempotencyKey: "test-payment-key-0001" }));
});
test("a refused payment says so; a failed load shows a retry; instructors never load payments", async () => {
  mockApi.mockImplementation(async (path, options) => { if (options?.method === "GET") return { summary, nextCursor: null, rows: [learner("a", "Aina Rahman")] }; throw new Error("exactStageAmountRequired"); });
  const { unmount } = render(<PaymentsWorkspace />); await screen.findByText("Aina Rahman");
  await userEvent.click(screen.getAllByRole("button", { name: "Record payment" })[1]);
  await userEvent.type(within(screen.getByRole("dialog")).getByLabelText(/Reference/), "R-5"); await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Record payment" }));
  expect(await screen.findByText(/Payment refused/)).toBeInTheDocument(); unmount();
  mockApi.mockReset(); mockApi.mockRejectedValue(new Error("x")); const second = render(<PaymentsWorkspace />); expect(await screen.findByRole("alert")).toHaveTextContent("Payments could not be loaded"); second.unmount();
  mockRole = "instructor"; mockApi.mockClear(); render(<PaymentsWorkspace />); expect(screen.getByRole("alert")).toHaveTextContent("Only a school administrator"); expect(mockApi).not.toHaveBeenCalled(); expect(document.body.textContent).not.toMatch(/RM\d/);
});
test("Bahasa Malaysia payments show one language only", async () => {
  mockLanguage = "bm"; render(<PaymentsWorkspace />); expect(await screen.findByText("Boleh dibayar sekarang")).toBeInTheDocument();
  expect(document.body.textContent).not.toMatch(/Payable now|Collected|Record payment|Ledger/);
});

test("school totals and counts are independent of loaded rows", async () => {
  const school={...summary,payable:1655100,payableN:16,counts:{...summary.counts,all:30,payable:16}};
  mockApi.mockResolvedValue({summary:school,nextCursor:null,rows:[learner("a","One loaded learner")]});
  render(<PaymentsWorkspace/>); await screen.findByText("One loaded learner");
  expect(screen.getByRole("tab",{name:/Payable now.*16/})).toBeInTheDocument();
  expect(screen.getByText("RM16,551")).toBeInTheDocument();
  expect(screen.queryByText(/Based on the/)).not.toBeInTheDocument();
});
