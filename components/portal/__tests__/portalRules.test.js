import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { staffCopy } from "@/lib/portal/staffCopy";

// Revision-3 rules, enforced on source so they cannot regress:
//  1. one language at a time: no inline "English / Bahasa" strings; all text lives in staffCopy.js
//  2. every staffCopy key exists in both languages
//  3. no underlined text links or buttons in portal UI
const root = process.cwd();
function files(dir) {
  return readdirSync(path.join(root, dir)).flatMap(name => {
    const rel = path.posix.join(dir, name), full = path.join(root, rel);
    if (statSync(full).isDirectory()) return name === "__tests__" ? [] : files(rel);
    return /\.js$/.test(name) ? [rel] : [];
  });
}
const portalFiles = [...files("components/portal"), ...files("app/portal")];
// Pages still on the old layout. Empty now: every portal page uses the shared set and the one-language copy.
const NOT_YET_CONVERTED = {
  bilingual: [],
  underline: [],
};
const bilingual = /[A-Za-z]{3,} \/ [A-Z][a-zA-Z]{2,}|\} \/ \{/;

test("copy keys match in English and Bahasa Malaysia", () => {
  expect(Object.keys(staffCopy.bm).sort()).toEqual(Object.keys(staffCopy.en).sort());
  for (const key of Object.keys(staffCopy.en)) { expect(typeof staffCopy.en[key]).toBe("string"); expect(staffCopy.bm[key]).toBeTruthy(); }
});
test("no portal component holds a bilingual 'English / Bahasa' string", () => {
  const offenders = portalFiles.filter(f => !NOT_YET_CONVERTED.bilingual.includes(f) && bilingual.test(readFileSync(path.join(root, f), "utf8")));
  expect(offenders).toEqual([]);
});
test("no underlined links or buttons in portal UI", () => {
  const offenders = portalFiles.filter(f => !NOT_YET_CONVERTED.underline.includes(f) && /(^|[\s"'`])underline(-offset-\d+)?([\s"'`]|$)/.test(readFileSync(path.join(root, f), "utf8").replace(/no-underline/g, "")));
  expect(offenders).toEqual([]);
});

test("every portal page renders inside the one shell; no page brings its own chrome or a second Overview", () => {
  expect(readFileSync(path.join(root, "app/portal/layout.js"), "utf8")).toMatch(/StaffShell/);
  const pages = files("app/portal").filter(f => f.endsWith("page.js"));
  for (const page of pages) expect(readFileSync(path.join(root, page), "utf8")).not.toMatch(/StaffShell|<html|<aside|<header/);
  const overviewPages = pages.filter(f => /StaffHome|Overview/.test(readFileSync(path.join(root, f), "utf8")) && !f.includes("settings"));
  expect(overviewPages).toEqual(["app/portal/page.js"]);
});


test("export field picker has a translated label for every standard field", () => {
  const {STANDARD_FIELDS} = require("@/lib/app/exportStandard");
  for (const field of STANDARD_FIELDS) {
    expect(staffCopy.en["exField_" + field.key]).toBeTruthy();
    expect(staffCopy.bm["exField_" + field.key]).toBeTruthy();
  }
  expect(staffCopy.bm.exField_fullName).toBe("Nama penuh");
});
