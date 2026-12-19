import { pilotQuote } from "../pilotBooking";

const version = { schemaVersion: 2, pricingPolicy: "metro-pilot-v1", baseSen: 350000,
  sstBasisPoints: 800, serviceFeeSen: 0,
  stages: [{ id: "first", amountSen: 100000, trigger: "Acceptance" }, { id: "second", amountSen: 278000, trigger: "Lessons" }] };
test("pilot price is Metro base plus SST, with immutable staged totals", () => {
  const result = pilotQuote(version);
  expect(result).toMatchObject({ baseSen: 350000, taxSen: 28000, totalSen: 378000, serviceFeeSen: 0 });
  result.stages[0].amountSen = 1;
  expect(version.stages[0].amountSen).toBe(100000);
});
test.each([
  { serviceFeeSen: 15000 }, { baseSen: 1.5 }, { stages: "TO_CONFIRM" },
  { stages: [{ id: "only", amountSen: 378000, trigger: "Acceptance" }] },
  { stages: [{ id: "same", amountSen: 100000, trigger: "Acceptance" }, { id: "same", amountSen: 278000, trigger: "Lessons" }] },
])("unsafe or incomplete published terms fail closed: %j", patch => {
  expect(() => pilotQuote({ ...version, ...patch })).toThrow("packageUnavailable");
});
