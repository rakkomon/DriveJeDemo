import ExcelJS from "exceljs";
import { STANDARD_FIELDS, STANDARD_VERSION, buildStandardRecord, isSensitiveField, standardJsonSchema } from "../exportStandard";
import { BUILT_IN_PROFILES, applyTransform, dropSensitive, escapeFormula, headerCheck, profileById, renderRecord, validateTransform } from "../exportProfiles";
import { csvFile, pdfFile, xlsxFile } from "@/lib/server/exportFiles";
const record = (extra = {}) => buildStandardRecord({ id: "L1", schoolName: "Metro Subang", paidSen: 126000, values: { fullName: "Aina binti Rahman", documentType: "ic", documentNumber: "010314-10-0142", dateOfBirth: "2001-03-14", phone: "+60 12-345 6789", address: "1, Jalan Fiksyen, Taman Contoh", postcode: "08000", state: "Selangor" },
  enrolment: { licenceClass: "DA", currentStage: "kpp01_theory", createdAt: new Date("2026-11-20T02:00:00Z"), intakeStart: new Date("2026-11-28T02:00:00Z"), snapshot: { packageId: "da", packageVersionId: "da-v1", stages: [{ id: "a", amountSen: 126000 }, { id: "b", amountSen: 252000 }] }, tests: { kpp01_computer: { occurredOn: "2026-11-27", result: "passed", score: 44, total: 50 } }, hours: { kpp02: 330 } }, ...extra });

test("DriveJe Standard Learner Record v1 has every field group, typed, with sensitive and not-yet-tracked fields marked", () => {
  expect(STANDARD_VERSION).toBe("1");
  expect([...new Set(STANDARD_FIELDS.map(f => f.group))]).toEqual(["identity", "contact", "course", "milestones", "money", "other"]);
  for (const key of ["learnerRef", "fullName", "documentType", "documentNumber", "dateOfBirth", "gender", "nationality", "phone", "email", "address1", "address2", "postcode", "city", "state", "school", "licenceClass", "packageCode", "packageVersion", "enrolmentDate", "currentStage", "kpp01ClassDate", "computerTestDate", "computerTestResult", "ldlNumber", "ldlIssuedOn", "ldlExpiresOn", "kpp02Hours", "kpp03Hours", "qtiDate", "jpjTestDate", "jpjTestResult", "pdlDate", "amountDueSen", "amountPaidSen", "assignedInstructor", "officeNotes"]) expect(STANDARD_FIELDS.some(f => f.key === key)).toBe(true);
  expect(isSensitiveField("documentNumber")).toBe(true); expect(isSensitiveField("dateOfBirth")).toBe(true); expect(isSensitiveField("address")).toBe(true); expect(isSensitiveField("fullName")).toBe(false);
  expect(STANDARD_FIELDS.find(f => f.key === "gender").tracked).toBe(false);
  const schema = standardJsonSchema(); expect(schema.required).toEqual(["learnerRef"]); expect(schema.properties.documentNumber["x-sensitive"]).toBe(true); expect(schema.properties.currentStage.enum).toContain("kpp01_computer");
});
test("a standard record is built only from recorded facts; money is integer sen and unknowns are empty", () => {
  const r = record();
  expect(r).toMatchObject({ learnerRef: "L1", phone: "+60123456789", postcode: "08000", enrolmentDate: "2026-11-20", kpp01ClassDate: "2026-11-28", computerTestDate: "2026-11-27", computerTestResult: "passed", kpp02Hours: "5.5", amountDueSen: "378000", amountPaidSen: "126000", gender: "", email: "", officeNotes: "", enrolmentId: "L1", address: "1, Jalan Fiksyen, Taman Contoh" });
});
test("transforms: explicit date formats, IC dashes, phone styles, case, value maps", () => {
  expect(applyTransform("2001-03-14", { type: "date", format: "DD/MM/YYYY" }).value).toBe("14/03/2001"); expect(applyTransform("2001-03-14", { type: "date", format: "MM/DD/YYYY" }).value).toBe("03/14/2001"); expect(applyTransform("14/03/2001", { type: "date", format: "DD/MM/YYYY" }).error).toBe("badDate");
  expect(applyTransform("010314101234", { type: "ic", dashes: true }).value).toBe("010314-10-1234"); expect(applyTransform("010314-10-1234", { type: "ic", dashes: false }).value).toBe("010314101234");
  expect(applyTransform("+60123456789", { type: "phone", style: "local" }).value).toBe("0123456789"); expect(applyTransform("+60123456789", { type: "phone", style: "e164spaced" }).value).toBe("+60 12-345 6789"); expect(applyTransform("0123456789", { type: "phone", style: "e164" }).error).toBe("badPhone");
  expect(applyTransform("aina binti RAHMAN", { type: "title" }).value).toBe("Aina Binti Rahman"); expect(applyTransform("Aina", { type: "upper" }).value).toBe("AINA");
  expect(applyTransform("DA", { type: "map", map: { DA: "D (Auto)" } }).value).toBe("D (Auto)"); expect(applyTransform("da", { type: "map", map: { DA: "D (Auto)" } }).value).toBe("D (Auto)");
  expect(applyTransform("Wilayah", { type: "map", map: { Selangor: "SEL" } }).error).toBe("unmapped"); expect(applyTransform("", { type: "map", map: { Selangor: "SEL" } }).value).toBe("");
  expect(validateTransform({ type: "date", format: "D/M/Y" })).toBeNull(); expect(validateTransform({ type: "map", map: {} })).toBeNull(); expect(validateTransform({ type: "upper", extra: 1 })).toBeNull(); expect(validateTransform(undefined)).toEqual({ type: "none" });
});
test("values that start with = + - @ are escaped so they cannot run as formulas; real phone numbers are kept", () => {
  for (const bad of ["=1+2", "+cmd|' /C calc'!A0", "-2+3", "@SUM(A1)", "\t=1", "=HYPERLINK(\"http://x\")"]) expect(escapeFormula(bad)).toBe(`'${bad}`);
  expect(escapeFormula("+60123456789")).toBe("+60123456789"); expect(escapeFormula("+60 12-345 6789")).toBe("+60 12-345 6789"); expect(escapeFormula("+1 -2 +3")).toBe("'+1 -2 +3"); expect(escapeFormula("Aina")).toBe("Aina");
  const { cells } = renderRecord([{ field: "fullName", header: "Name" }], record({ values: { fullName: "=1+2" } }));
  expect(cells).toEqual(["'=1+2"]);
});
test("a column that cannot be rendered safely blocks with a reason: unmapped value, too long, bad date", () => {
  const columns = [{ field: "state", header: "State", transform: { type: "map", map: { Selangor: "SEL" } } }, { field: "fullName", header: "Name", maxLength: 5 }, { field: "dateOfBirth", header: "DOB", transform: { type: "date", format: "DD/MM/YYYY" } }];
  expect(renderRecord(columns, record()).issues.map(i => i.code)).toEqual(["tooLong"]);
  expect(renderRecord(columns, record({ values: { fullName: "Ali", state: "Pulau Pinang", dateOfBirth: "14 Mar 2001" } })).issues.map(i => i.code)).toEqual(["unmapped", "badDate"]);
});
test("built-in profiles: DriveJe Standard XLSX and CSV, a PDF sheet and a MyDiims draft that cannot be used yet", () => {
  expect(BUILT_IN_PROFILES.map(p => p.id)).toEqual(["driveje-standard-xlsx", "driveje-standard-csv", "registration-sheet-pdf", "mydiims-draft"]);
  for (const p of BUILT_IN_PROFILES.slice(0, 3)) { expect(p.status).toBe("approved"); expect(p.columns[0].field).toBe("learnerRef"); }       // stable learner ref in every row
  expect(profileById("mydiims-draft")).toMatchObject({ status: "draft", columns: [] });
  const xlsx = profileById("driveje-standard-xlsx"), csv = profileById("driveje-standard-csv");
  expect(xlsx.columns.find(c => c.field === "dateOfBirth").transform.format).toBe("DD/MM/YYYY"); expect(csv.columns.find(c => c.field === "dateOfBirth").transform.format).toBe("YYYY-MM-DD");
  expect(xlsx.columns.find(c => c.field === "postcode").transform.type).toBe("text");
  expect(dropSensitive(xlsx.columns).some(c => ["documentNumber", "dateOfBirth", "address1", "address2"].includes(c.field))).toBe(false);
  expect(renderRecord(dropSensitive(xlsx.columns), record()).issues).toEqual([]);
});
test("header check blocks a template whose headers changed, were reordered or are missing", () => {
  expect(headerCheck(["A", "B"], ["A", "B"]).ok).toBe(true);
  expect(headerCheck(["A", "B"], ["B", "A"])).toMatchObject({ ok: false, reordered: true }); expect(headerCheck(["A", "B"], ["A"])).toMatchObject({ ok: false, missing: ["B"] }); expect(headerCheck(["A"], ["A", "Z"])).toMatchObject({ ok: false, extra: ["Z"] });
});
test("XLSX: every cell is text, so leading zeros and long IC numbers survive and nothing is a formula", async () => {
  const buffer = await xlsxFile({ columns: [{ header: "Postcode" }, { header: "IC" }, { header: "Phone" }, { header: "Note" }], rows: [["08000", "900101011234", "0123456789", "'=1+2"]] });
  const sheet = new ExcelJS.Workbook(); await sheet.xlsx.load(buffer); const ws = sheet.getWorksheet(1);
  for (const [cell, value] of [["A2", "08000"], ["B2", "900101011234"], ["C2", "0123456789"], ["D2", "'=1+2"]]) { expect(ws.getCell(cell).value).toBe(value); expect(typeof ws.getCell(cell).value).toBe("string"); expect(ws.getCell(cell).numFmt).toBe("@"); }
  expect(ws.getCell("A1").numFmt).toBe("@");
});
test("CSV: UTF-8 with a byte-order mark, every field quoted, commas, quotes and new lines in addresses survive", () => {
  const buffer = csvFile({ columns: [{ header: "Name" }, { header: "Address" }], rows: [["Nur Aisyah binti Zulkifli", '12, Jalan "Bunga"\nTaman Ñandú, 08000 Kedah']] });
  expect([...buffer.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]); const text = buffer.toString("utf8").slice(1);
  expect(text).toBe('"Name","Address"\r\n"Nur Aisyah binti Zulkifli","12, Jalan ""Bunga""\nTaman Ñandú, 08000 Kedah"\r\n');
});
test("PDF registration sheet: valid file, one page per learner, special characters escaped", () => {
  const buffer = pdfFile({ title: "Registration sheet", columns: [{ header: "Name" }, { header: "Notes" }], rows: [["Aina (A) \\ B", "x"], ["Daniel", "y"]] });
  const text = buffer.toString("latin1"); expect(text.startsWith("%PDF-1.4")).toBe(true); expect(text.trimEnd().endsWith("%%EOF")).toBe(true); expect((text.match(/\/Type \/Page /g) || []).length).toBe(2); expect(text).toContain("(Aina \\(A\\) \\\\ B)");
  const xref = Number(/startxref\n(\d+)/.exec(text)[1]); expect(text.slice(xref, xref + 4)).toBe("xref");
});
test("the published JSON Schema file matches the code (regenerate docs/architecture/schemas/learner-record-v1.json if this fails)", () => {
  const published = JSON.parse(require("node:fs").readFileSync("docs/architecture/schemas/learner-record-v1.json", "utf8"));
  expect(published).toEqual(JSON.parse(JSON.stringify(standardJsonSchema())));
});


test("export guards reject impossible dates and duplicate template columns", () => {
  for (const value of ["2025-02-29", "2026-02-31", "2026-13-01", "2026-00-01"]) expect(applyTransform(value, {type: "date", format: "DD/MM/YYYY"})).toEqual({error: "badDate"});
  expect(applyTransform("2024-02-29", {type: "date", format: "DD/MM/YYYY"})).toEqual({value: "29/02/2024"});
  expect(headerCheck(["A"], ["A", "A"]).ok).toBe(false);
  for (const value of [" \t=1+1", "\n=1+1"]) expect(escapeFormula(value)).toBe("'" + value);
});

test("CSV guards every header and cell at the serializer boundary", () => {
  const text = csvFile({columns: [{header: "=1+1"}, {header: "Name"}], rows: [[" \t@SUM(A1)", "+60123456789"], ["'=1+1", "ordinary"]]}).toString("utf8");
  expect(text).toContain('"\'=1+1","Name"');
  expect(text).toContain('"\' \t@SUM(A1)","\'+60123456789"');
  expect(text).toContain('"\'=1+1","ordinary"');
});
