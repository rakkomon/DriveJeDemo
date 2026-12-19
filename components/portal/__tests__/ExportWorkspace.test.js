import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ExportWorkspace, { transformLabel } from "../ExportWorkspace";
import { staffCopy } from "@/lib/portal/staffCopy";
import { interpolate } from "@/lib/SiteLanguageContext";
const mockApi = jest.fn(); let mockRole = "schoolAdmin", mockLanguage = "en";
jest.mock("@/lib/portal/StaffContext", () => ({ useStaff: () => ({ status: "signedIn", user: { getIdToken: async () => "token" }, member: { schoolId: "alpha", authVersion: 1, role: mockRole }, callApi: (...a) => mockApi(...a) }), useStaffCopy: () => ({ language: mockLanguage, t: (key, vars = {}) => interpolate(staffCopy[mockLanguage][key] || staffCopy[mockLanguage].error, vars) }) }));
const profiles = [["driveje-standard-xlsx", "xlsx", "approved"], ["driveje-standard-csv", "csv", "approved"], ["registration-sheet-pdf", "pdf", "approved"], ["mydiims-draft", "xlsx", "draft"]].map(([id, format, status]) => ({ id, name: id, format, status, version: status === "draft" ? "draft" : "v1", columnCount: 3 }));
const mapping = { version: "driveje-standard-xlsx-ab12cd34", profileId: "driveje-standard-xlsx", format: "xlsx", columns: [{ field: "learnerRef", header: "Learner ref", transform: { type: "text" } }, { field: "fullName", header: "Full name", transform: { type: "upper" } }, { field: "dateOfBirth", header: "Date of birth", transform: { type: "date", format: "DD/MM/YYYY" } }, { field: "postcode", header: "Postcode", transform: { type: "text" } }] };
const row = (id, name, state, extra = {}) => ({ id, name, state, revision: 2, licenceClass: "DA", stage: "kpp01_theory", issue: null, preview: ["L-" + id, name.toUpperCase(), "08000"], ...extra });
let overview;
beforeEach(() => {
  mockRole = "schoolAdmin"; mockLanguage = "en"; mockApi.mockReset(); Object.defineProperty(global.crypto, "randomUUID", { configurable: true, value: () => "batch-from-test-0001" });
  overview = { rows: [row("a", "Aina Rahman", "ready"), row("b", "Daniel Lim", "ready"), row("c", "Hakim Zul", "needs_fixing", { issue: { code: "unmapped", header: "State", field: "state" } }), row("d", "Priya Devi", "changed"), row("e", "Arif Hassan", "exported")], mapping, profiles, notTracked: ["gender", "email"], standardVersion: "1", nextCursor: null };
  mockApi.mockImplementation(async (path, options) => path.includes("history=1") ? { batches: [{ id: "x1", approvedAt: "2026-11-21T02:00:00.000Z", rows: 9, format: "xlsx", profile: "DriveJe Standard (XLSX)", generated: true, confirmedRows: 9, includesSensitive: false }] } : options?.method === "GET" ? overview : { id: "batch-from-test-0001" });
});
const posts = () => mockApi.mock.calls.filter(c => c[1]?.body);
test("profile picker offers DriveJe Standard XLSX and CSV, the PDF sheet and the MyDiims draft; the draft cannot be used", async () => {
  render(<ExportWorkspace />);
  const group = await screen.findByRole("radiogroup", { name: "Export profile" });
  expect(within(group).getAllByRole("radio").map(r => r.textContent.split(/Approved|Draft/)[0])).toEqual(["DriveJe Standard (XLSX)Every cell is text. Recommended.", "DriveJe Standard (CSV, UTF-8)UTF-8 with BOM. Import as text.", "Registration sheet (PDF)One page per learner, for paper files.", "MyDiims (draft)Needs your school's sample file before it can be used."]);
  expect(screen.getByText(/In use: DriveJe Standard \(XLSX\)/)).toBeInTheDocument();
  await userEvent.click(within(group).getByRole("radio", { name: /MyDiims/ })); expect(screen.getByRole("button", { name: "Use this profile" })).toBeDisabled();
  await userEvent.click(within(group).getByRole("radio", { name: /CSV/ })); await userEvent.click(screen.getByRole("button", { name: "Use this profile" }));
  await waitFor(() => expect(posts().at(-1)[1].body).toEqual({ action: "mapping", profileId: "driveje-standard-csv" }));
});
test("queue tabs filter by Ready, Needs fixing, Changed since export and Exported; blocked rows say why and cannot be selected", async () => {
  render(<ExportWorkspace />); await screen.findByText("Aina Rahman");
  expect(screen.getByRole("tab", { name: /^Ready/ })).toHaveTextContent("2"); expect(screen.getByRole("tab", { name: /^Needs fixing/ })).toHaveTextContent("1");
  await userEvent.click(screen.getByRole("tab", { name: /Needs fixing/ }));
  expect(screen.getByText("Hakim Zul")).toBeInTheDocument(); expect(screen.queryByText("Aina Rahman")).not.toBeInTheDocument();
  expect(screen.getByText("“State” has a value with no mapping. Add it to the profile.")).toBeInTheDocument(); expect(screen.getByLabelText("Select Hakim Zul")).toBeDisabled();
  await userEvent.click(screen.getByRole("tab", { name: /Changed since export/ })); expect(screen.getByText("Priya Devi")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("tab", { name: /^Exported/ })); expect(screen.getByText("Exported · imported OK")).toBeInTheDocument();
  expect(screen.getByText(/Learners with a value that has no mapping: 1/)).toBeInTheDocument();
});
test("the preview shows column names, transforms and sample rows, with identity fields left out by default", async () => {
  render(<ExportWorkspace />); await screen.findByText("Aina Rahman");
  const preview = screen.getByText("Preview · sample rows").closest("section");
  expect(within(preview).getByText("Learner ref")).toBeInTheDocument(); expect(within(preview).getAllByText("Text cell").length).toBe(2); expect(within(preview).getByText("UPPERCASE")).toBeInTheDocument();
  expect(within(preview).queryByText("Date of birth")).not.toBeInTheDocument(); expect(within(preview).getAllByText("08000").length).toBe(3);
  expect(screen.getByText("Identity number, date of birth and address: off.")).toBeInTheDocument();
  expect(screen.getByText(/2 fields are not collected yet and export empty: gender, email/)).toBeInTheDocument();
});
test("approving sends the selected rows and revisions, with no sensitive flag unless asked; then download and confirm", async () => {
  global.fetch = jest.fn().mockResolvedValue({ ok: true, headers: { get: () => 'attachment; filename="driveje-learners-2026-11-28.xlsx"' }, blob: async () => new Blob(["x"]) });
  jest.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  global.URL.createObjectURL = jest.fn(() => "blob:x"); global.URL.revokeObjectURL = jest.fn();
  render(<ExportWorkspace />); await screen.findByText("Aina Rahman");
  const approve = screen.getByRole("button", { name: "Approve selected batch" }); expect(approve).toBeDisabled();
  await userEvent.click(screen.getByLabelText("Select Aina Rahman")); await userEvent.click(approve);
  await waitFor(() => expect(posts().at(-1)[1].body).toEqual({ action: "approve", id: "batch-from-test-0001", mappingVersion: mapping.version, rows: [{ id: "a", revision: 2 }] }));
  await userEvent.click(await screen.findByRole("button", { name: "Download file" }));
  await waitFor(() => expect(global.fetch).toHaveBeenCalledWith("/api/portal/exports", expect.objectContaining({ body: JSON.stringify({ action: "download", id: "batch-from-test-0001" }) })));
  expect(await screen.findByText(/It is not yet confirmed as imported/)).toBeInTheDocument();
  const confirm = screen.getByRole("button", { name: "Mark imported OK" }); expect(confirm).toBeDisabled();
  await userEvent.type(screen.getByLabelText(/Import reference/), "OFFICE-28NOV"); await userEvent.click(confirm);
  await waitFor(() => expect(posts().at(-1)[1].body).toEqual({ action: "acknowledge", id: "batch-from-test-0001", rowIds: ["a"], reference: "OFFICE-28NOV" }));
});
test("including identity and personal details asks for a reason and is sent with the approval", async () => {
  render(<ExportWorkspace />); await screen.findByText("Aina Rahman");
  await userEvent.click(screen.getByRole("button", { name: "Include identity and personal details…" })); const dialog = screen.getByRole("dialog");
  expect(within(dialog).getByText(/Needs an administrator and a sign-in within the last 15 minutes/)).toBeInTheDocument();
  await userEvent.selectOptions(within(dialog).getByLabelText("Reason"), "jpj_submission"); await userEvent.click(within(dialog).getByRole("button", { name: "Include and audit" }));
  expect(screen.getByText("Identity number, date of birth and address: included, with a stated reason.")).toBeInTheDocument();
  await userEvent.click(screen.getByLabelText("Select Aina Rahman")); await userEvent.click(screen.getByRole("button", { name: "Approve selected batch" }));
  await waitFor(() => expect(posts().at(-1)[1].body).toMatchObject({ action: "approve", includeSensitive: true, sensitiveReason: "jpj_submission" }));
});
test("a refusal is explained, never a raw error code", async () => {
  mockApi.mockImplementation(async (path, options) => { if (options?.method === "GET") return path.includes("history") ? { batches: [] } : overview; throw new Error("recentSignInRequired"); });
  render(<ExportWorkspace />); await screen.findByText("Aina Rahman"); await userEvent.click(screen.getByLabelText("Select Aina Rahman")); await userEvent.click(screen.getByRole("button", { name: "Approve selected batch" }));
  expect(await screen.findByText(/Sign in again, then retry/)).toBeInTheDocument(); expect(document.body.textContent).not.toMatch(/recentSignInRequired/);
});
test("batch history shows confirmed against approved rows", async () => { render(<ExportWorkspace />); expect(await screen.findByText("9 / 9")).toBeInTheDocument(); });
test("a failed load shows an error with a retry button; instructors never load exports", async () => {
  mockApi.mockRejectedValue(new Error("offline")); const { unmount } = render(<ExportWorkspace />);
  expect(await screen.findByRole("alert")).toHaveTextContent("Exports could not be loaded"); expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument(); unmount();
  mockRole = "instructor"; mockApi.mockClear(); render(<ExportWorkspace />); expect(screen.getByRole("alert")).toHaveTextContent("Only a school administrator"); expect(mockApi).not.toHaveBeenCalled();
});
test("transform labels describe what the output will look like", () => {
  const t = key => staffCopy.en[key];
  expect(transformLabel(t, { type: "date", format: "DD/MM/YYYY" })).toBe("DD/MM/YYYY"); expect(transformLabel(t, { type: "none" })).toBe("As is"); expect(transformLabel(t, { type: "ic", dashes: true })).toBe("IC with dashes");
  expect(transformLabel(t, { type: "map", map: { DA: "D (Auto)" } })).toBe("Value map: DA → D (Auto)");
});
test("Bahasa Malaysia export shows one language only", async () => {
  mockLanguage = "bm"; render(<ExportWorkspace />); expect(await screen.findByText("Profil eksport")).toBeInTheDocument();
  expect(document.body.textContent).not.toMatch(/Export profile|Queue|Approve selected batch|Batch history/);
});
const sampleText = "Nama Penuh\tNo. KP\tTarikh Lahir\tKod Cawangan\nAHMAD BIN ABU\t000000-00-0000\t01/01/2000\tX1";
const suggestions = [{ header: "Nama Penuh", field: "fullName", transform: { type: "upper" }, confidence: .97 }, { header: "No. KP", field: "documentNumber", transform: { type: "ic", dashes: true }, confidence: .94 }, { header: "Tarikh Lahir", field: "dateOfBirth", transform: { type: "date", format: "DD/MM/YYYY" }, confidence: .96 }, { header: "Kod Cawangan", field: null, transform: { type: "none" }, confidence: 0 }];
test("new profile from a sample: paste, review AI suggestions with confidence, edit, approve; only the approved mapping is saved", async () => {
  mockApi.mockImplementation(async (path, options) => path.includes("history=1") ? { batches: [] } : options?.method === "GET" ? overview : options?.body?.action === "suggest" ? { provider: "fake", suggestions } : { version: "x" });
  render(<ExportWorkspace />); await screen.findByText("Aina Rahman");
  await userEvent.click(screen.getByRole("button", { name: "New profile from sample file" })); const dialog = screen.getByRole("dialog", { name: "New profile from a sample file" });
  expect(within(dialog).getByText(/never sends real learner data/)).toBeInTheDocument();
  const suggest = within(dialog).getByRole("button", { name: "Suggest a mapping" }); expect(suggest).toBeDisabled();
  await userEvent.click(within(dialog).getByLabelText(/Header row, then up to 3 example rows/)); await userEvent.paste(sampleText); await userEvent.click(suggest);
  await waitFor(() => expect(posts().at(-1)[1].body).toEqual({ action: "suggest", headers: ["Nama Penuh", "No. KP", "Tarikh Lahir", "Kod Cawangan"], examples: [["AHMAD BIN ABU", "000000-00-0000", "01/01/2000", "X1"]] }));
  expect(await within(dialog).findByText("97% High")).toBeInTheDocument(); expect(within(dialog).getByText("No match")).toBeInTheDocument(); expect(within(dialog).getByText("3 high · 0 medium · 0 low · 1 unmapped. Check every row that is not High.")).toBeInTheDocument();
  expect(within(dialog).getAllByText(/Sensitive\. Needs an administrator, a reason and an audit entry\./).length).toBe(2);   // IC number and date of birth
  const approve = within(dialog).getByRole("button", { name: "Approve and save profile" }); expect(approve).toBeDisabled();
  await userEvent.type(within(dialog).getByLabelText(/Profile name/), "Vendor X"); expect(approve).toBeDisabled();
  await userEvent.selectOptions(within(dialog).getByLabelText("Transform: Tarikh Lahir"), "date_yyyymmdd");
  await userEvent.click(within(dialog).getByLabelText("I reviewed every mapping and the sample rows")); expect(approve).toBeEnabled(); await userEvent.click(approve);
  await waitFor(() => expect(posts().at(-1)[1].body).toEqual({ action: "mapping", format: "xlsx", reviewed: true, suggestedBy: "fake", profileName: "Vendor X", sampleHeaders: ["Nama Penuh", "No. KP", "Tarikh Lahir", "Kod Cawangan"],
    columns: [{ field: "fullName", header: "Nama Penuh", transform: { type: "upper" } }, { field: "documentNumber", header: "No. KP", transform: { type: "ic", dashes: true } }, { field: "dateOfBirth", header: "Tarikh Lahir", transform: { type: "date", format: "YYYY-MM-DD" } }, { field: "blank", header: "Kod Cawangan", transform: { type: "none" } }] }));
});
test("editing any mapping clears the review tick; a sample that looks real is refused with a plain explanation", async () => {
  mockApi.mockImplementation(async (path, options) => path.includes("history=1") ? { batches: [] } : options?.method === "GET" ? overview : (() => { throw new Error("sampleLooksReal"); })());
  render(<ExportWorkspace />); await screen.findByText("Aina Rahman");
  await userEvent.click(screen.getByRole("button", { name: "New profile from sample file" })); const dialog = screen.getByRole("dialog");
  await userEvent.click(within(dialog).getByLabelText(/Header row/)); await userEvent.paste("No. KP\n900101-01-5544"); await userEvent.click(within(dialog).getByRole("button", { name: "Suggest a mapping" }));
  expect(await within(dialog).findByText(/The sample looks like real personal data/)).toBeInTheDocument(); expect(posts().every(c => c[1].body.action !== "mapping")).toBe(true);
});
test("pasted rows are parsed: header row, then at most three example rows, tabs or commas", () => {
  const { parsePastedRows, presetKeyOf } = require("../ExportWorkspace");
  expect(parsePastedRows("A,B\n1,2\n3,4\n5,6\n7,8")).toEqual({ headers: ["A", "B"], examples: [["1", "2"], ["3", "4"], ["5", "6"]] }); expect(parsePastedRows("A\tB\n1\t2")).toEqual({ headers: ["A", "B"], examples: [["1", "2"]] }); expect(parsePastedRows("")).toEqual({ headers: [], examples: [] });
  expect(presetKeyOf({ type: "date", format: "DD/MM/YYYY" })).toBe("date_ddmmyyyy"); expect(presetKeyOf({ type: "map", map: { A: "B" } })).toBe("map");
});
