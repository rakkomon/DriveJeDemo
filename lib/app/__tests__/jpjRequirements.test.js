import { COMPUTER_TESTS, computerTestPassed, hoursLabel, ldlExpiry, ldlStatus, minimumMinutes, vehicleKind } from "../jpjRequirements";
test("computer test pass marks are 42/50 and 56/70", () => {
  expect(COMPUTER_TESTS[50].pass).toBe(42); expect(COMPUTER_TESTS[70].pass).toBe(56);
  expect(computerTestPassed(42, 50)).toBe(true); expect(computerTestPassed(41, 50)).toBe(false);
  expect(computerTestPassed(56, 70)).toBe(true); expect(computerTestPassed(55, 70)).toBe(false);
  expect(computerTestPassed(60, 50)).toBe(false); expect(computerTestPassed(-1, 50)).toBe(false); expect(computerTestPassed(45, 60)).toBe(false); expect(computerTestPassed("45", 50)).toBe(false);
});
test("minimum practical hours: car 5.5h circuit and 10h road, motorcycle 9.5h circuit and 6h road, 0.5h pre-test", () => {
  expect(minimumMinutes("kpp02", "DA")).toBe(330); expect(minimumMinutes("kpp02", "D")).toBe(330); expect(minimumMinutes("kpp02", "B2")).toBe(570); expect(minimumMinutes("kpp02", "BFULL")).toBe(570);
  expect(minimumMinutes("kpp03", "DA")).toBe(600); expect(minimumMinutes("kpp03", "B2")).toBe(360);
  expect(minimumMinutes("qti", "DA")).toBe(30); expect(minimumMinutes("jpj", "DA")).toBeNull();
  expect(vehicleKind("D")).toBe("car"); expect(vehicleKind("BFULL")).toBe("motorcycle");
  expect(hoursLabel(330)).toBe("5h 30m"); expect(hoursLabel(600)).toBe("10h");
});
test("an LDL is valid for two years and warns inside 90 days", () => {
  expect(ldlExpiry("2026-11-28")).toBe("2028-11-28"); expect(ldlExpiry("2028-02-29")).toBe("2030-02-28");
  const now = new Date("2028-09-01T00:00:00Z");
  expect(ldlStatus("2028-11-28", now)).toBe("expiring"); expect(ldlStatus("2029-06-01", now)).toBe("valid"); expect(ldlStatus("2028-08-31", now)).toBe("expired"); expect(ldlStatus(null, now)).toBe("unknown");
});
